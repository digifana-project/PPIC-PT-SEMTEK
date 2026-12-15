const bcrypt = require('bcryptjs');
const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || 'protrack',
});

async function seedData() {
  const client = await pool.connect();
  try {
    console.log('--- SEEDING INITIAL MASTER DATA ---');
    await client.query('BEGIN');

    // 1. Seed Prioritas
    console.log('1. Seeding Prioritas...');
    const prioritasList = [
      { label: 'Urgent', level: 1 },
      { label: 'High', level: 2 },
      { label: 'Normal', level: 3 },
      { label: 'Low', level: 4 },
    ];
    for (const p of prioritasList) {
      await client.query(
        `INSERT INTO prioritas (label, level)
         VALUES ($1, $2)
         ON CONFLICT (level) DO NOTHING`,
        [p.label, p.level]
      );
    }

    // 2. Seed Default Owner & System Admin Accounts
    console.log('2. Seeding Default Accounts...');
    const salt = await bcrypt.genSalt(10);
    const adminSysPasswordHash = await bcrypt.hash('admin123', salt);
    const ownerPasswordHash = await bcrypt.hash('owner123', salt);
    const adminProdPasswordHash = await bcrypt.hash('prod123', salt);
    const engPasswordHash = await bcrypt.hash('eng123', salt);

    await client.query(
      `INSERT INTO users (nama, username, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (username) DO UPDATE SET nama = EXCLUDED.nama`,
      ['Admin Produksi', 'admin', adminSysPasswordHash, 'admin_produksi', 'active']
    );

    await client.query(
      `INSERT INTO users (nama, username, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (username) DO UPDATE SET nama = EXCLUDED.nama`,
      ['Owner', 'owner', ownerPasswordHash, 'owner', 'active']
    );

    await client.query(
      `INSERT INTO users (nama, username, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (username) DO UPDATE SET nama = EXCLUDED.nama`,
      ['Admin Produksi', 'admin_prod', adminProdPasswordHash, 'admin_produksi', 'active']
    );

    await client.query(
      `INSERT INTO users (nama, username, password_hash, role, status)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (username) DO UPDATE SET nama = EXCLUDED.nama`,
      ['Engineering', 'engineering', engPasswordHash, 'engineering', 'active']
    );

    // 3. Seed Master Proses (9 Stations for Live TV)
    console.log('3. Seeding Master Proses...');
    const prosesList = [
      { nama_proses: 'Laser Cutting', tipe: 'internal' },
      { nama_proses: 'Laser Pipa', tipe: 'internal' },
      { nama_proses: 'Bending', tipe: 'internal' },
      { nama_proses: 'Roll Pipa & Press Pipa', tipe: 'internal' },
      { nama_proses: 'Machining', tipe: 'internal' },
      { nama_proses: 'Fabrikasi', tipe: 'internal' },
      { nama_proses: 'Finishing', tipe: 'internal' },
      { nama_proses: 'Powder Coating', tipe: 'internal' },
      { nama_proses: 'Assembling', tipe: 'internal' }
    ];
    for (const proc of prosesList) {
      await client.query(
        `INSERT INTO master_proses (nama_proses, tipe)
         SELECT $1, $2
         WHERE NOT EXISTS (SELECT 1 FROM master_proses WHERE nama_proses = $1)`,
        [proc.nama_proses, proc.tipe]
      );
    }

    await client.query('COMMIT');
    console.log('Seeding selesai dengan sukses!');
    console.log('\nAkun Default Login:');
    console.log('- Role Admin System    : Username = "admin", Password = "admin123"');
    console.log('- Role Owner           : Username = "owner", Password = "owner123"');
    console.log('- Role Admin Produksi  : Username = "admin_prod", Password = "prod123"');
    console.log('- Role Engineering     : Username = "engineering", Password = "eng123"');
    console.log('- Role Engineering         : Username = "engineering", Password = "eng123"');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Seeding error:', error);
  } finally {
    client.release();
    await pool.end();
  }
}

seedData();
