import * as SQLite from 'expo-sqlite';

// Schéma technique minimal. Les tables métier seront créées avec des migrations versionnées.
let database: SQLite.SQLiteDatabase | undefined;

export function initializeDatabase(): SQLite.SQLiteDatabase {
  if (database) return database;

  const db = SQLite.openDatabaseSync('corxp.db');
  db.execSync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
  db.execSync(`
    CREATE TABLE IF NOT EXISTS app_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
    INSERT OR IGNORE INTO app_meta (key, value) VALUES ('schema_version', '0');
  `);
  database = db;
  return db;
}
