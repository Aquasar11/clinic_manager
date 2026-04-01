pub mod migrations;

use rusqlite::{Connection, Result};
use std::path::PathBuf;

pub fn open(db_path: &PathBuf) -> Result<Connection> {
    let conn = Connection::open(db_path)?;
    conn.execute_batch("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;")?;
    Ok(conn)
}
