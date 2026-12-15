const db = require('../config/db');

exports.createSpk = async (req, res) => {
  const { nomor_spk, customer_id, prioritas_id, catatan_engineering, routing } = req.body;
  if (!nomor_spk || !customer_id || !Array.isArray(routing) || routing.length === 0) {
    return res.status(400).json({ success: false, message: 'Nomor SPK, Customer, dan Routing (minimal 1 proses) wajib diisi.' });
  }
  try {
    const spkId = await db.withTransaction(async (client) => {
      const spkRes = await client.query(
        `INSERT INTO spk (nomor_spk, customer_id, prioritas_id, catatan_engineering, created_by, status_umum)
         VALUES ($1, $2, $3, $4, $5, 'waiting_material') RETURNING id`,
        [nomor_spk, customer_id, prioritas_id || null, catatan_engineering || null, req.user.id]
      );
      const id = spkRes.rows[0].id;
      for (let i = 0; i < routing.length; i++) {
        const item = routing[i];
        const prosesId = typeof item === 'object' ? item.proses_id : item;
        const kIds = typeof item === 'object' && Array.isArray(item.karyawan_ids)
          ? item.karyawan_ids
          : (item && item.karyawan_id ? [item.karyawan_id] : []);
        const rRes = await client.query(
          'INSERT INTO spk_routing (spk_id, proses_id, urutan_ke, karyawan_id) VALUES ($1, $2, $3, $4) RETURNING id',
          [id, prosesId, i + 1, kIds[0] || null]
        );
        for (const karyawanId of kIds) {
          await client.query('INSERT INTO spk_routing_karyawan (routing_id, karyawan_id) VALUES ($1, $2)', [rRes.rows[0].id, karyawanId]);
        }
      }
      await client.query("INSERT INTO material_log (spk_id, status_material) VALUES ($1, 'waiting')", [id]);
      return id;
    });
    res.status(201).json({ success: true, message: 'SPK berhasil diregistrasi', data: { spk_id: spkId } });
  } catch (error) {
    console.error(error);
    if (error.code === '23505') return res.status(400).json({ success: false, message: 'Nomor SPK sudah pernah didaftarkan.' });
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.getAllSpk = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT s.*, c.nama AS nama_customer, p.label AS prioritas_label, p.level AS prioritas_level, u.nama AS nama_engineer
      FROM spk s
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      JOIN users u ON s.created_by = u.id
      WHERE s.deleted_at IS NULL
      ORDER BY p.level ASC NULLS LAST, s.tanggal_input ASC
    `);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

exports.getSpkDetail = async (req, res) => {
  try {
    const spkRes = await db.query(`
      SELECT s.*, c.nama AS nama_customer, p.label AS prioritas_label, u.nama AS nama_engineer
      FROM spk s
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      JOIN users u ON s.created_by = u.id
      WHERE s.id = $1 AND s.deleted_at IS NULL
    `, [req.params.id]);
    if (!spkRes.rows.length) return res.status(404).json({ success: false, message: 'SPK tidak ditemukan' });
    const routingRes = await db.query(`
      SELECT sr.*, mp.nama_proses, mp.tipe,
             COALESCE((SELECT array_agg(srk.karyawan_id) FROM spk_routing_karyawan srk WHERE srk.routing_id = sr.id), '{}') AS karyawan_ids
      FROM spk_routing sr JOIN master_proses mp ON mp.id = sr.proses_id
      WHERE sr.spk_id = $1 ORDER BY sr.urutan_ke ASC
    `, [req.params.id]);
    res.json({ ...spkRes.rows[0], routing: routingRes.rows });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// GET /api/spk/tracking — kontrak SpkTracking.jsx
exports.getTracking = async (req, res) => {
  try {
    const { rows: spks } = await db.query(`
      SELECT s.id, s.nomor_spk, s.customer_id, s.prioritas_id, s.status_umum, s.tanggal_input,
             c.nama AS nama_customer, p.label AS prioritas_label, p.level AS prioritas_level
      FROM spk s
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      WHERE s.deleted_at IS NULL
      ORDER BY p.level ASC NULLS LAST, s.tanggal_input DESC
    `);
    const result = [];
    for (const s of spks) {
      const routingRes = await db.query(`
        SELECT sr.urutan_ke, sr.proses_id, mp.nama_proses, mp.tipe,
               (SELECT status FROM activity_log a WHERE a.spk_id = s.id AND a.proses_id = sr.proses_id ORDER BY created_at DESC LIMIT 1) AS status,
               (SELECT catatan FROM activity_log a WHERE a.spk_id = s.id AND a.proses_id = sr.proses_id ORDER BY created_at DESC LIMIT 1) AS catatan,
               (SELECT created_at FROM activity_log a WHERE a.spk_id = s.id AND a.proses_id = sr.proses_id ORDER BY created_at DESC LIMIT 1) AS waktu
        FROM spk_routing sr JOIN master_proses mp ON mp.id = sr.proses_id
        WHERE sr.spk_id = $1 ORDER BY sr.urutan_ke ASC
      `, [s.id]);
      const mat = await db.query('SELECT status_material FROM material_log WHERE spk_id = $1 ORDER BY created_at DESC LIMIT 1', [s.id]);
      const qc = await db.query('SELECT hasil FROM qc_log WHERE spk_id = $1 ORDER BY waktu DESC LIMIT 1', [s.id]);
      const sj = await db.query('SELECT nomor_surat_jalan, driver FROM delivery_log WHERE spk_id = $1 ORDER BY tanggal_kirim DESC LIMIT 1', [s.id]);
      result.push({
        ...s,
        material_status: mat.rows.length ? mat.rows[0].status_material : 'waiting',
        routing: routingRes.rows.map((r) => ({ ...r, status: r.status || 'not_started' })),
        qc_result: qc.rows.length ? qc.rows[0].hasil : (s.status_umum === 'qc_inspection' ? 'waiting' : 'pending'),
        surat_jalan: sj.rows.length ? sj.rows[0].nomor_surat_jalan : null,
        driver: sj.rows.length ? sj.rows[0].driver : null,
      });
    }
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// GET /api/spk/completed — kontrak SpkCompleted.jsx
exports.getCompletedSpk = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT s.id, s.nomor_spk, s.customer_id,
             c.nama AS nama_customer, p.label AS prioritas_label, p.level AS prioritas_level,
             s.tanggal_input, s.updated_at AS tanggal_selesai,
             EXTRACT(DAY FROM (s.updated_at - s.tanggal_input))::int AS lead_time_days,
             dl.nomor_surat_jalan, dl.driver, dl.kendaraan, dl.catatan,
             dl.metode_pengiriman, dl.tanggal_kirim,
             (SELECT array_agg(mp.nama_proses ORDER BY sr.urutan_ke) FROM spk_routing sr
                JOIN master_proses mp ON mp.id = sr.proses_id WHERE sr.spk_id = s.id) AS proses_names,
             (SELECT COUNT(*)::int FROM spk_routing WHERE spk_id = s.id) AS total_proses
      FROM spk s
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      LEFT JOIN delivery_log dl ON dl.spk_id = s.id
      WHERE s.status_umum = 'closed' AND s.deleted_at IS NULL
      ORDER BY s.updated_at DESC
    `);
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
