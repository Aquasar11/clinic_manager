use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::db;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Brand {
    pub id: i64,
    pub name: String,
    pub is_builtin: bool,
}

fn db_path(app: &AppHandle) -> std::path::PathBuf {
    app.path().app_data_dir().expect("no app data dir").join("clinic.db")
}

#[tauri::command]
pub fn get_brands(app: AppHandle) -> Result<Vec<Brand>, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let mut stmt = conn
        .prepare("SELECT id, name, is_builtin FROM drug_brands ORDER BY is_builtin DESC, name")
        .map_err(|e| e.to_string())?;

    let brands = stmt
        .query_map([], |row| {
            Ok(Brand {
                id: row.get(0)?,
                name: row.get(1)?,
                is_builtin: row.get::<_, i64>(2)? == 1,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(brands)
}

#[tauri::command]
pub fn add_brand(app: AppHandle, name: String) -> Result<Brand, String> {
    let trimmed = name.trim().to_string();
    if trimmed.is_empty() {
        return Err("Brand name cannot be empty.".to_string());
    }
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    conn.execute(
        "INSERT INTO drug_brands (name, is_builtin) VALUES (?1, 0)",
        params![trimmed],
    )
    .map_err(|e| {
        if e.to_string().contains("UNIQUE") {
            "A brand with this name already exists.".to_string()
        } else {
            e.to_string()
        }
    })?;

    let id = conn.last_insert_rowid();
    Ok(Brand { id, name: trimmed, is_builtin: false })
}

#[tauri::command]
pub fn delete_brand(app: AppHandle, id: i64) -> Result<(), String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;

    let is_builtin: i64 = conn
        .query_row("SELECT is_builtin FROM drug_brands WHERE id=?1", params![id], |r| r.get(0))
        .map_err(|_| "Brand not found.".to_string())?;

    if is_builtin == 1 {
        return Err("Built-in brands cannot be deleted.".to_string());
    }

    let in_use: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM (
                SELECT brand_id FROM inventory WHERE brand_id=?1
                UNION ALL
                SELECT brand_id FROM person_drugs WHERE brand_id=?1
             )",
            params![id],
            |r| r.get(0),
        )
        .map_err(|e| e.to_string())?;

    if in_use > 0 {
        return Err("Cannot delete brand: it is referenced by existing records.".to_string());
    }

    conn.execute("DELETE FROM drug_brands WHERE id=?1", params![id])
        .map_err(|e| e.to_string())?;

    Ok(())
}
