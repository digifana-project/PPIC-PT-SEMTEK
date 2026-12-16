const db = require('../config/db');

// GET /api/tv/workshop — SATU sumber data untuk TV Live dan TV 2.
// "Status terakhir" diambil satu baris per (spk, proses): yang paling baru,
// tie-breaker id agar deterministik di Postgres maupun SQLite.
// Field dikirim ganda (queue untuk TV2, activeWorkQueue/qcWaiting/deliveryReady untuk TV Live).
exports.getWorkshop = async (req, res) => {
  try {
    const latest = `
      SELECT a.* FROM activity_log a
      WHERE a.created_at = (
        SELECT MAX(a2.created_at) FROM activity_log a2
        WHERE a2.spk_id = a.spk_id AND a2.proses_id = a.proses_id
      ) AND a.status IN ('waiting', 'running', 'pending')
    `;
    const [queueRes, qcRes, deliveryRes, kpiRes] = await Promise.all([
      db.query(`
        WITH latest AS (${latest})
        SELECT l.id AS activity_id, l.spk_id, l.proses_id, l.catatan,
               s.nomor_spk, c.nama AS nama_customer, mp.nama_proses, mp.tipe AS tipe_proses,
               l.status AS activity_status, l.created_at AS status_waktu,
               p.level AS prioritas_level, p.label AS prioritas_label,
               COALESCE(NULLIF((SELECT string_agg(k.nama, ', ') FROM spk_routing_karyawan srk
                         JOIN master_karyawan k ON k.id = srk.karyawan_id
                         JOIN spk_routing sr ON sr.id = srk.routing_id
                         WHERE sr.spk_id = l.spk_id AND sr.proses_id = l.proses_id), ''),
                        (SELECT k2.nama FROM spk_routing sr2 JOIN master_karyawan k2 ON k2.id = sr2.karyawan_id
                         WHERE sr2.spk_id = l.spk_id AND sr2.proses_id = l.proses_id LIMIT 1), '-') AS nama_karyawan,
               (SELECT v.nama FROM subcont_log sl JOIN vendors_subcont v ON v.id = sl.vendor_id
                WHERE sl.spk_id = l.spk_id AND sl.proses_id = l.proses_id AND sl.status = 'in_progress' LIMIT 1) AS nama_vendor
        FROM latest l
        JOIN spk s ON s.id = l.spk_id
        JOIN customers c ON c.id = s.customer_id
        JOIN master_proses mp ON mp.id = l.proses_id
        LEFT JOIN prioritas p ON p.id = s.prioritas_id
        ORDER BY p.level ASC, l.created_at ASC
      `).catch(async () => {
        // Fallback SQLite: string_agg tidak ada, nama karyawan diambil di JS.
        const r = await db.query(`
          WITH latest AS (${latest})
          SELECT l.id AS activity_id, l.spk_id, l.proses_id, l.catatan,
                 s.nomor_spk, c.nama AS nama_customer, mp.nama_proses, mp.tipe AS tipe_proses,
                 l.status AS activity_status, l.created_at AS status_waktu,
                 p.level AS prioritas_level, p.label AS prioritas_label,
                 (SELECT v.nama FROM subcont_log sl JOIN vendors_subcont v ON v.id = sl.vendor_id
                  WHERE sl.spk_id = l.spk_id AND sl.proses_id = l.proses_id AND sl.status = 'in_progress' LIMIT 1) AS nama_vendor
          FROM latest l
          JOIN spk s ON s.id = l.spk_id
          JOIN customers c ON c.id = s.customer_id
          JOIN master_proses mp ON mp.id = l.proses_id
          LEFT JOIN prioritas p ON p.id = s.prioritas_id
          ORDER BY p.level ASC, l.created_at ASC
        `);
        for (const row of r.rows) {
          const k = await db.query(
            `SELECT k.nama FROM spk_routing_karyawan srk
             JOIN master_karyawan k ON k.id = srk.karyawan_id
             JOIN spk_routing sr ON sr.id = srk.routing_id
             WHERE sr.spk_id = $1 AND sr.proses_id = $2`,
            [row.spk_id, row.proses_id]
          );
          row.nama_karyawan = k.rows.length ? k.rows.map((x) => x.nama).join(', ') : '-';
        }
        return r;
      }),
      db.query(`
        SELECT s.id, s.nomor_spk, c.nama AS nama_customer
        FROM spk s JOIN customers c ON c.id = s.customer_id
        WHERE s.status_umum = 'qc_inspection' AND s.deleted_at IS NULL
        ORDER BY s.updated_at ASC
      `),
      db.query(`
        SELECT s.id, s.nomor_spk, c.nama AS nama_customer
        FROM spk s JOIN customers c ON c.id = s.customer_id
        WHERE s.status_umum = 'delivery' AND s.deleted_at IS NULL
          AND NOT EXISTS (SELECT 1 FROM delivery_log d WHERE d.spk_id = s.id AND d.status_delivery = 'in_transit')
        ORDER BY s.updated_at ASC
      `),
      db.query(`
        SELECT SUM(CASE WHEN status_umum = 'in_production' THEN 1 ELSE 0 END) AS in_production,
               SUM(CASE WHEN status_umum = 'qc_inspection' THEN 1 ELSE 0 END) AS qc,
               SUM(CASE WHEN status_umum = 'in_transit' THEN 1 ELSE 0 END) AS delivery,
               COUNT(*) AS open_spk
        FROM spk WHERE deleted_at IS NULL
      `),
    ]);

    // Dedupe per (spk, proses): simpan baris paling baru saja.
    const byKey = new Map();
    for (const row of queueRes.rows) {
      const key = `${row.spk_id}|${row.proses_id}`;
      const prev = byKey.get(key);
      if (!prev || new Date(row.status_waktu) > new Date(prev.status_waktu)) byKey.set(key, row);
    }
    const queue = [...byKey.values()].sort((a, b) =>
      (a.prioritas_level ?? 99) - (b.prioritas_level ?? 99) || new Date(a.status_waktu) - new Date(b.status_waktu)
    );
    const kpi = kpiRes.rows[0] || {};

    res.json({
      kpi: {
        in_production: Number(kpi.in_production || 0),
        qc: Number(kpi.qc || 0),
        delivery: Number(kpi.delivery || 0),
        closed_today: 0,
        open_spk: Number(kpi.open_spk || 0),
      },
      queue,
      activeWorkQueue: queue,
      urgentTasks: queue.filter((t) => t.prioritas_level === 1),
      qcWaiting: qcRes.rows,
      deliveryReady: deliveryRes.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
