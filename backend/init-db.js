const { Client } = require('pg');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

async function initDatabase() {
  const adminClient = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: 'postgres' // connect to default postgres db first
  });

  try {
    console.log('Connecting to PostgreSQL server...');
    await adminClient.connect();
    console.log('Connected successfully!');

    // Check if database protrack exists
    const checkDb = await adminClient.query("SELECT 1 FROM pg_database WHERE datname = 'protrack'");
    if (checkDb.rows.length === 0) {
      console.log("Database 'protrack' does not exist. Creating it...");
      await adminClient.query('CREATE DATABASE protrack');
      console.log("Database 'protrack' created successfully!");
    } else {
      console.log("Database 'protrack' already exists.");
    }
    await adminClient.end();

    // Connect to protrack database and execute DDL
    console.log("Connecting to 'protrack' database to apply DDL...");
    const protrackClient = new Client({
      host: process.env.DB_HOST || 'localhost',
      port: process.env.DB_PORT || 5432,
      user: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD,
      database: 'protrack'
    });

    await protrackClient.connect();
    
    // Read SQL file
    const sqlPath = path.join(__dirname, '..', 'semtek_protrack_ddl_v1.1.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');

    console.log('Executing DDL schema...');
    await protrackClient.query(sqlContent);
    console.log('DDL schema executed successfully! All tables, enums, indexes, and triggers are ready.');

    // Verify tables created
    const tables = await protrackClient.query(`
      SELECT table_name 
      FROM information_schema.tables 
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    console.log('\n--- DAFTAR TABEL TERVERIFIKASI DI DATABASE PROTRACK ---');
    tables.rows.forEach((row, i) => {
      console.log(`${i + 1}. ${row.table_name}`);
    });

    await protrackClient.end();
    console.log('\nInisialisasi database 100% SUKSES!');
  } catch (error) {
    console.error('Error during database initialization:', error.message);
    if (adminClient) await adminClient.end().catch(() => {});
  }
}

initDatabase();
