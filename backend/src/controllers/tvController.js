const db = require('../config/db');

// GET /api/tv/workshop — ringkasan publik layar TV (read-only, tanpa data sensitif)
// SQL portable Postgres+SQLite: status terakhir via MAX(created_at), KPI via SUM(CASE).
exports.getWorkshop = async (req, res) => {
  try {
    const queueRes = await db.query(`
      SELECT s.nomor_spk, c.nama AS nama_customer, mp.nama_proses, mp.tipe AS tipe_proses,
             l.status AS activity_status, l.created_at AS status_waktu, p.level AS prioritas_level
      FROM activity_log l
      JOIN spk s ON s.id = l.spk_id
      JOIN customers c ON c.id = s.customer_id
      JOIN master_proses mp ON mp.id = l.proses_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      WHERE l.created_at = (
        SELECT MAX(a.created_at) FROM activity_log a
        WHERE a.spk_id = l.spk_id AND a.proses_id = l.proses_id
      )
      AND l.status IN ('waiting', 'running', 'pending')
      ORDER BY p.level ASC, l.created_at ASC
    `);
    const kpiRes = await db.query(`
      SELECT SUM(CASE WHEN status_umum = 'in_production' THEN 1 ELSE 0 END) AS in_production,
             SUM(CASE WHEN status_umum = 'qc_inspection' THEN 1 ELSE 0 END) AS qc,
             SUM(CASE WHEN status_umum = 'in_transit' THEN 1 ELSE 0 END) AS delivery,
             COUNT(*) AS open_spk
      FROM spk WHERE deleted_at IS NULL
    `);
    const kpi = kpiRes.rows[0] || {};
    res.json({
      kpi: {
        in_production: Number(kpi.in_production || 0),
        qc: Number(kpi.qc || 0),
        delivery: Number(kpi.delivery || 0),
        closed_today: 0,
        open_spk: Number(kpi.open_spk || 0),
      },
      queue: queueRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
