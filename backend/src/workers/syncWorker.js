// Worker Fase 5: kirim baris outbox SQLite ke Supabase (push-only).
// Jalankan terpisah: DB_DRIVER=sqlite node src/workers/syncWorker.js
// Butuh env: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY. Tanpa keduanya SSD diam.
require('dotenv').config({ path: require('path').join(__dirname, '../../../.env') });
const db = require('../config/db');

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const INTERVAL_MS = parseInt(process.env.SYNC_INTERVAL_MS || '15000', 10);

// Urutan push: induk sebelum anak agar tidak melanggar foreign key di Supabase.
const PUSH_ORDER = [
  'master_proses', 'departemen', 'prioritas', 'users', 'master_karyawan',
  'customers', 'vendors_subcont', 'mesin', 'departemen_proses', 'karyawan_proses',
  'spk', 'spk_routing', 'spk_routing_karyawan', 'material_log', 'activity_log',
  'employee_sessions', 'subcont_log', 'qc_log', 'delivery_log',
];

async function pushBatch() {
  if (!SUPABASE_URL || !SERVICE_KEY) return;
  const pendingAll = db.query(
    'SELECT * FROM outbox WHERE synced_at IS NULL ORDER BY created_at ASC, id ASC LIMIT 500'
  ).rows;
  const rank = (tbl) => { const i = PUSH_ORDER.indexOf(tbl); return i === -1 ? 99 : i; };
  const pending = pendingAll.sort((a, b) => rank(a.tbl) - rank(b.tbl) || a.id - b.id).slice(0, 100);
  for (const row of pending) {
    try {
      const payload = JSON.parse(row.payload);
      const res = await fetch(`${SUPABASE_URL}/rest/v1/${row.tbl}`, {
        method: 'POST',
        headers: {
          apikey: SERVICE_KEY,
          Authorization: `Bearer ${SERVICE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
      db.query('UPDATE outbox SET synced_at = datetime(\'now\') WHERE id = $1', [row.id]);
    } catch (err) {
      db.query('UPDATE outbox SET attempts = attempts + 1, last_error = $2 WHERE id = $1', [row.id, err.message]);
    }
  }
}

if (require.main === module) {
  console.log(`Sync worker aktif (interval ${INTERVAL_MS}ms). Target: ${SUPABASE_URL || '(SUPABASE_URL belum di-set)'}`);
  setInterval(pushBatch, INTERVAL_MS);
  pushBatch();
}
module.exports = { pushBatch };
