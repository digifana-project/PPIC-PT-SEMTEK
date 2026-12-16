// Adapter SQLite untuk mode LAN offline-first (Fase 5).
// API sama seperti db.js Postgres: query(text, params) -> {rows}, withTransaction(fn).
// SQL memakai placeholder $1..$n (gaya pg) dan diubah ke ? di sini.
// ponytail: query kompleks (reports) belum didukung di SQLite; tambah saat Fase 5 penuh.
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const dbPath = process.env.SQLITE_PATH || path.join(__dirname, '../../data/protrack.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
sqlite.exec(fs.readFileSync(path.join(__dirname, '../database/sqlite-schema.sql'), 'utf8'));

function toSqliteSql(text) {
  return text.replace(/\$(\d+)/g, '?').replace(/\bNOW\(\)/gi, "datetime('now')").replace(/CURRENT_DATE/gi, "date('now')");
}

function query(text, params = []) {
  const sql = toSqliteSql(text);
  const upper = sql.trim().toUpperCase();
  if (upper.startsWith('SELECT') || upper.startsWith('WITH')) {
    return { rows: sqlite.prepare(sql).all(...params) };
  }
  const info = sqlite.prepare(sql).run(...params);
  return { rows: info.lastInsertRowid ? [{ id: info.lastInsertRowid }] : [], rowCount: info.changes };
}

async function withTransaction(fn) {
  sqlite.exec('BEGIN');
  try {
    const result = await fn({ query });
    sqlite.exec('COMMIT');
    return result;
  } catch (err) {
    sqlite.exec('ROLLBACK');
    throw err;
  }
}

module.exports = { query, withTransaction, pool: { end: async () => sqlite.close() } };
