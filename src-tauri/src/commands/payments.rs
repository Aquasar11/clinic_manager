use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::db;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Payment {
    pub id: i64,
    pub person_id: i64,
    pub amount: i64,
    pub date: String,
    pub created_at: String,
}

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct LedgerEntry {
    pub entry_type: String, // "payment" or "drug"
    pub date: String,
    pub amount: i64,
    pub created_at: String,
}

#[derive(Debug, Deserialize)]
pub struct PaymentInput {
    pub person_id: i64,
    pub amount: i64,
    pub date: String,
}

fn db_path(app: &AppHandle) -> std::path::PathBuf {
    app.path().app_data_dir().expect("no app data dir").join("clinic.db")
}

fn now_ts() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs().to_string()
}

/// Add a payment: reduces person's debt atomically.
#[tauri::command]
pub fn add_payment(app: AppHandle, data: PaymentInput) -> Result<Payment, String> {
    if data.amount <= 0 {
        return Err("Payment amount must be greater than zero.".to_string());
    }

    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let ts = now_ts();

    conn.execute_batch("BEGIN;").map_err(|e| e.to_string())?;

    conn.execute(
        "INSERT INTO payments (person_id, amount, date, created_at) VALUES (?1,?2,?3,?4)",
        params![data.person_id, data.amount, data.date, ts],
    )
    .map_err(|e| { let _ = conn.execute_batch("ROLLBACK;"); e.to_string() })?;

    let payment_id = conn.last_insert_rowid();

    conn.execute(
        "UPDATE persons SET debt = MAX(0, debt - ?1), updated_at = ?2 WHERE id = ?3",
        params![data.amount, ts, data.person_id],
    )
    .map_err(|e| { let _ = conn.execute_batch("ROLLBACK;"); e.to_string() })?;

    conn.execute_batch("COMMIT;").map_err(|e| e.to_string())?;

    Ok(Payment {
        id: payment_id,
        person_id: data.person_id,
        amount: data.amount,
        date: data.date,
        created_at: ts,
    })
}

/// Returns combined ledger: payments and real drug charges, sorted by date then created_at.
#[tauri::command]
pub fn get_ledger(app: AppHandle, person_id: i64) -> Result<Vec<LedgerEntry>, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;

    let mut stmt = conn
        .prepare(
            "SELECT 'payment' AS entry_type, date, amount, created_at FROM payments
             WHERE person_id = ?1
             UNION ALL
             SELECT 'drug' AS entry_type, date, price AS amount, created_at FROM person_drugs
             WHERE person_id = ?1 AND record_type = 'real' AND price IS NOT NULL
             ORDER BY date ASC, created_at ASC",
        )
        .map_err(|e| e.to_string())?;

    let entries = stmt
        .query_map(params![person_id], |row| {
            Ok(LedgerEntry {
                entry_type: row.get(0)?,
                date: row.get(1)?,
                amount: row.get(2)?,
                created_at: row.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(entries)
}
