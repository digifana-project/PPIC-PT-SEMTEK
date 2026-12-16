// Helper alur SPK dipakai workQueue, subcont, qc, delivery.
// activity_log insert-only: transisi = INSERT baris baru, tidak UPDATE.
const { newId } = require('./ids');

/** INSERT baris activity_log baru. */
async function logActivity(client, { spkId, prosesId, status, userId = null, karyawanId = null, catatan = null }) {
  const id = newId();
  const { rows } = await client.query(
    `INSERT INTO activity_log (id, spk_id, proses_id, status, user_id, karyawan_id, catatan)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [id, spkId, prosesId, status, userId, karyawanId, catatan]
  );
  return rows[0] || { id, spk_id: spkId, proses_id: prosesId, status };
}

/** Status activity_log terakhir untuk satu (spk, proses), atau null. */
async function latestActivity(client, spkId, prosesId) {
  const { rows } = await client.query(
    `SELECT * FROM activity_log WHERE spk_id = $1 AND proses_id = $2 ORDER BY created_at DESC LIMIT 1`,
    [spkId, prosesId]
  );
  return rows[0] || null;
}

/** Baris routing berdasarkan urutan_ke. */
async function routingByUrutan(client, spkId, urutan) {
  const { rows } = await client.query(
    'SELECT * FROM spk_routing WHERE spk_id = $1 AND urutan_ke = $2',
    [spkId, urutan]
  );
  return rows[0] || null;
}

/** Urutan routing proses saat ini. */
async function currentUrutan(client, spkId, prosesId) {
  const { rows } = await client.query(
    'SELECT urutan_ke FROM spk_routing WHERE spk_id = $1 AND proses_id = $2',
    [spkId, prosesId]
  );
  return rows.length ? rows[0].urutan_ke : null;
}

/**
 * Majukan SPK setelah proses selesai:
 * - ada proses berikut -> INSERT activity 'waiting', SPK 'in_production'
 * - proses berikut bertipe subcont -> tetap 'waiting' (modul subcont yang kirim)
 * - tidak ada berikut -> SPK 'qc_inspection' (Fase QC, sesuai UI)
 */
async function advanceAfterFinish(client, spkId, prosesId) {
  const urutan = await currentUrutan(client, spkId, prosesId);
  if (urutan === null) {
    await client.query("UPDATE spk SET status_umum = 'qc_inspection', updated_at = NOW() WHERE id = $1", [spkId]);
    return { next: null };
  }
  const next = await routingByUrutan(client, spkId, urutan + 1);
  if (!next) {
    await client.query("UPDATE spk SET status_umum = 'qc_inspection', updated_at = NOW() WHERE id = $1", [spkId]);
    return { next: null };
  }
  await logActivity(client, { spkId, prosesId: next.proses_id, status: 'waiting' });
  await client.query("UPDATE spk SET status_umum = 'in_production', updated_at = NOW() WHERE id = $1", [spkId]);
  return { next };
}

module.exports = { logActivity, latestActivity, routingByUrutan, currentUrutan, advanceAfterFinish };
