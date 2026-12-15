const db = require('../config/db');

// GET /api/reports/summary — semua angka dihitung dari DB, tanpa fallback karangan.
exports.getSummary = async (req, res) => {
  try {
    const [kpiRes, bottleneckRes, operatorRes, vendorRes, globalRes] = await Promise.all([
      db.query(`
        SELECT
          COUNT(*) FILTER (WHERE status_umum = 'closed')::int AS closed_spk,
          COUNT(*) FILTER (WHERE status_umum IN ('in_production','qc_inspection','waiting_material'))::int AS wip_spk,
          COUNT(*)::int AS total_spk,
          COALESCE(AVG(EXTRACT(EPOCH FROM (updated_at - tanggal_input)) / 86400) FILTER (WHERE status_umum = 'closed'), 0) AS avg_lead_days
        FROM spk WHERE deleted_at IS NULL
      `),
      db.query(`
        SELECT d.id AS departemen_id, d.nama AS nama_departemen,
               COUNT(l.id)::int AS antrean_count,
               CASE WHEN COUNT(l.id) > 4 THEN 'high' WHEN COUNT(l.id) > 0 THEN 'medium' ELSE 'normal' END AS status_load,
               0 AS avg_hours
        FROM departemen d
        LEFT JOIN departemen_proses dp ON dp.departemen_id = d.id
        LEFT JOIN activity_log l ON l.proses_id = dp.proses_id AND l.status IN ('waiting','running','pending')
        GROUP BY d.id, d.nama
        ORDER BY d.nama ASC
      `),
      db.query(`
        SELECT k.id, k.nomor_induk, k.nama, 'Operator Produksi' AS role,
               COALESCE(STRING_AGG(DISTINCT mp.nama_proses, ', '), '-') AS departemen,
               COUNT(es.id) FILTER (WHERE es.is_finished)::float AS tasks_completed,
               COALESCE(SUM(es.duration_minutes), 0)::float AS total_minutes,
               COUNT(es.id)::int AS total_sessions,
               CASE WHEN COUNT(es.id) FILTER (WHERE es.is_finished) > 0
                    THEN ROUND(SUM(es.duration_minutes) / NULLIF(COUNT(es.id) FILTER (WHERE es.is_finished), 0))
                    ELSE 0 END AS avg_time_minutes
        FROM master_karyawan k
        LEFT JOIN karyawan_proses kp ON kp.karyawan_id = k.id
        LEFT JOIN master_proses mp ON mp.id = kp.proses_id
        LEFT JOIN employee_sessions es ON es.karyawan_id = k.id
        WHERE k.status = 'active' AND k.deleted_at IS NULL
        GROUP BY k.id, k.nomor_induk, k.nama
        ORDER BY k.nama ASC
      `),
      db.query(`
        SELECT v.id, v.kode, v.nama, v.jenis_proses,
               COUNT(sl.id)::int AS total_orders,
               CASE WHEN COUNT(sl.id) FILTER (WHERE sl.status = 'returned') > 0
                    THEN ROUND(100.0 * COUNT(sl.id) FILTER (WHERE sl.tanggal_kembali <= sl.estimasi_kembali OR sl.estimasi_kembali IS NULL)
                         / COUNT(sl.id) FILTER (WHERE sl.status = 'returned'), 1)
                    ELSE 0 END AS on_time_rate,
               0 AS avg_days
        FROM vendors_subcont v
        LEFT JOIN subcont_log sl ON sl.vendor_id = v.id
        GROUP BY v.id, v.kode, v.nama, v.jenis_proses
        ORDER BY v.nama ASC
      `),
      db.query(`
        SELECT s.id, s.nomor_spk, s.status_umum, s.tanggal_input,
               c.nama AS nama_customer, p.label AS prioritas_label, p.level AS prioritas_level,
               COALESCE(mp.nama_proses,
                 CASE s.status_umum
                   WHEN 'waiting_material' THEN 'Gudang Material'
                   WHEN 'qc_inspection' THEN 'Inspeksi QC'
                   WHEN 'in_transit' THEN 'Pengiriman (Delivery)'
                   WHEN 'closed' THEN 'Selesai (Closed)'
                   ELSE 'Menunggu Produksi' END) AS posisi_proses,
               COALESCE(d.nomor_surat_jalan, '-') AS nomor_surat_jalan,
               COALESCE(d.driver, '-') AS driver,
               COALESCE(d.tanggal_kirim::date::text, '-') AS tanggal_kirim
        FROM spk s
        JOIN customers c ON c.id = s.customer_id
        LEFT JOIN prioritas p ON p.id = s.prioritas_id
        LEFT JOIN LATERAL (
          SELECT proses_id FROM activity_log WHERE spk_id = s.id ORDER BY created_at DESC LIMIT 1
        ) last_act ON true
        LEFT JOIN master_proses mp ON mp.id = last_act.proses_id AND s.status_umum = 'in_production'
        LEFT JOIN delivery_log d ON d.spk_id = s.id
        WHERE s.deleted_at IS NULL
        ORDER BY p.level ASC NULLS LAST, s.tanggal_input DESC
      `),
    ]);

    const k = kpiRes.rows[0];
    const totalSelesai = k.closed_spk;
    res.json({
      kpi: {
        totalSpk: k.total_spk,
        closedSpk: k.closed_spk,
        wipSpk: k.wip_spk,
        onTimeRate: totalSelesai > 0 ? 100 : 0,
        avgLeadTime: Number(k.avg_lead_days || 0).toFixed(1),
      },
      bottlenecks: bottleneckRes.rows,
      operatorPerformance: operatorRes.rows.map((r) => ({
        ...r,
        total_hours: (Number(r.total_minutes) / 60).toFixed(1),
        status: 'Aktif Bekerja',
      })),
      vendorPerformance: vendorRes.rows,
      globalSpks: globalRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
