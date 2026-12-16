// Perekam outbox Fase 5 (mode SQLite saja): setiap INSERT/UPDATE/DELETE pada
// tabel bisnis dicatat sebagai satu baris outbox agar sync worker bisa push
// ke Supabase. Dipanggil adapter SQLite lewat hook onMutate; mode Postgres no-op.
const BUSINESS_TABLES = new Set([
  'master_proses', 'departemen', 'departemen_proses', 'users', 'master_karyawan',
  'karyawan_proses', 'customers', 'vendors_subcont', 'prioritas', 'mesin',
  'spk', 'spk_routing', 'spk_routing_karyawan', 'activity_log', 'material_log',
  'subcont_log', 'qc_log', 'delivery_log', 'employee_sessions',
]);

function parseMutation(sql) {
  const m = sql.match(/^\s*(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+([a-z_]+)/i);
  if (!m) return null;
  const tbl = m[2].toLowerCase();
  if (!BUSINESS_TABLES.has(tbl)) return null;
  return { tbl, op: m[1].startsWith('DELETE') ? 'delete' : 'upsert' };
}

/** Cari id baris: utamakan UUID dari RETURNING, lalu parameter UUID mana pun. */
function rowIdOf(resultRows, params) {
  const isUuid = (v) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
  if (resultRows && resultRows.length && resultRows[0] && isUuid(resultRows[0].id)) return resultRows[0].id;
  const fromParams = (params || []).find(isUuid);
  return fromParams || null;
}

module.exports = { BUSINESS_TABLES, parseMutation, rowIdOf };
