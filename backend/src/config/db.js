// Fase 5: DB_DRIVER=sqlite untuk mode LAN offline; selainnya Postgres/Supabase.
if (process.env.DB_DRIVER === 'sqlite') {
  module.exports = require('./dbSqlite');
} else {
const { Pool } = require('pg');
require('dotenv').config();

// Fase 1: DATABASE_URL Supabase Postgres. Fallback komponen lokal untuk dev.
const poolConfig = process.env.DATABASE_URL
  ? {
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('supabase') || process.env.PGSSL === 'require'
        ? { rejectUnauthorized: false }
        : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 10000,
    }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT, 10) || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME || 'protrack',
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    };

const pool = new Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

/** Jalankan fn(client) dalam satu transaksi; rollback otomatis bila throw. */
async function withTransaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool,
  connect: () => pool.connect(),
  withTransaction,
};
}

