// Seed mode LAN SQLite: jalankan dengan DB_DRIVER=sqlite.
// Bila DATABASE_URL tersedia, master ditarik dari Supabase dengan UUID yang sama
// (bootstrap) agar push balik tidak bentrok. Tanpa DATABASE_URL, dibuat lokal baru.
process.env.DB_DRIVER = 'sqlite';
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const db = require('./src/config/db');
const { newId } = require('./src/utils/ids');

async function pullMasterFromSupabase() {
  if (!process.env.DATABASE_URL) return null;
  const { Pool } = require('pg');
  const pg = new Pool({ connectionString: process.env.DATABASE_URL, ssl: { rejectUnauthorized: false } });
  try {
    const data = {};
    for (const tbl of ['master_proses', 'departemen', 'departemen_proses', 'prioritas', 'users']) {
      data[tbl] = (await pg.query(`SELECT * FROM ${tbl}`)).rows;
    }
    return data;
  } catch (e) {
    console.log('Bootstrap dari Supabase dilewati:', e.message.slice(0, 160));
    return null;
  } finally {
    await pg.end().catch(() => {});
  }
}

async function main() {
  const remote = await pullMasterFromSupabase();
  // FK dimatikan SEBELUM BEGIN (SQLite mengabaikan perubahan pragma di dalam transaksi).
  if (db.query.__sqlite) await db.query('PRAGMA foreign_keys = OFF');
  try {
  await db.withTransaction(async (client) => {
    if (remote) {
      // Tulis baris PENUH dalam satu INSERT (kolom NOT NULL harus terisi).
      const colsOf = {
        master_proses: ['id', 'nama_proses', 'urutan_default', 'tipe', 'status', 'created_at', 'updated_at', 'deleted_at'],
        departemen: ['id', 'nama', 'created_at', 'updated_at', 'deleted_at'],
        prioritas: ['id', 'label', 'level'],
        users: ['id', 'nama', 'username', 'password_hash', 'role', 'departemen_id', 'status', 'created_at', 'updated_at', 'deleted_at'],
      };
      for (const tbl of ['master_proses', 'departemen', 'prioritas', 'users']) {
        const cols = colsOf[tbl];
        for (const row of remote[tbl]) {
          await client.query(
            `INSERT OR REPLACE INTO ${tbl} (${cols.join(', ')}) VALUES (${cols.map((_, i) => `$${i + 1}`).join(', ')})`,
            cols.map((c) => row[c] ?? null)
          );
        }
      }
      for (const row of remote.departemen_proses) {
        await client.query(
          'INSERT OR IGNORE INTO departemen_proses (id, departemen_id, proses_id) VALUES ($1, $2, $3)',
          [row.id, row.departemen_id, row.proses_id]
        );
      }
      console.log(`Bootstrap Supabase: proses=${remote.master_proses.length} departemen=${remote.departemen.length} users=${remote.users.length}`);
    } else {
      const prosesNames = [
        ['Laser Cutting', 1, 'internal'], ['Laser Pipa', 2, 'internal'], ['Bending', 3, 'internal'],
        ['Roll Pipa & Press Pipa', 4, 'internal'], ['Machining', 5, 'internal'], ['Fabrikasi', 6, 'internal'],
        ['Finishing', 7, 'internal'], ['Powder Coating', 8, 'internal'], ['Assembling', 9, 'internal'],
        ['Subcont', 10, 'subcont'],
      ];
      for (const [nama, urutan, tipe] of prosesNames) {
        await client.query('INSERT OR IGNORE INTO master_proses (id, nama_proses, urutan_default, tipe) VALUES ($1, $2, $3, $4)', [newId(), nama, urutan, tipe]);
      }
      for (const [label, level] of [['Urgent (Cito)', 1], ['High', 2], ['Normal', 3]]) {
        await client.query('INSERT OR IGNORE INTO prioritas (id, label, level) VALUES ($1, $2, $3)', [newId(), label, level]);
      }
    }

    const demoUsers = [
      ['owner', 'owner123', 'owner'], ['admin_prod', 'prod123', 'admin_produksi'],
      ['engineering', 'eng123', 'engineering'], ['supervisor', 'spv123', 'admin_produksi'],
      ['qc', 'qc123', 'qc'], ['operator', 'op123', 'operator'],
    ];
    for (const [username, password, role] of demoUsers) {
      const hash = await bcrypt.hash(password, 10);
      const existing = await client.query('SELECT id FROM users WHERE username = $1', [username]);
      if (existing.rows.length) {
        await client.query('UPDATE users SET password_hash = $1, role = $2 WHERE id = $3', [hash, role, existing.rows[0].id]);
      } else {
        await client.query('INSERT INTO users (id, nama, username, password_hash, role) VALUES ($1, $2, $3, $4, $5)', [newId(), username, username, hash, role]);
      }
    }
  });
  console.log('Seed SQLite LAN selesai.');
  await db.pool.end();
  } finally {
    if (db.query.__sqlite) await db.query('PRAGMA foreign_keys = ON').catch(() => {});
  }
}

main().catch(async (err) => {
  console.error('Seed SQLite gagal:', err.message);
  await db.pool.end().catch(() => {});
  process.exit(1);
});
