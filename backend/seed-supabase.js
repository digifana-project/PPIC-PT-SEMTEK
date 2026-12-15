// Seed master minimal Fase 1. Jalankan SETELAH migrasi 0001 di Supabase.
// Password admin dibaca dari ADMIN_PASSWORD; wajib di-set, tidak ada default.
// Pakai:  node seed-supabase.js   (butuh DATABASE_URL + JWT tidak perlu)
require('dotenv').config({ path: require('path').join(__dirname, '../.env') });
const bcrypt = require('bcryptjs');
const db = require('./src/config/db');

async function main() {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) throw new Error('ADMIN_PASSWORD wajib di-set di .env');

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

    const hash = await bcrypt.hash(adminPassword, 10);
    await client.query(
      `INSERT INTO users (nama, username, password_hash, role)
       VALUES ('Owner', 'owner', $1, 'owner')
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [hash]
    );
  });

  console.log('Seed master selesai: 10 proses, 3 departemen, 3 prioritas, user owner.');
  await db.pool.end();
}

main().catch(async (err) => {
  console.error('Seed gagal:', err.message);
  await db.pool.end().catch(() => {});
  process.exit(1);
});
