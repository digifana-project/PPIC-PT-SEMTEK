// Kunci unik alami per tabel untuk upsert sync, sesuai constraint di
// supabase/migrations/0001_init.sql. Tabel tanpa UNIQUE selain PK memakai 'id'.
const UNIQUE_KEYS = {
  master_proses: 'id',
  departemen: 'id',
  departemen_proses: 'id',
  users: 'username',
  master_karyawan: 'nomor_induk',
  karyawan_proses: 'id',
  customers: 'kode',
  vendors_subcont: 'kode',
  prioritas: 'level',
  mesin: 'id',
  spk: 'nomor_spk',
  spk_routing: 'id',
  spk_routing_karyawan: 'id',
  activity_log: 'id',
  material_log: 'id',
  subcont_log: 'id',
  qc_log: 'id',
  delivery_log: 'nomor_surat_jalan',
  employee_sessions: 'id',
};

module.exports = { UNIQUE_KEYS };
