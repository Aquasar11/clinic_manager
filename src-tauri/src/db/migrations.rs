use rusqlite::{Connection, Result};

pub fn run_migrations(conn: &Connection) -> Result<()> {
    conn.execute_batch("PRAGMA journal_mode=WAL;")?;
    conn.execute_batch("PRAGMA foreign_keys=ON;")?;

    conn.execute_batch("
        CREATE TABLE IF NOT EXISTS drug_brands (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT    NOT NULL UNIQUE,
            is_builtin  INTEGER NOT NULL DEFAULT 0
        );

        INSERT OR IGNORE INTO drug_brands (name, is_builtin) VALUES
            ('Zagros',      1),
            ('Faran',       1),
            ('Soha',        1),
            ('Tamad',       1),
            ('Daru Pakhsh', 1);

        CREATE TABLE IF NOT EXISTS persons (
            id              INTEGER PRIMARY KEY AUTOINCREMENT,
            name            TEXT    NOT NULL,
            family_name     TEXT    NOT NULL,
            national_number TEXT    NOT NULL UNIQUE,
            file_number     INTEGER,
            phone_number    TEXT,
            father_name     TEXT,
            age             INTEGER,
            gender          TEXT CHECK(gender IN ('M','F')),
            notes           TEXT,
            debt            INTEGER NOT NULL DEFAULT 0,
            created_at      TEXT    NOT NULL,
            updated_at      TEXT    NOT NULL
        );

        CREATE TABLE IF NOT EXISTS inventory (
            id               INTEGER PRIMARY KEY AUTOINCREMENT,
            drug_type        TEXT    NOT NULL CHECK(drug_type IN ('Methadone','B2','Opium')),
            brand_id         INTEGER NOT NULL REFERENCES drug_brands(id),
            form             TEXT    NOT NULL CHECK(form IN ('Syrup','Tablet')),
            dosage           INTEGER NOT NULL,
            amount_added     INTEGER NOT NULL,
            amount_remaining INTEGER NOT NULL,
            date             TEXT    NOT NULL,
            price            INTEGER,
            created_at       TEXT    NOT NULL
        );

        CREATE TABLE IF NOT EXISTS person_drugs (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            person_id   INTEGER NOT NULL REFERENCES persons(id),
            record_type TEXT    NOT NULL CHECK(record_type IN ('formal','real')),
            drug_type   TEXT    NOT NULL CHECK(drug_type IN ('Methadone','B2','Opium')),
            brand_id    INTEGER NOT NULL REFERENCES drug_brands(id),
            form        TEXT    NOT NULL CHECK(form IN ('Syrup','Tablet')),
            dosage      INTEGER NOT NULL,
            amount      INTEGER NOT NULL,
            date        TEXT    NOT NULL,
            price       INTEGER,
            created_at  TEXT    NOT NULL
        );

        CREATE TABLE IF NOT EXISTS payments (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            person_id  INTEGER NOT NULL REFERENCES persons(id),
            amount     INTEGER NOT NULL,
            date       TEXT    NOT NULL,
            created_at TEXT    NOT NULL
        );
    ")?;

    // Idempotent migration: add formal_drug_type column if it doesn't exist
    let _ = conn.execute_batch(
        "ALTER TABLE persons ADD COLUMN formal_drug_type TEXT CHECK(formal_drug_type IN ('Methadone','B2','Opium'));",
    );

    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_migrations_run_clean() {
        let conn = Connection::open_in_memory().unwrap();
        assert!(run_migrations(&conn).is_ok());
    }

    #[test]
    fn test_builtin_brands_seeded() {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        let count: i64 = conn
            .query_row("SELECT COUNT(*) FROM drug_brands WHERE is_builtin=1", [], |r| r.get(0))
            .unwrap();
        assert_eq!(count, 5);
    }

    #[test]
    fn test_migrations_idempotent() {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        assert!(run_migrations(&conn).is_ok());
    }

    #[test]
    fn test_formal_drug_type_column_exists() {
        let conn = Connection::open_in_memory().unwrap();
        run_migrations(&conn).unwrap();
        conn.execute(
            "INSERT INTO persons (name,family_name,national_number,debt,created_at,updated_at,formal_drug_type) VALUES ('A','B','1234567890',0,'0','0','Methadone')",
            [],
        ).unwrap();
        let fdt: Option<String> = conn
            .query_row("SELECT formal_drug_type FROM persons WHERE national_number='1234567890'", [], |r| r.get(0))
            .unwrap();
        assert_eq!(fdt, Some("Methadone".to_string()));
    }
}
