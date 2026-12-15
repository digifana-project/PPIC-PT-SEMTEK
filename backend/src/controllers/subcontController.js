const db = require('../config/db');
const { logActivity, latestActivity, advanceAfterFinish } = require('../utils/workflow');

// GET /api/subcont/waiting — activity subcont 'waiting' belum dikirim ke vendor
exports.getWaiting = async (req, res) => {
  try {
    const { rows } = await db.query(`
      WITH latest AS (
        SELECT DISTINCT ON (spk_id, proses_id) *
        FROM activity_log ORDER BY spk_id, proses_id, created_at DESC
      )
      SELECT l.id AS activity_id, l.spk_id, l.proses_id, l.created_at AS waktu_antre,
             s.nomor_spk, c.nama AS nama_customer, p.label AS prioritas_label, p.id AS prioritas_id,
             mp.nama_proses
      FROM latest l
      JOIN spk s ON s.id = l.spk_id
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      JOIN master_proses mp ON mp.id = l.proses_id
      WHERE l.status = 'waiting' AND mp.tipe = 'subcont'
        AND NOT EXISTS (SELECT 1 FROM subcont_log sl WHERE sl.spk_id = l.spk_id AND sl.proses_id = l.proses_id AND sl.status = 'in_progress')
      ORDER BY l.created_at ASC
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// GET /api/subcont/active
exports.getActive = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT sl.*, sl.id AS subcont_id, s.nomor_spk, c.nama AS nama_customer,
             p.label AS prioritas_label, p.id AS prioritas_id,
             v.nama AS vendor_nama, v.pic AS vendor_pic, v.telepon AS vendor_telepon,
             (sl.estimasi_kembali - CURRENT_DATE) AS days_diff,
             (sl.estimasi_kembali < CURRENT_DATE) AS is_overdue
      FROM subcont_log sl
      JOIN spk s ON s.id = sl.spk_id
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      JOIN vendors_subcont v ON v.id = sl.vendor_id
      WHERE sl.status = 'in_progress'
      ORDER BY sl.estimasi_kembali ASC NULLS LAST
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// GET /api/subcont/history
exports.getHistory = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT sl.*, sl.id AS subcont_id, s.nomor_spk, c.nama AS nama_customer,
             v.nama AS vendor_nama, s.status_umum AS spk_status
      FROM subcont_log sl
      JOIN spk s ON s.id = sl.spk_id
      JOIN customers c ON c.id = s.customer_id
      JOIN vendors_subcont v ON v.id = sl.vendor_id
      ORDER BY sl.created_at DESC
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// POST /api/subcont/send
exports.send = async (req, res) => {
  const { spk_id, proses_id, vendor_id, tanggal_keluar, estimasi_kembali, instruksi } = req.body;
  if (!spk_id || !proses_id || !vendor_id) {
    return res.status(400).json({ success: false, message: 'spk_id, proses_id, vendor_id wajib diisi.' });
  }
  try {
    const data = await db.withTransaction(async (client) => {
      const latest = await latestActivity(client, spk_id, proses_id);
      if (!latest || latest.status !== 'waiting') throw new Error('Task subcont tidak dalam status waiting.');
      const { rows } = await client.query(
        `INSERT INTO subcont_log (spk_id, proses_id, vendor_id, jenis_proses, instruksi, tanggal_keluar, estimasi_kembali, status)
         VALUES ($1, $2, $3, (SELECT jenis_proses FROM vendors_subcont WHERE id = $3), $4, $5, $6, 'in_progress')
         RETURNING *`,
        [spk_id, proses_id, vendor_id, instruksi || null, tanggal_keluar || null, estimasi_kembali || null]
      );
      await logActivity(client, { spkId: spk_id, prosesId: proses_id, status: 'running', userId: req.user.id, catatan: `Dikirim ke vendor: ${instruksi || ''}` });
      return rows[0];
    });
    res.status(201).json({ success: true, message: 'SPK dikirim ke vendor', data });
  } catch (err) {
    console.error(err);
    res.status(400).json({ success: false, message: err.message });
  }
};

// POST /api/subcont/receive
exports.receive = async (req, res) => {
  const { subcont_id, tanggal_kembali, catatan_kembali } = req.body;
  if (!subcont_id) return res.status(400).json({ success: false, message: 'subcont_id wajib diisi.' });
  try {
    const data = await db.withTransaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE subcont_log SET status = 'returned', tanggal_kembali = COALESCE($2, NOW()), catatan_kembali = $3
         WHERE id = $1 AND status = 'in_progress' RETURNING *`,
        [subcont_id, tanggal_kembali || null, catatan_kembali || null]
      );
      if (!rows.length) throw new Error('Subcont tidak ditemukan atau sudah kembali.');
      const item = rows[0];
      await logActivity(client, { spkId: item.spk_id, prosesId: item.proses_id, status: 'finished', userId: req.user.id, catatan: catatan_kembali || null });
      await advanceAfterFinish(client, item.spk_id, item.proses_id);
      return item;
    });
    res.json({ success: true, message: 'Barang subcont diterima kembali', data });
  } catch (err) {
    console.error(err);
    res.status(400).json({ success: false, message: err.message });
  }
};
