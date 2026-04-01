use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::db;

#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Person {
    pub id: i64,
    pub name: String,
    pub family_name: String,
    pub national_number: String,
    pub file_number: Option<i64>,
    pub phone_number: Option<String>,
    pub father_name: Option<String>,
    pub age: Option<i64>,
    pub gender: Option<String>,
    pub notes: Option<String>,
    pub debt: i64,
    pub created_at: String,
    pub updated_at: String,
    pub formal_drug_type: Option<String>,
    pub last_drug_type: Option<String>,
    pub last_drug_date: Option<String>,
}

#[derive(Debug, Deserialize)]
pub struct PersonInput {
    pub name: String,
    pub family_name: String,
    pub national_number: String,
    pub file_number: Option<i64>,
    pub phone_number: Option<String>,
    pub father_name: Option<String>,
    pub age: Option<i64>,
    pub gender: Option<String>,
    pub notes: Option<String>,
    pub formal_drug_type: Option<String>,
}

fn db_path(app: &AppHandle) -> std::path::PathBuf {
    app.path()
        .app_data_dir()
        .expect("no app data dir")
        .join("clinic.db")
}

fn row_to_person(row: &rusqlite::Row) -> rusqlite::Result<Person> {
    Ok(Person {
        id: row.get(0)?,
        name: row.get(1)?,
        family_name: row.get(2)?,
        national_number: row.get(3)?,
        file_number: row.get(4)?,
        phone_number: row.get(5)?,
        father_name: row.get(6)?,
        age: row.get(7)?,
        gender: row.get(8)?,
        notes: row.get(9)?,
        debt: row.get(10)?,
        created_at: row.get(11)?,
        updated_at: row.get(12)?,
        formal_drug_type: row.get(13)?,
        last_drug_type: row.get(14)?,
        last_drug_date: row.get(15)?,
    })
}

#[tauri::command]
pub fn get_persons(
    app: AppHandle,
    search: String,
    gender_filter: Option<String>,
) -> Result<Vec<Person>, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let pattern = format!("%{}%", search);

    let mut stmt = conn
        .prepare(
            "SELECT p.id, p.name, p.family_name, p.national_number, p.file_number,
                    p.phone_number, p.father_name, p.age, p.gender, p.notes,
                    p.debt, p.created_at, p.updated_at, p.formal_drug_type,
                    (SELECT drug_type FROM person_drugs
                     WHERE person_id=p.id AND record_type='real'
                     ORDER BY date DESC, created_at DESC LIMIT 1) as last_drug_type,
                    (SELECT date FROM person_drugs
                     WHERE person_id=p.id AND record_type='real'
                     ORDER BY date DESC, created_at DESC LIMIT 1) as last_drug_date
             FROM persons p
             WHERE (p.name LIKE ?1 OR p.family_name LIKE ?1 OR p.national_number LIKE ?1)
               AND (?2 IS NULL OR p.gender = ?2)
             ORDER BY p.family_name, p.name",
        )
        .map_err(|e| e.to_string())?;

    let persons = stmt
        .query_map(params![pattern, gender_filter], row_to_person)
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(persons)
}

#[tauri::command]
pub fn get_person(app: AppHandle, id: i64) -> Result<Person, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    conn.query_row(
        "SELECT id, name, family_name, national_number, file_number,
                phone_number, father_name, age, gender, notes,
                debt, created_at, updated_at, formal_drug_type,
                NULL as last_drug_type, NULL as last_drug_date
         FROM persons WHERE id = ?1",
        params![id],
        row_to_person,
    )
    .map_err(|e| e.to_string())
}

#[tauri::command]
pub fn add_person(app: AppHandle, data: PersonInput) -> Result<Person, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let now = chrono_now();

    conn.execute(
        "INSERT INTO persons (name, family_name, national_number, file_number,
             phone_number, father_name, age, gender, notes, debt,
             formal_drug_type, created_at, updated_at)
         VALUES (?1,?2,?3,?4,?5,?6,?7,?8,?9,0,?10,?11,?12)",
        params![
            data.name, data.family_name, data.national_number,
            data.file_number, data.phone_number, data.father_name,
            data.age, data.gender, data.notes,
            data.formal_drug_type, now, now
        ],
    )
    .map_err(|e| {
        if e.to_string().contains("UNIQUE") {
            "A person with this national number already exists.".to_string()
        } else {
            e.to_string()
        }
    })?;

    let id = conn.last_insert_rowid();
    get_person(app, id)
}

#[tauri::command]
pub fn update_person(app: AppHandle, id: i64, data: PersonInput) -> Result<Person, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let now = chrono_now();

    conn.execute(
        "UPDATE persons SET name=?1, family_name=?2, national_number=?3,
             file_number=?4, phone_number=?5, father_name=?6,
             age=?7, gender=?8, notes=?9, formal_drug_type=?10, updated_at=?11
         WHERE id=?12",
        params![
            data.name, data.family_name, data.national_number,
            data.file_number, data.phone_number, data.father_name,
            data.age, data.gender, data.notes,
            data.formal_drug_type, now, id
        ],
    )
    .map_err(|e| e.to_string())?;

    get_person(app, id)
}

fn chrono_now() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs();
    format!("{}", secs)
}
