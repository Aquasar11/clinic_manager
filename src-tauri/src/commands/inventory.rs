use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::db;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct InventoryRow {
    pub id: i64,
    pub drug_type: String,
    pub brand_id: i64,
    pub brand_name: String,
    pub form: String,
    pub dosage: i64,
    pub amount_added: i64,
    pub amount_remaining: i64,
    pub date: String,
    pub price: Option<i64>,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct InventoryGroupRow {
    pub drug_type: String,
    pub brand_id: i64,
    pub brand_name: String,
    pub form: String,
    pub dosage: i64,
    pub total_remaining: i64,
    pub monthly_dispensed: i64,
}

#[derive(Debug, Deserialize)]
pub struct InventoryInput {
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

#[tauri::command]
pub fn get_inventory(
    app: AppHandle,
    type_filter: Option<String>,
    form_filter: Option<String>,
) -> Result<Vec<InventoryRow>, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT i.id, i.drug_type, i.brand_id, b.name, i.form,
                    i.dosage, i.amount_added, i.amount_remaining,
                    i.date, i.price, i.created_at
             FROM inventory i JOIN drug_brands b ON b.id = i.brand_id
             WHERE (?1 IS NULL OR i.drug_type = ?1)
               AND (?2 IS NULL OR i.form = ?2)
             ORDER BY i.date DESC, i.created_at DESC",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![type_filter, form_filter], |row| {
            Ok(InventoryRow {
                id: row.get(0)?,
                drug_type: row.get(1)?,
                brand_id: row.get(2)?,
                brand_name: row.get(3)?,
                form: row.get(4)?,
                dosage: row.get(5)?,
                amount_added: row.get(6)?,
                amount_remaining: row.get(7)?,
                date: row.get(8)?,
                price: row.get(9)?,
                created_at: row.get(10)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(rows)
}

/// Returns inventory aggregated by drug_type + brand + form + dosage,
/// including total remaining stock and amount dispensed this month.
#[tauri::command]
pub fn get_inventory_grouped(
    app: AppHandle,
    type_filter: Option<String>,
    form_filter: Option<String>,
    month_prefix: String,
) -> Result<Vec<InventoryGroupRow>, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let month_pattern = format!("{}%", month_prefix);

    let mut stmt = conn
        .prepare(
            "SELECT i.drug_type, i.brand_id, b.name as brand_name, i.form, i.dosage,
                    COALESCE(SUM(i.amount_remaining), 0) as total_remaining,
                    COALESCE((
                        SELECT SUM(pd.amount) FROM person_drugs pd
                        WHERE pd.drug_type=i.drug_type AND pd.brand_id=i.brand_id
                          AND pd.form=i.form AND pd.dosage=i.dosage
                          AND pd.record_type='real' AND pd.date LIKE ?3
                    ), 0) as monthly_dispensed
             FROM inventory i
             JOIN drug_brands b ON b.id = i.brand_id
             WHERE (?1 IS NULL OR i.drug_type = ?1)
               AND (?2 IS NULL OR i.form = ?2)
             GROUP BY i.drug_type, i.brand_id, i.form, i.dosage
             ORDER BY i.drug_type, b.name",
        )
        .map_err(|e| e.to_string())?;

    let rows = stmt
        .query_map(params![type_filter, form_filter, month_pattern], |row| {
            Ok(InventoryGroupRow {
                drug_type: row.get(0)?,
                brand_id: row.get(1)?,
                brand_name: row.get(2)?,
                form: row.get(3)?,
                dosage: row.get(4)?,
                total_remaining: row.get(5)?,
                monthly_dispensed: row.get(6)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(rows)
}

#[tauri::command]
pub fn add_inventory(app: AppHandle, data: InventoryInput) -> Result<InventoryRow, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let ts = now_ts();

    conn.execute(
        "INSERT INTO inventory (drug_type, brand_id, form, dosage, amount_added, amount_remaining, date, price, created_at)
         VALUES (?1,?2,?3,?4,?5,?5,?6,?7,?8)",
        params![data.drug_type, data.brand_id, data.form, data.dosage, data.amount, data.date, data.price, ts],
    )
    .map_err(|e| e.to_string())?;

    let id = conn.last_insert_rowid();
    let brand_name: String = conn
        .query_row("SELECT name FROM drug_brands WHERE id=?1", params![data.brand_id], |r| r.get(0))
        .map_err(|e| e.to_string())?;

    Ok(InventoryRow {
        id,
        drug_type: data.drug_type,
        brand_id: data.brand_id,
        brand_name,
        form: data.form,
        dosage: data.dosage,
        amount_added: data.amount,
        amount_remaining: data.amount,
        date: data.date,
        price: data.price,
        created_at: ts,
    })
}

/// Returns total available stock for a given drug combination.
#[tauri::command]
pub fn get_stock(
    app: AppHandle,
    drug_type: String,
    brand_id: i64,
    form: String,
    dosage: i64,
) -> Result<i64, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let total: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount_remaining),0) FROM inventory
             WHERE drug_type=?1 AND brand_id=?2 AND form=?3 AND dosage=?4",
            params![drug_type, brand_id, form, dosage],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;
    Ok(total)
}
