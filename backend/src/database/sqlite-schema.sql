-- SEMTEK ProTrack Fase 5 — skema SQLite lokal (server LAN offline-first).
-- Mirror struktur Supabase (PK UUID sama) agar push-only sync langsung cocok.
-- Enum CHECK, tanpa trigger append-only (ditegakkan di aplikasi saat mode sqlite).

CREATE TABLE IF NOT EXISTS master_proses (
  id TEXT PRIMARY KEY, nama_proses TEXT NOT NULL, urutan_default INTEGER,
  tipe TEXT NOT NULL DEFAULT 'internal' CHECK (tipe IN ('internal','subcont')),
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS departemen (
  id TEXT PRIMARY KEY, nama TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS departemen_proses (
  id TEXT PRIMARY KEY, departemen_id TEXT NOT NULL REFERENCES departemen(id),
  proses_id TEXT NOT NULL REFERENCES master_proses(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(departemen_id, proses_id)
);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, nama TEXT NOT NULL, username TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('engineering','admin_produksi','operator','owner')),
  departemen_id TEXT REFERENCES departemen(id), status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS master_karyawan (
  id TEXT PRIMARY KEY, nomor_induk TEXT NOT NULL UNIQUE, nama TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS karyawan_proses (
  id TEXT PRIMARY KEY, karyawan_id TEXT NOT NULL REFERENCES master_karyawan(id),
  proses_id TEXT NOT NULL REFERENCES master_proses(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), UNIQUE(karyawan_id, proses_id)
);
CREATE TABLE IF NOT EXISTS customers (
  id TEXT PRIMARY KEY, kode TEXT NOT NULL UNIQUE, nama TEXT NOT NULL, alamat TEXT, pic TEXT, telepon TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS vendors_subcont (
  id TEXT PRIMARY KEY, kode TEXT NOT NULL UNIQUE, nama TEXT NOT NULL, jenis_proses TEXT, pic TEXT, telepon TEXT,
  alamat TEXT, status TEXT NOT NULL DEFAULT 'active',
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS prioritas (
  id TEXT PRIMARY KEY, label TEXT NOT NULL, level INTEGER NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS mesin (
  id TEXT PRIMARY KEY, nama TEXT NOT NULL, departemen_id TEXT NOT NULL REFERENCES departemen(id),
  status TEXT NOT NULL DEFAULT 'active', created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS spk (
  id TEXT PRIMARY KEY, nomor_spk TEXT NOT NULL UNIQUE, customer_id TEXT NOT NULL REFERENCES customers(id),
  tanggal_input TEXT NOT NULL DEFAULT (datetime('now')), prioritas_id TEXT REFERENCES prioritas(id),
  catatan_engineering TEXT, jenis_material TEXT, gambar_kerja TEXT, status_desain TEXT NOT NULL DEFAULT 'selesai' CHECK (status_desain IN ('belum','proses','selesai')), catatan_desain TEXT,
  status_umum TEXT NOT NULL DEFAULT 'waiting_material'
    CHECK (status_umum IN ('waiting_engineering','waiting_material','in_production','qc_inspection','delivery','in_transit','closed')),
  tanggal_deadline TEXT,
  created_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')), updated_at TEXT NOT NULL DEFAULT (datetime('now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS spk_routing (
  id TEXT PRIMARY KEY, spk_id TEXT NOT NULL REFERENCES spk(id),
  proses_id TEXT NOT NULL REFERENCES master_proses(id), urutan_ke INTEGER NOT NULL,
  karyawan_id TEXT REFERENCES master_karyawan(id), tanggal_mulai TEXT, tanggal_selesai TEXT, material_proses TEXT, material_ready INTEGER NOT NULL DEFAULT 0, UNIQUE(spk_id, urutan_ke)
);
CREATE TABLE IF NOT EXISTS spk_routing_karyawan (
  id TEXT PRIMARY KEY, routing_id TEXT NOT NULL REFERENCES spk_routing(id),
  karyawan_id TEXT NOT NULL REFERENCES master_karyawan(id), UNIQUE(routing_id, karyawan_id)
);
CREATE TABLE IF NOT EXISTS activity_log (
  id TEXT PRIMARY KEY, spk_id TEXT NOT NULL REFERENCES spk(id), proses_id TEXT NOT NULL REFERENCES master_proses(id),
  status TEXT NOT NULL CHECK (status IN ('waiting','running','pending','finished')),
  user_id TEXT REFERENCES users(id), karyawan_id TEXT REFERENCES master_karyawan(id), catatan TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS material_log (
  id TEXT PRIMARY KEY, spk_id TEXT NOT NULL REFERENCES spk(id), tanggal_datang TEXT,
  status_material TEXT NOT NULL DEFAULT 'waiting' CHECK (status_material IN ('waiting','ready')),
  catatan TEXT, user_id TEXT REFERENCES users(id), created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS subcont_log (
  id TEXT PRIMARY KEY, spk_id TEXT NOT NULL REFERENCES spk(id), proses_id TEXT REFERENCES master_proses(id),
  vendor_id TEXT NOT NULL REFERENCES vendors_subcont(id), jenis_proses TEXT, instruksi TEXT,
  tanggal_keluar TEXT, estimasi_kembali TEXT, tanggal_kembali TEXT,
  status TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','returned')),
  catatan TEXT, catatan_kembali TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS qc_log (
  id TEXT PRIMARY KEY, spk_id TEXT NOT NULL REFERENCES spk(id),
  hasil TEXT NOT NULL CHECK (hasil IN ('ok','ng')), catatan TEXT,
  proses_tujuan_rework_id TEXT REFERENCES master_proses(id), user_id TEXT NOT NULL REFERENCES users(id),
  waktu TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS delivery_log (
  id TEXT PRIMARY KEY, spk_id TEXT NOT NULL REFERENCES spk(id), nomor_surat_jalan TEXT NOT NULL UNIQUE,
  driver TEXT, kendaraan TEXT,
  metode_pengiriman TEXT CHECK (metode_pengiriman IN ('diantar','diambil')),
  nama_pengambil TEXT, status_delivery TEXT NOT NULL DEFAULT 'in_transit' CHECK (status_delivery IN ('in_transit','closed')),
  catatan TEXT, tanggal_kirim TEXT NOT NULL DEFAULT (datetime('now')), user_id TEXT NOT NULL REFERENCES users(id)
);
CREATE TABLE IF NOT EXISTS employee_sessions (
  id TEXT PRIMARY KEY, spk_id TEXT NOT NULL REFERENCES spk(id), proses_id TEXT NOT NULL REFERENCES master_proses(id),
  karyawan_id TEXT NOT NULL REFERENCES master_karyawan(id),
  started_at TEXT NOT NULL DEFAULT (datetime('now')), finished_at TEXT, duration_minutes REAL,
  is_finished INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
-- Antrean push ke Supabase. Satu baris per perubahan tabel bisnis.
CREATE TABLE IF NOT EXISTS outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT, tbl TEXT NOT NULL, row_id TEXT NOT NULL,
  op TEXT NOT NULL CHECK (op IN ('upsert','delete')), payload TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')), synced_at TEXT, attempts INTEGER NOT NULL DEFAULT 0,
  last_error TEXT
);
CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox(synced_at, created_at);
CREATE INDEX IF NOT EXISTS idx_activity_spk_proses ON activity_log(spk_id, proses_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_spk_status ON spk(status_umum);
