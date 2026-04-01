use rusqlite::params;
#[allow(unused_imports)]
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::fs;
use tauri::{AppHandle, Manager};

use crate::db;
use crate::db::migrations::run_migrations;

fn db_path(app: &AppHandle) -> std::path::PathBuf {
    app.path().app_data_dir().expect("no app data dir").join("clinic.db")
}

#[tauri::command]
pub fn export_db(app: AppHandle, dest_path: String) -> Result<(), String> {
    let src = db_path(&app);
    fs::copy(&src, &dest_path).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn import_db(app: AppHandle, src_path: String) -> Result<(), String> {
    let dest = db_path(&app);
    fs::copy(&src_path, &dest).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn export_json(app: AppHandle, dest_path: String) -> Result<(), String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;

    let brands = query_all_json(&conn, "SELECT * FROM drug_brands")?;
    let persons = query_all_json(&conn, "SELECT * FROM persons")?;
    let inventory = query_all_json(&conn, "SELECT * FROM inventory")?;
    let person_drugs = query_all_json(&conn, "SELECT * FROM person_drugs")?;
    let payments = query_all_json(&conn, "SELECT * FROM payments")?;

    let export = json!({
        "version": 1,
        "drug_brands": brands,
        "persons": persons,
        "inventory": inventory,
        "person_drugs": person_drugs,
        "payments": payments
    });

    fs::write(&dest_path, serde_json::to_string_pretty(&export).unwrap())
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
pub fn import_json(app: AppHandle, src_path: String) -> Result<(), String> {
    let content = fs::read_to_string(&src_path).map_err(|e| e.to_string())?;
    let data: Value = serde_json::from_str(&content).map_err(|e| e.to_string())?;

    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;

    conn.execute_batch("
        BEGIN;
        DELETE FROM payments;
        DELETE FROM person_drugs;
        DELETE FROM inventory;
        DELETE FROM persons;
        DELETE FROM drug_brands;
    ").map_err(|e| e.to_string())?;

    run_migrations(&conn).map_err(|e| e.to_string())?;

    if let Some(brands) = data["drug_brands"].as_array() {
        for b in brands {
            let is_builtin = b["is_builtin"].as_i64().unwrap_or(0);
            // skip built-ins already seeded
            if is_builtin == 0 {
                if let Some(name) = b["name"].as_str() {
                    conn.execute(
                        "INSERT OR IGNORE INTO drug_brands (name, is_builtin) VALUES (?1, 0)",
                        params![name],
                    ).map_err(|e| e.to_string())?;
                }
            }
        }
    }

    restore_table(&conn, &data, "persons", &[
        "id","name","family_name","national_number","file_number",
        "phone_number","father_name","age","gender","notes","debt","created_at","updated_at","formal_drug_type",
    ])?;
    restore_table(&conn, &data, "inventory", &[
        "id","drug_type","brand_id","form","dosage","amount_added","amount_remaining","date","price","created_at",
    ])?;
    restore_table(&conn, &data, "person_drugs", &[
        "id","person_id","record_type","drug_type","brand_id","form","dosage","amount","date","price","created_at",
    ])?;
    restore_table(&conn, &data, "payments", &[
        "id","person_id","amount","date","created_at",
    ])?;

    conn.execute_batch("COMMIT;").map_err(|e| e.to_string())?;

    Ok(())
}

fn query_all_json(conn: &rusqlite::Connection, sql: &str) -> Result<Vec<Value>, String> {
    let mut stmt = conn.prepare(sql).map_err(|e| e.to_string())?;
    let col_count = stmt.column_count();
    let col_names: Vec<String> = (0..col_count).map(|i| stmt.column_name(i).unwrap_or("").to_string()).collect();

    let rows = stmt
        .query_map([], |row| {
            let mut obj = serde_json::Map::new();
            for (i, name) in col_names.iter().enumerate() {
                let val: rusqlite::types::Value = row.get(i)?;
                obj.insert(name.clone(), rusqlite_val_to_json(val));
            }
            Ok(Value::Object(obj))
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(rows)
}

fn rusqlite_val_to_json(val: rusqlite::types::Value) -> Value {
    match val {
        rusqlite::types::Value::Null => Value::Null,
        rusqlite::types::Value::Integer(i) => json!(i),
        rusqlite::types::Value::Real(f) => json!(f),
        rusqlite::types::Value::Text(s) => json!(s),
        rusqlite::types::Value::Blob(b) => json!(b),
    }
}

fn restore_table(conn: &rusqlite::Connection, data: &Value, table: &str, cols: &[&str]) -> Result<(), String> {
    if let Some(rows) = data[table].as_array() {
        let placeholders = cols.iter().enumerate().map(|(i, _)| format!("?{}", i + 1)).collect::<Vec<_>>().join(",");
        let sql = format!("INSERT OR REPLACE INTO {} ({}) VALUES ({})", table, cols.join(","), placeholders);
        let mut stmt = conn.prepare(&sql).map_err(|e| e.to_string())?;

        for row in rows {
            let values: Vec<rusqlite::types::Value> = cols.iter().map(|col| {
                match &row[col] {
                    Value::Null => rusqlite::types::Value::Null,
                    Value::Bool(b) => rusqlite::types::Value::Integer(if *b { 1 } else { 0 }),
                    Value::Number(n) => {
                        if let Some(i) = n.as_i64() { rusqlite::types::Value::Integer(i) }
                        else if let Some(f) = n.as_f64() { rusqlite::types::Value::Real(f) }
                        else { rusqlite::types::Value::Null }
                    }
                    Value::String(s) => rusqlite::types::Value::Text(s.clone()),
                    _ => rusqlite::types::Value::Null,
                }
            }).collect();

            stmt.execute(rusqlite::params_from_iter(values.iter())).map_err(|e| e.to_string())?;
        }
    }
    Ok(())
}
