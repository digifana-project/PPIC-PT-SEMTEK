const db = require('../config/db');
const { newId } = require('../utils/ids');

exports.createSpk = async (req, res) => {
  // Revisi 2026-12-18: Admin Produksi input SPK + tenggat + alur kerja awal (routing tanpa karyawan)
  // + schedule opsional per proses. Status tetap waiting_engineering; Engineering kerjakan desain lalu material.
  const { nomor_spk, customer_id, prioritas_id, catatan_engineering, tanggal_deadline, routing } = req.body;
  if (!nomor_spk || !customer_id) {
    return res.status(400).json({ success: false, message: 'Nomor SPK dan Customer wajib diisi.' });
  }
  try {
    const spkId = await db.withTransaction(async (client) => {
      const spkRes = await client.query(
        `INSERT INTO spk (id, nomor_spk, customer_id, prioritas_id, catatan_engineering, tanggal_deadline, created_by, status_umum)
         VALUES ($1, $2, $3, $4, $5, $6, $7, 'waiting_engineering') RETURNING id`,
        [newId(), nomor_spk, customer_id, prioritas_id || null, catatan_engineering || null, tanggal_deadline || null, req.user.id]
      );
      const spkId = spkRes.rows[0].id;
      if (Array.isArray(routing)) {
        for (let i = 0; i < routing.length; i++) {
          const item = routing[i];
          const prosesId = typeof item === 'object' ? item.proses_id : item;
          const mulai = typeof item === 'object' ? (item.tanggal_mulai || null) : null;
          const selesai = typeof item === 'object' ? (item.tanggal_selesai || null) : null;
          await client.query(
            'INSERT INTO spk_routing (id, spk_id, proses_id, urutan_ke, karyawan_id, tanggal_mulai, tanggal_selesai) VALUES ($1, $2, $3, $4, NULL, $5, $6)',
            [newId(), spkId, prosesId, i + 1, mulai, selesai]
          );
        }
      }
      return spkId;
    });
    res.status(201).json({ success: true, message: 'SPK berhasil diregistrasi, menunggu Engineering', data: { spk_id: spkId } });
  } catch (error) {
    console.error(error);
    if (error.code === '23505') return res.status(400).json({ success: false, message: 'Nomor SPK sudah pernah didaftarkan.' });
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// PUT /api/spk/:id/routing — Engineering isi alur kerja + desain (gambar_kerja) + jenis_material.
// Transisi: waiting_engineering -> waiting_material, buat material_log waiting.
exports.setRouting = async (req, res) => {
  const { routing, jenis_material, gambar_kerja } = req.body;
  if (!Array.isArray(routing) || routing.length === 0) {
    return res.status(400).json({ success: false, message: 'Routing wajib diisi (minimal 1 proses).' });
  }
  try {
    await db.withTransaction(async (client) => {
      const spkRes = await client.query('SELECT status_umum FROM spk WHERE id = $1 AND deleted_at IS NULL', [req.params.id]);
      if (!spkRes.rows.length) throw new Error('SPK tidak ditemukan');
      const curStatus = spkRes.rows[0].status_umum;
      // Engineering boleh simpan routing saat menunggu Engineering maupun Material.
      // Sebelumnya hanya waiting_engineering, jadi desain selesai duluan mengunci routing.
      if (!['waiting_engineering', 'waiting_material'].includes(curStatus)) throw new Error('SPK sudah tidak menunggu Engineering/Material (routing sudah terkunci atau status lain).');

      // Admin Produksi sudah isi alur awal saat create. Ganti total sebelum INSERT baru,
      // hindari UNIQUE (spk_id, urutan_ke) dan routing dobel.
      await client.query('DELETE FROM spk_routing_karyawan WHERE routing_id IN (SELECT id FROM spk_routing WHERE spk_id = $1)', [req.params.id]);
      await client.query('DELETE FROM spk_routing WHERE spk_id = $1', [req.params.id]);

      for (let i = 0; i < routing.length; i++) {
        const item = routing[i];
        const prosesId = typeof item === 'object' ? item.proses_id : item;
        const kIds = typeof item === 'object' && Array.isArray(item.karyawan_ids)
          ? item.karyawan_ids
          : (item && item.karyawan_id ? [item.karyawan_id] : []);
        const mulai = typeof item === 'object' ? (item.tanggal_mulai || null) : null;
        const selesai = typeof item === 'object' ? (item.tanggal_selesai || null) : null;
        const rRes = await client.query(
          'INSERT INTO spk_routing (id, spk_id, proses_id, urutan_ke, karyawan_id, tanggal_mulai, tanggal_selesai) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id',
          [newId(), req.params.id, prosesId, i + 1, kIds[0] || null, mulai, selesai]
        );
        for (const karyawanId of kIds) {
          await client.query('INSERT INTO spk_routing_karyawan (id, routing_id, karyawan_id) VALUES ($1, $2, $3)', [newId(), rRes.rows[0].id, karyawanId]);
        }
      }
      // Transisi status hanya dari waiting_engineering. Sudah waiting_material tetap.
      if (curStatus === 'waiting_engineering') {
        await client.query(
          "UPDATE spk SET status_umum = 'waiting_material', jenis_material = $1, gambar_kerja = $2, updated_at = NOW() WHERE id = $3",
          [jenis_material || null, gambar_kerja || null, req.params.id]
        );
      } else {
        await client.query(
          'UPDATE spk SET jenis_material = COALESCE($1, jenis_material), gambar_kerja = COALESCE($2, gambar_kerja), updated_at = NOW() WHERE id = $3',
          [jenis_material || null, gambar_kerja || null, req.params.id]
        );
      }
      const existingLog = await client.query('SELECT id FROM material_log WHERE spk_id = $1 ORDER BY created_at DESC LIMIT 1', [req.params.id]);
      if (!existingLog.rows.length) {
        await client.query("INSERT INTO material_log (id, spk_id, status_material) VALUES ($1, $2, 'waiting')", [newId(), req.params.id]);
      }
    });
    res.json({ success: true, message: 'Routing tersimpan, SPK masuk antrean material Engineering' });
  } catch (error) {
    console.error(error);
    res.status(400).json({ success: false, message: error.message || 'Server Error' });
  }
};

// PUT /api/spk/:id/desain — Engineering: belum -> proses (keterangan opsional) -> selesai.
exports.setDesain = async (req, res) => {
  const { status_desain, catatan_desain } = req.body;
  if (!['proses', 'selesai'].includes(status_desain)) {
    return res.status(400).json({ success: false, message: 'status_desain harus proses atau selesai.' });
  }
  try {
    await db.withTransaction(async (client) => {
      const cur = await client.query('SELECT status_desain, status_umum FROM spk WHERE id = $1 AND deleted_at IS NULL', [req.params.id]);
      if (!cur.rows.length) throw new Error('SPK tidak ditemukan');
      const now = cur.rows[0].status_desain || 'belum';
      if (status_desain === 'proses' && now !== 'belum') {
        throw new Error('SPK ini sudah melewati tahap mulai desain.');
      }
      if (status_desain === 'selesai' && now === 'selesai') {
        throw new Error('Desain SPK ini sudah selesai.');
      }
      if (status_desain === 'selesai') {
        const routed = await client.query('SELECT COUNT(*)::int AS n FROM spk_routing WHERE spk_id = $1', [req.params.id]);
        if (!routed.rows[0].n) {
          throw new Error('SPK belum punya alur kerja. Simpan routing Engineering dulu sebelum desain selesai.');
        }
      }
      await client.query(
        'UPDATE spk SET status_desain = $1, catatan_desain = COALESCE($2, catatan_desain), updated_at = NOW() WHERE id = $3',
        [status_desain, catatan_desain || null, req.params.id]
      );
      if (status_desain === 'selesai' && cur.rows[0].status_umum === 'waiting_engineering') {
        await client.query("UPDATE spk SET status_umum = 'waiting_material', updated_at = NOW() WHERE id = $1", [req.params.id]);
        const log = await client.query('SELECT id FROM material_log WHERE spk_id = $1 ORDER BY created_at DESC LIMIT 1', [req.params.id]);
        if (!log.rows.length) {
          await client.query("INSERT INTO material_log (id, spk_id, status_material) VALUES ($1, $2, 'waiting')", [newId(), req.params.id]);
        }
      }
    });
    res.json({ success: true, message: status_desain === 'proses' ? 'Proses desain dimulai' : 'Desain selesai', data: { status_desain } });
  } catch (error) {
    console.error(error);
    if (error.message === 'SPK tidak ditemukan') return res.status(404).json({ success: false, message: error.message });
    res.status(400).json({ success: false, message: error.message || 'Server Error' });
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
      ORDER BY p.level ASC NULLS LAST, s.tanggal_input DESC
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
      SELECT sr.*, mp.nama_proses, mp.tipe
      FROM spk_routing sr JOIN master_proses mp ON mp.id = sr.proses_id
      WHERE sr.spk_id = $1 ORDER BY sr.urutan_ke ASC
    `, [req.params.id]);
    for (const r of routingRes.rows) {
      const rk = await db.query('SELECT karyawan_id FROM spk_routing_karyawan WHERE routing_id = $1', [r.id]);
      r.karyawan_ids = rk.rows.map((x) => x.karyawan_id);
    }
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
      SELECT s.id, s.nomor_spk, s.customer_id, s.prioritas_id, s.status_umum, s.tanggal_input, s.tanggal_deadline,
             c.nama AS nama_customer, p.label AS prioritas_label, p.level AS prioritas_level
      FROM spk s
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      WHERE s.deleted_at IS NULL
      ORDER BY p.level ASC, s.tanggal_input DESC
    `);
    const [routingRes, matRes, qcRes, sjRes] = await Promise.all([
      db.query(`
        SELECT sr.spk_id, sr.urutan_ke, sr.proses_id, mp.nama_proses, mp.tipe,
               (SELECT status FROM activity_log a WHERE a.spk_id = sr.spk_id AND a.proses_id = sr.proses_id ORDER BY created_at DESC LIMIT 1) AS status,
               (SELECT catatan FROM activity_log a WHERE a.spk_id = sr.spk_id AND a.proses_id = sr.proses_id ORDER BY created_at DESC LIMIT 1) AS catatan,
               (SELECT created_at FROM activity_log a WHERE a.spk_id = sr.spk_id AND a.proses_id = sr.proses_id ORDER BY created_at DESC LIMIT 1) AS waktu
        FROM spk_routing sr JOIN master_proses mp ON mp.id = sr.proses_id
        ORDER BY sr.urutan_ke ASC
      `),
      db.query('SELECT spk_id, status_material FROM material_log ORDER BY created_at DESC'),
      db.query('SELECT spk_id, hasil FROM qc_log ORDER BY waktu DESC'),
      db.query('SELECT spk_id, nomor_surat_jalan, driver FROM delivery_log ORDER BY tanggal_kirim DESC'),
    ]);
    const routingBySpk = new Map();
    for (const r of routingRes.rows) {
      if (!routingBySpk.has(r.spk_id)) routingBySpk.set(r.spk_id, []);
      routingBySpk.get(r.spk_id).push({ urutan_ke: r.urutan_ke, proses_id: r.proses_id, nama_proses: r.nama_proses, tipe: r.tipe, status: r.status || 'not_started', catatan: r.catatan, waktu: r.waktu });
    }
    const firstBySpk = (rows, fields) => {
      const m = new Map();
      for (const row of rows) if (!m.has(row.spk_id)) m.set(row.spk_id, fields(row));
      return m;
    };
    const matBySpk = firstBySpk(matRes.rows, (r) => r.status_material);
    const qcBySpk = firstBySpk(qcRes.rows, (r) => r.hasil);
    const sjBySpk = firstBySpk(sjRes.rows, (r) => r);
    const result = spks.map((s) => ({
      ...s,
      material_status: matBySpk.get(s.id) || 'waiting',
      routing: routingBySpk.get(s.id) || [],
      qc_result: qcBySpk.get(s.id) || (s.status_umum === 'qc_inspection' ? 'waiting' : 'pending'),
      surat_jalan: sjBySpk.get(s.id)?.nomor_surat_jalan || null,
      driver: sjBySpk.get(s.id)?.driver || null,
    }));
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
             s.tanggal_input, s.tanggal_deadline, s.updated_at AS tanggal_selesai,
             dl.nomor_surat_jalan, dl.driver, dl.kendaraan, dl.catatan,
             dl.metode_pengiriman, dl.tanggal_kirim
      FROM spk s
      JOIN customers c ON s.customer_id = c.id
      LEFT JOIN prioritas p ON s.prioritas_id = p.id
      LEFT JOIN delivery_log dl ON dl.spk_id = s.id
      WHERE s.status_umum = 'closed' AND s.deleted_at IS NULL
      ORDER BY s.updated_at DESC
    `);
    for (const r of rows) {
      const ms = new Date(r.tanggal_selesai) - new Date(r.tanggal_input);
      r.lead_time_days = Number.isNaN(ms) ? 0 : Math.max(0, Math.round(ms / 86400000));
      const routes = await db.query(
        `SELECT mp.nama_proses FROM spk_routing sr
         JOIN master_proses mp ON mp.id = sr.proses_id
         WHERE sr.spk_id = $1 ORDER BY sr.urutan_ke ASC`,
        [r.id]
      );
      r.proses_names = routes.rows.map((x) => x.nama_proses);
      r.total_proses = routes.rows.length;
    }
    res.json(rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};
