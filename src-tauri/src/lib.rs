mod commands;
mod db;

use commands::{brands::*, dashboard::*, data::*, drugs::*, inventory::*, payments::*, persons::*};
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .setup(|app| {
            let data_dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&data_dir)?;
            let db_path = data_dir.join("clinic.db");
            let conn = db::open(&db_path)?;
            db::migrations::run_migrations(&conn)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            // persons
            get_persons, get_person, add_person, update_person,
            // brands
            get_brands, add_brand, delete_brand,
            // inventory
            get_inventory, get_inventory_grouped, add_inventory, get_stock,
            // drugs
            add_real_drug, get_person_drugs,
            // payments
            add_payment, get_ledger,
            // dashboard
            get_dashboard_stats,
            // data
            export_db, import_db, export_json, import_json,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
