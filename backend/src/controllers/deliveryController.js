const db = require('../config/db');
const { newId } = require('../utils/ids');

// GET /api/delivery/ready — SPK delivery belum dibuatkan surat jalan aktif
exports.getReady = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT s.*, s.id AS spk_id, c.nama AS nama_customer, p.label AS prioritas_label
      FROM spk s
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      WHERE s.status_umum = 'delivery'
        AND NOT EXISTS (SELECT 1 FROM delivery_log d WHERE d.spk_id = s.id AND d.status_delivery = 'in_transit')
      ORDER BY s.updated_at ASC
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// GET /api/delivery/in-transit
exports.getInTransit = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT d.*, s.nomor_spk, c.nama AS nama_customer, p.label AS prioritas_label
      FROM delivery_log d
      JOIN spk s ON s.id = d.spk_id
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      WHERE d.status_delivery = 'in_transit'
      ORDER BY d.tanggal_kirim ASC
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// GET /api/delivery/history
exports.getHistory = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT d.*, s.nomor_spk, c.nama AS nama_customer, s.status_umum AS spk_status
      FROM delivery_log d
      JOIN spk s ON s.id = d.spk_id
      JOIN customers c ON c.id = s.customer_id
      ORDER BY d.tanggal_kirim DESC
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// POST /api/delivery/create
exports.create = async (req, res) => {
  const { spk_id, nomor_surat_jalan, metode_pengiriman, driver, nama_pengambil, kendaraan, catatan } = req.body;
  if (!spk_id || !nomor_surat_jalan) {
    return res.status(400).json({ success: false, message: 'spk_id dan nomor_surat_jalan wajib diisi.' });
  }
  try {
    const data = await db.withTransaction(async (client) => {
      const { rows } = await client.query(
        `INSERT INTO delivery_log (id, spk_id, nomor_surat_jalan, metode_pengiriman, driver, nama_pengambil, kendaraan, catatan, status_delivery, user_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'in_transit', $9) RETURNING *`,
        [newId(), spk_id, nomor_surat_jalan, metode_pengiriman || null, driver || null, nama_pengambil || null, kendaraan || null, catatan || null, req.user.id]
      );
      await client.query("UPDATE spk SET status_umum = 'in_transit', updated_at = NOW() WHERE id = $1", [spk_id]);
      return rows[0];
    });
    res.status(201).json({ success: true, message: 'Surat jalan dibuat', data });
  } catch (err) {
    console.error(err);
    const msg = err.code === '23505' ? 'Nomor surat jalan sudah dipakai.' : err.message;
    res.status(400).json({ success: false, message: msg });
  }
};

// POST /api/delivery/close — tutup pengiriman -> SPK closed
exports.close = async (req, res) => {
  const { spk_id } = req.body;
  if (!spk_id) return res.status(400).json({ success: false, message: 'spk_id wajib diisi.' });
  try {
    const data = await db.withTransaction(async (client) => {
      const { rows } = await client.query(
        `UPDATE delivery_log SET status_delivery = 'closed' WHERE spk_id = $1 AND status_delivery = 'in_transit' RETURNING *`,
        [spk_id]
      );
      if (!rows.length) throw new Error('Pengiriman aktif tidak ditemukan.');
      await client.query("UPDATE spk SET status_umum = 'closed', updated_at = NOW() WHERE id = $1", [spk_id]);
      return rows[0];
    });
    res.json({ success: true, message: 'Delivery ditutup, SPK selesai', data });
  } catch (err) {
    console.error(err);
    res.status(400).json({ success: false, message: err.message });
  }
};
