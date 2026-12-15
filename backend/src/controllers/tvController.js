const db = require('../config/db');

// GET /api/tv/workshop — ringkasan publik layar TV (read-only, tanpa data sensitif)
exports.getWorkshop = async (req, res) => {
  try {
    const queueRes = await db.query(`
      WITH latest AS (
        SELECT DISTINCT ON (spk_id, proses_id) *
        FROM activity_log ORDER BY spk_id, proses_id, created_at DESC
      )
      SELECT s.nomor_spk, c.nama AS nama_customer, mp.nama_proses, mp.tipe AS tipe_proses,
             l.status AS activity_status, l.created_at AS status_waktu, p.level AS prioritas_level
      FROM latest l
      JOIN spk s ON s.id = l.spk_id
      JOIN customers c ON c.id = s.customer_id
      JOIN master_proses mp ON mp.id = l.proses_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      WHERE l.status IN ('waiting', 'running', 'pending')
      ORDER BY p.level ASC NULLS LAST, l.created_at ASC
    `);
    const kpiRes = await db.query(`
      SELECT COUNT(*) FILTER (WHERE status_umum = 'in_production')::int AS in_production,
             COUNT(*) FILTER (WHERE status_umum = 'qc_inspection')::int AS qc,
             COUNT(*) FILTER (WHERE status_umum = 'in_transit')::int AS delivery,
             COUNT(*) FILTER (WHERE status_umum = 'closed')::int AS closed_today
      FROM spk WHERE deleted_at IS NULL AND (status_umum <> 'closed' OR updated_at::date = CURRENT_DATE)
    `);
    res.json({ kpi: kpiRes.rows[0], queue: queueRes.rows });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
