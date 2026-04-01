use rusqlite::params;
use serde::{Deserialize, Serialize};
use tauri::{AppHandle, Manager};

use crate::db;

#[derive(Debug, Serialize, Deserialize)]
pub struct DrugStat {
    pub drug_type: String,
    pub brand_name: String,
    pub form: String,
    pub dosage: i64,
    pub total_amount: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct InventorySummary {
    pub drug_type: String,
    pub brand_name: String,
    pub form: String,
    pub dosage: i64,
    pub amount_remaining: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct TopDebtor {
    pub id: i64,
    pub name: String,
    pub family_name: String,
    pub debt: i64,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct DashboardStats {
    pub new_persons: i64,
    pub total_payments: i64,
    pub real_drug_count: i64,
    pub formal_drug_count: i64,
    pub drug_stats: Vec<DrugStat>,
    pub inventory_summary: Vec<InventorySummary>,
    pub top_debtors: Vec<TopDebtor>,
}

fn db_path(app: &AppHandle) -> std::path::PathBuf {
    app.path().app_data_dir().expect("no app data dir").join("clinic.db")
}

/// month_prefix: e.g. "1404/01"
#[tauri::command]
pub fn get_dashboard_stats(app: AppHandle, month_prefix: String) -> Result<DashboardStats, String> {
    let conn = db::open(&db_path(&app)).map_err(|e| e.to_string())?;
    let pattern = format!("{}%", month_prefix);

    // New persons: count persons who have at least one drug or payment record this month
    let new_persons: i64 = conn
        .query_row(
            "SELECT COUNT(DISTINCT p.id) FROM persons p
             LEFT JOIN person_drugs pd ON pd.person_id = p.id AND pd.date LIKE ?1
             LEFT JOIN payments pay ON pay.person_id = p.id AND pay.date LIKE ?1
             WHERE pd.id IS NOT NULL OR pay.id IS NOT NULL",
            params![pattern],
            |r| r.get(0),
        )
        .unwrap_or(0);

    // Total payments this month
    let total_payments: i64 = conn
        .query_row(
            "SELECT COALESCE(SUM(amount),0) FROM payments WHERE date LIKE ?1",
            params![pattern],
            |r| r.get(0),
        )
        .unwrap_or(0);

    // Real drug count this month
    let real_drug_count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM person_drugs WHERE record_type='real' AND date LIKE ?1",
            params![pattern],
            |r| r.get(0),
        )
        .unwrap_or(0);

    // Formal drug count this month
    let formal_drug_count: i64 = conn
        .query_row(
            "SELECT COUNT(*) FROM person_drugs WHERE record_type='formal' AND date LIKE ?1",
            params![pattern],
            |r| r.get(0),
        )
        .unwrap_or(0);

    // Drug stats (real dispensed this month grouped by drug/brand/form/dosage)
    let mut drug_stmt = conn
        .prepare(
            "SELECT pd.drug_type, b.name, pd.form, pd.dosage, SUM(pd.amount) as total
             FROM person_drugs pd JOIN drug_brands b ON b.id = pd.brand_id
             WHERE pd.record_type='real' AND pd.date LIKE ?1
             GROUP BY pd.drug_type, pd.brand_id, pd.form, pd.dosage
             ORDER BY total DESC",
        )
        .map_err(|e| e.to_string())?;

    let drug_stats = drug_stmt
        .query_map(params![pattern], |row| {
            Ok(DrugStat {
                drug_type: row.get(0)?,
                brand_name: row.get(1)?,
                form: row.get(2)?,
                dosage: row.get(3)?,
                total_amount: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    // Inventory summary
    let mut inv_stmt = conn
        .prepare(
            "SELECT i.drug_type, b.name, i.form, i.dosage, SUM(i.amount_remaining) as remaining
             FROM inventory i JOIN drug_brands b ON b.id = i.brand_id
             GROUP BY i.drug_type, i.brand_id, i.form, i.dosage
             ORDER BY i.drug_type, b.name",
        )
        .map_err(|e| e.to_string())?;

    let inventory_summary = inv_stmt
        .query_map([], |row| {
            Ok(InventorySummary {
                drug_type: row.get(0)?,
                brand_name: row.get(1)?,
                form: row.get(2)?,
                dosage: row.get(3)?,
                amount_remaining: row.get(4)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    // Top 5 debtors
    let mut debt_stmt = conn
        .prepare(
            "SELECT id, name, family_name, debt FROM persons WHERE debt > 0
             ORDER BY debt DESC LIMIT 5",
        )
        .map_err(|e| e.to_string())?;

    let top_debtors = debt_stmt
        .query_map([], |row| {
            Ok(TopDebtor {
                id: row.get(0)?,
                name: row.get(1)?,
                family_name: row.get(2)?,
                debt: row.get(3)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<rusqlite::Result<Vec<_>>>()
        .map_err(|e| e.to_string())?;

    Ok(DashboardStats {
        new_persons,
        total_payments,
        real_drug_count,
        formal_drug_count,
        drug_stats,
        inventory_summary,
        top_debtors,
    })
}
