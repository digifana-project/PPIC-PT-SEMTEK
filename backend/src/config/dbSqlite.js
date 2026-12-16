// Adapter SQLite untuk mode LAN offline-first (Fase 5).
// API sama seperti db.js Postgres: query(text, params) -> Promise<{rows}>, withTransaction(fn).
// SQLite sinkron di dalam, dibungkus Promise agar pemanggil identik di kedua mode.
// SQL memakai placeholder $1..$n (gaya pg) dan diubah ke ? di sini.
// Query berat ditulis portable (CASE/SUM, group_concat, MAX) di controller;
// adapter hanya menerjemahkan placeholder, NOW(), CURRENT_DATE.
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');
const { parseMutation, rowIdOf } = require('../utils/outbox');

const dbPath = process.env.SQLITE_PATH || path.join(__dirname, '../../data/protrack.db');
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const sqlite = new Database(dbPath);
sqlite.pragma('journal_mode = WAL');
sqlite.pragma('foreign_keys = ON');
sqlite.exec(fs.readFileSync(path.join(__dirname, '../database/sqlite-schema.sql'), 'utf8'));

function toSqliteSql(text) {
  let sql = text.replace(/\$(\d+)/g, '?').replace(/\bNOW\(\)/gi, "datetime('now')").replace(/CURRENT_DATE/gi, "date('now')");
  // activity_log: created_at SQLite hanya beresolusi detik; urutan insert fisik (rowid) yang benar.
  if (/activity_log/i.test(sql)) {
    sql = sql.replace(/ORDER BY\s+([\w.]*created_at)\s+DESC/gi, (m, col) => {
      const alias = col.includes('.') ? col.split('.')[0] : null;
      return alias ? `ORDER BY ${alias}.rowid DESC` : 'ORDER BY rowid DESC';
    });
  }
  return sql;
}

function recordOutbox(sql, params, resultRows) {
  try {
    const mut = parseMutation(sql);
    if (!mut) return;
    const rowId = rowIdOf(resultRows, params);
    if (!rowId) return;
    // Payload lengkap dibaca dari baris terbaru agar sync membawa kondisi akhir.
    let payload;
    try {
      const row = sqlite.prepare(`SELECT * FROM ${mut.tbl} WHERE id = ?`).get(rowId);
      if (!row && mut.op !== 'delete') return; // bukan baris tabel ini / belum terlihat
      payload = row || { id: rowId };
    } catch { if (mut.op !== 'delete') return; payload = { id: rowId }; }
    sqlite.prepare('INSERT INTO outbox (tbl, row_id, op, payload) VALUES (?, ?, ?, ?)').run(mut.tbl, rowId, mut.op, JSON.stringify(payload));
  } catch { /* outbox gagal tidak boleh menggagalkan transaksi bisnis */ }
}

function bindValue(v) {
  if (v === undefined) return null;
  if (v instanceof Date) return v.toISOString();
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return v;
}

function query(text, params = []) {
  const safeParams = params.map(bindValue);
  return Promise.resolve().then(() => querySync(text, safeParams));
}

function querySync(text, params = []) {
  const sql = toSqliteSql(text);
  const upper = sql.trim().toUpperCase();
  // SQLite modern mendukung RETURNING: baca baris hasil seperti Postgres.
  // UUID id untuk tabel bisnis dikirim eksplisit oleh aplikasi; sisanya lastInsertRowid.
  if (upper.startsWith('SELECT') || upper.startsWith('WITH') || upper.includes(' RETURNING ')) {
    const stmt = sqlite.prepare(sql);
    const result = stmt.reader ? { rows: stmt.all(...params) } : { rows: [], rowCount: stmt.run(...params).changes };
    recordOutbox(sql, params, result.rows);
    return result;
  }
  const info = sqlite.prepare(sql).run(...params);
  const result = { rows: info.lastInsertRowid ? [{ id: info.lastInsertRowid }] : [], rowCount: info.changes };
  recordOutbox(sql, params, result.rows);
  return result;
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
query.__sqlite = true;

