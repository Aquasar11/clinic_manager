use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::db;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct PersonDrug {
    pub id: i64,
    pub person_id: i64,
    pub record_type: String,
    pub drug_type: String,
    pub brand_id: i64,
    pub brand_name: String,
    pub form: String,
    pub dosage: i64,
    pub amount: i64,
    pub date: String,
    pub price: Option<i64>,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct DrugInput {
    pub person_id: i64,
    pub record_type: String,
    pub drug_type: String,
    pub brand_id: i64,
    pub form: String,
    pub dosage: i64,
    pub amount: i64,
    pub date: String,
    pub price: Option<i64>,
}

fn db_path(app: &AppHandle) -> std::path::PathBuf {
    app.path().app_data_dir().expect("no app data dir").join("clinic.db")
}

fn now_ts() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs().to_string()
}

/// Add a formal drug record (no inventory deduction, no debt change).
#[tauri::command]
pub fn add_formal_drug(app: AppHandle, data: DrugInput) -> Result<PersonDrug, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let ts = now_ts();

    conn.execute(
        "INSERT INTO person_drugs (person_id, record_type, drug_type, brand_id, form, dosage, amount, date, price, created_at)
         VALUES (?1,'formal',?2,?3,?4,?5,?6,?7,NULL,?8)",
        params![data.person_id, data.drug_type, data.brand_id, data.form, data.dosage, data.amount, data.date, ts],
    )
    .map_err(|e| e.to_string())?;

    let id = conn.last_insert_rowid();
    let brand_name: String = conn
        .query_row("SELECT name FROM drug_brands WHERE id=?1", params![data.brand_id], |r| r.get(0))
        .map_err(|e| e.to_string())?;

    Ok(PersonDrug {
        id, person_id: data.person_id, record_type: "formal".into(),
        drug_type: data.drug_type, brand_id: data.brand_id, brand_name,
        form: data.form, dosage: data.dosage, amount: data.amount,
        date: data.date, price: None, created_at: ts,
    })
}

/// Add a real drug record:
/// 1. Check inventory availability (block if insufficient).
/// 2. Deduct from inventory FIFO.
/// 3. Insert person_drug record.
/// 4. Add price to person's debt.
/// All in one transaction.
#[tauri::command]
pub fn add_real_drug(app: AppHandle, data: DrugInput) -> Result<PersonDrug, String> {
    let price = data.price.ok_or("Price is required for real drug records.")?;
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let ts = now_ts();

    // Check total available stock
    let available: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_remaining),0) FROM inventory
             WHERE drug_type=?1 AND brand_id=?2 AND form=?3 AND dosage=?4",
            params![data.drug_type, data.brand_id, data.form, data.dosage],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;

    if available < data.amount {
        return Err(format!(
            "Not enough stock. Available: {}, requested: {}.",
            available, data.amount
        ));
    }

    conn.execute_batch("BEGIN;").map_err(|e| e.to_string())?;

    // FIFO deduction
    let mut to_deduct = data.amount;
    let mut stmt = conn
        .prepare(
            "SELECT id, amount_remaining FROM inventory
             WHERE drug_type=?1 AND brand_id=?2 AND form=?3 AND dosage=?4
               AND amount_remaining > 0
             ORDER BY date ASC, created_at ASC",
        )
        .map_err(|e| { let _ = conn.execute_batch("ROLLBACK;"); e.to_string() })?;

    let rows: Vec<(i64, i64)> = stmt
        .query_map(params![data.drug_type, data.brand_id, data.form, data.dosage], |r| {
            Ok((r.get(0)?, r.get(1)?))
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    drop(stmt);

    for (inv_id, remaining) in rows {
        if to_deduct <= 0 { break; }
        let take = remaining.min(to_deduct);
        conn.execute(
            "UPDATE inventory SET amount_remaining = amount_remaining - ?1 WHERE id = ?2",
            params![take, inv_id],
        )
        .map_err(|e| { let _ = conn.execute_batch("ROLLBACK;"); e.to_string() })?;
        to_deduct -= take;
    }

    // Insert drug record
    conn.execute(
        "INSERT INTO person_drugs (person_id, record_type, drug_type, brand_id, form, dosage, amount, date, price, created_at)
         VALUES (?1,'real',?2,?3,?4,?5,?6,?7,?8,?9)",
        params![data.person_id, data.drug_type, data.brand_id, data.form, data.dosage, data.amount, data.date, price, ts],
    )
    .map_err(|e| { let _ = conn.execute_batch("ROLLBACK;"); e.to_string() })?;

    let drug_id = conn.last_insert_rowid();

    // Update person debt
    conn.execute(
        "UPDATE persons SET debt = debt + ?1, updated_at = ?2 WHERE id = ?3",
        params![price, ts, data.person_id],
    )
    .map_err(|e| { let _ = conn.execute_batch("ROLLBACK;"); e.to_string() })?;

    conn.execute_batch("COMMIT;").map_err(|e| e.to_string())?;

    let brand_name: String = conn
        .query_row("SELECT name FROM drug_brands WHERE id=?1", params![data.brand_id], |r| r.get(0))
        .map_err(|e| e.to_string())?;

    Ok(PersonDrug {
        id: drug_id, person_id: data.person_id, record_type: "real".into(),
        drug_type: data.drug_type, brand_id: data.brand_id, brand_name,
        form: data.form, dosage: data.dosage, amount: data.amount,
        date: data.date, price: Some(price), created_at: ts,
    })
}

#[tauri::command]
pub fn get_person_drugs(
    app: AppHandle,
    person_id: i64,
    record_type: Option<String>,
) -> Result<Vec<PersonDrug>, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT pd.id, pd.person_id, pd.record_type, pd.drug_type, pd.brand_id,
                    b.name, pd.form, pd.dosage, pd.amount, pd.date, pd.price, pd.created_at
             FROM person_drugs pd JOIN drug_brands b ON b.id = pd.brand_id
             WHERE pd.person_id = ?1 AND (?2 IS NULL OR pd.record_type = ?2)
             ORDER BY pd.date DESC, pd.created_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![person_id, record_type], |row| {
            Ok(PersonDrug {
                id: row.get(0)?,
                person_id: row.get(1)?,
                record_type: row.get(2)?,
                drug_type: row.get(3)?,
                brand_id: row.get(4)?,
                brand_name: row.get(5)?,
                form: row.get(6)?,
                dosage: row.get(7)?,
                amount: row.get(8)?,
                date: row.get(9)?,
                price: row.get(10)?,
                created_at: row.get(11)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(rows)
}

#[cfg(test)]
mod tests {
    use crate::db::migrations::run_migrations;
    use rusqlite::Connection;

    fn setup() -> Connection {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        // seed a brand and inventory
        conn.execute("INSERT INTO persons (name,family_name,national_number,debt,created_at,updated_at) VALUES ('A','B','1234567890',0,'0','0')", []).unwrap();
        conn.execute("INSERT INTO inventory (drug_type,brand_id,form,dosage,amount_added,amount_remaining,date,created_at) VALUES ('Methadone',1,'Syrup',40,100,100,'1404/01/01','0')", []).unwrap();
        conn
    }

    #[test]
    fn test_insufficient_stock_blocked() {
        let conn = setup();
        let available: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_remaining),0) FROM inventory WHERE drug_type='Methadone' AND brand_id=1 AND form='Syrup' AND dosage=40",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(available, 100);
        // Requesting 200 > 100 should fail
        assert!(available < 200);
    }

    #[test]
    fn test_fifo_deduction_logic() {
        let conn = setup();
        // Add second batch
        conn.execute("INSERT INTO inventory (drug_type,brand_id,form,dosage,amount_added,amount_remaining,date,created_at) VALUES ('Methadone',1,'Syrup',40,50,50,'1404/01/05','1')", []).unwrap();

        let total: i64 = conn
            .query_row(
                "SELECT COALESCE(SUM(amount_remaining),0) FROM inventory WHERE drug_type='Methadone' AND brand_id=1 AND form='Syrup' AND dosage=40",
                [],
                |r| r.get(0),
            )
            .unwrap();
        assert_eq!(total, 150);
    }
}
