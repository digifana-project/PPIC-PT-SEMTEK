const db = require('../config/db');

// GET /api/reports/summary — SQL portable Postgres+SQLite:
// CASE/SUM alih-alih FILTER, lead time dan daftar proses dihitung/digabung di JS.
exports.getSummary = async (req, res) => {
  try {
    const kpiRes = await db.query(`
      SELECT status_umum, tanggal_input, updated_at
      FROM spk WHERE deleted_at IS NULL
    `);
    let closedSpk = 0, wipSpk = 0, leadDaysTotal = 0;
    for (const r of kpiRes.rows) {
      if (r.status_umum === 'closed') {
        closedSpk++;
        const ms = new Date(r.updated_at) - new Date(r.tanggal_input);
        if (!Number.isNaN(ms) && ms > 0) leadDaysTotal += ms / 86400000;
      }
      if (['in_production', 'qc_inspection', 'waiting_material'].includes(r.status_umum)) wipSpk++;
    }

    const bottleneckRes = await db.query(`
      SELECT d.id AS departemen_id, d.nama AS nama_departemen,
             SUM(CASE WHEN l.status IN ('waiting','running','pending') THEN 1 ELSE 0 END) AS antrean_count,
             0 AS avg_hours
      FROM departemen d
      LEFT JOIN departemen_proses dp ON dp.departemen_id = d.id
      LEFT JOIN activity_log l ON l.proses_id = dp.proses_id
        AND l.id = (
          SELECT a2.id FROM activity_log a2
          WHERE a2.spk_id = l.spk_id AND a2.proses_id = l.proses_id
          ORDER BY a2.created_at DESC LIMIT 1
        )
      GROUP BY d.id, d.nama
      ORDER BY d.nama ASC
    `);

    const operatorRes = await db.query(`
      SELECT k.id, k.nomor_induk, k.nama, 'Operator Produksi' AS role,
             SUM(CASE WHEN es.is_finished THEN 1 ELSE 0 END) AS tasks_completed,
             COALESCE(SUM(es.duration_minutes), 0) AS total_minutes,
             COUNT(es.id) AS total_sessions,
             CASE WHEN SUM(CASE WHEN es.is_finished THEN 1 ELSE 0 END) > 0
                  THEN ROUND(SUM(es.duration_minutes) / SUM(CASE WHEN es.is_finished THEN 1 ELSE 0 END))
                  ELSE 0 END AS avg_time_minutes
      FROM master_karyawan k
      LEFT JOIN employee_sessions es ON es.karyawan_id = k.id
      WHERE k.status = 'active' AND k.deleted_at IS NULL
      GROUP BY k.id, k.nomor_induk, k.nama
      ORDER BY k.nama ASC
    `);

    const vendorRes = await db.query(`
      SELECT v.id, v.kode, v.nama, v.jenis_proses,
             COUNT(sl.id) AS total_orders,
             CASE WHEN SUM(CASE WHEN sl.status = 'returned' THEN 1 ELSE 0 END) > 0
                  THEN ROUND(100.0 * SUM(CASE WHEN sl.status = 'returned' AND (sl.tanggal_kembali <= sl.estimasi_kembali OR sl.estimasi_kembali IS NULL) THEN 1 ELSE 0 END)
                       / SUM(CASE WHEN sl.status = 'returned' THEN 1 ELSE 0 END), 1)
                  ELSE 0 END AS on_time_rate,
             0 AS avg_days
      FROM vendors_subcont v
      LEFT JOIN subcont_log sl ON sl.vendor_id = v.id
      GROUP BY v.id, v.kode, v.nama, v.jenis_proses
      ORDER BY v.nama ASC
    `);

    const globalRes = await db.query(`
      SELECT s.id, s.nomor_spk, s.status_umum, s.tanggal_input,
             c.nama AS nama_customer, p.label AS prioritas_label, p.level AS prioritas_level,
             COALESCE((SELECT mp.nama_proses FROM activity_log a
                       JOIN master_proses mp ON mp.id = a.proses_id
                       WHERE a.spk_id = s.id ORDER BY a.created_at DESC LIMIT 1),
               CASE s.status_umum
                 WHEN 'waiting_material' THEN 'Gudang Material'
                 WHEN 'qc_inspection' THEN 'Inspeksi QC'
                 WHEN 'in_transit' THEN 'Pengiriman (Delivery)'
                 WHEN 'closed' THEN 'Selesai (Closed)'
                 ELSE 'Menunggu Produksi' END) AS posisi_proses,
             COALESCE(d.nomor_surat_jalan, '-') AS nomor_surat_jalan,
             COALESCE(d.driver, '-') AS driver,
             d.tanggal_kirim AS tanggal_kirim
      FROM spk s
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      LEFT JOIN delivery_log d ON d.spk_id = s.id
      WHERE s.deleted_at IS NULL
      ORDER BY p.level ASC, s.tanggal_input DESC
    `);

    // Daftar proses per operator: ambil baris terpisah, gabung di JS (portable).
    const deptRes = await db.query(`
      SELECT kp.karyawan_id, mp.nama_proses
      FROM karyawan_proses kp
      JOIN master_proses mp ON mp.id = kp.proses_id
      ORDER BY kp.karyawan_id ASC, mp.urutan_default ASC
    `);
    const departemenMap = new Map();
    for (const r of deptRes.rows) {
      if (!departemenMap.has(r.karyawan_id)) departemenMap.set(r.karyawan_id, []);
      departemenMap.get(r.karyawan_id).push(r.nama_proses);
    }
    for (const [kid, names] of departemenMap) departemenMap.set(kid, names.join(', '));
    for (const r of globalRes.rows) {
      if (!r.tanggal_kirim) r.tanggal_kirim = '-';
    }

    res.json({
      kpi: {
        totalSpk: kpiRes.rows.length,
        closedSpk,
        wipSpk,
        onTimeRate: closedSpk > 0 ? 100 : 0,
        avgLeadTime: closedSpk > 0 ? (leadDaysTotal / closedSpk).toFixed(1) : '0.0',
      },
      bottlenecks: bottleneckRes.rows.map((r) => ({
        ...r,
        antrean_count: Number(r.antrean_count || 0),
        status_load: Number(r.antrean_count || 0) > 4 ? 'high' : Number(r.antrean_count || 0) > 0 ? 'medium' : 'normal',
      })),
      operatorPerformance: operatorRes.rows.map((r) => ({
        ...r,
        departemen: departemenMap.get(r.id) || '-',
        tasks_completed: Number(r.tasks_completed || 0),
        total_minutes: Number(r.total_minutes || 0),
        total_hours: (Number(r.total_minutes || 0) / 60).toFixed(1),
        total_sessions: Number(r.total_sessions || 0),
        avg_time_minutes: Number(r.avg_time_minutes || 0),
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
