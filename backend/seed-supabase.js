// Seed master minimal Fase 1. Jalankan SETELAH migrasi 0001 di Supabase.
// Juga membuat 6 user demo untuk tombol quick-login (dihapus saat finishing).
// Pakai:  node seed-supabase.js   (butuh DATABASE_URL di ../.env)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const db = require('./src/config/db');

async function main() {
  // ADMIN_PASSWORD tidak lagi wajib: semua user (termasuk owner) memakai password demo template.

  await db.withTransaction(async (client) => {
    const prosesNames = [
      ['Laser Cutting', 1, 'internal'],
      ['Laser Pipa', 2, 'internal'],
      ['Bending', 3, 'internal'],
      ['Roll Pipa & Press Pipa', 4, 'internal'],
      ['Machining', 5, 'internal'],
      ['Fabrikasi', 6, 'internal'],
      ['Finishing', 7, 'internal'],
      ['Powder Coating', 8, 'internal'],
      ['Assembling', 9, 'internal'],
      ['Subcont', 10, 'subcont'],
    ];
    const prosesIds = {};
    for (const [nama, urutan, tipe] of prosesNames) {
      const { rows } = await client.query(
        'INSERT INTO master_proses (nama_proses, urutan_default, tipe) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING RETURNING id',
        [nama, urutan, tipe]
      );
      prosesIds[nama] = rows.length
        ? rows[0].id
        : (await client.query('SELECT id FROM master_proses WHERE nama_proses = $1', [nama])).rows[0].id;
    }

    const deptProses = [
      ['Laser Cutting', ['Laser Cutting', 'Laser Pipa']],
      ['Bending & Forming', ['Bending', 'Roll Pipa & Press Pipa']],
      ['Welding & Fabrikasi', ['Machining', 'Fabrikasi']],
    ];
    for (const [deptNama, prosesList] of deptProses) {
      let deptId;
      const existing = await client.query('SELECT id FROM departemen WHERE nama = $1', [deptNama]);
      if (existing.rows.length) deptId = existing.rows[0].id;
      else deptId = (await client.query('INSERT INTO departemen (nama) VALUES ($1) RETURNING id', [deptNama])).rows[0].id;
      for (const p of prosesList) {
        await client.query(
          'INSERT INTO departemen_proses (departemen_id, proses_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [deptId, prosesIds[p]]
        );
      }
    }

    for (const [label, level] of [['Urgent (Cito)', 1], ['High', 2], ['Normal', 3]]) {
      await client.query('INSERT INTO prioritas (label, level) VALUES ($1, $2) ON CONFLICT (level) DO NOTHING', [label, level]);
    }

    // User demo 6 role untuk tombol quick-login template (dihapus saat finishing).
    // Password sesuai DEMO_USERS di frontend/src/pages/Login.jsx.
    const demoUsers = [
      ['owner', 'owner123', 'owner'],
      ['admin_prod', 'prod123', 'admin_produksi'],
      ['engineering', 'eng123', 'engineering'],
      ['supervisor', 'spv123', 'supervisor'],
      ['qc', 'qc123', 'qc'],
      ['operator', 'op123', 'operator'],
    ];
    for (const [username, password, role] of demoUsers) {
      const demoHash = await bcrypt.hash(password, 10);
      await client.query(
        `INSERT INTO users (nama, username, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash, role = EXCLUDED.role`,
        [username, username, demoHash, role]
      );
    }
  });

  console.log('Seed master selesai: 10 proses, 3 departemen, 3 prioritas, 6 user demo.');
  await db.pool.end();
}

main().catch(async (err) => {
  console.error('Seed gagal:', err.message);
  await db.pool.end().catch(() => {});
  process.exit(1);
});
