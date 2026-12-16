const db = require('../config/db');
const { logActivity } = require('../utils/workflow');
const { newId } = require('../utils/ids');

// GET /api/qc/waiting — SPK berstatus qc_inspection + routing lengkap
exports.getWaiting = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT s.*, s.id AS spk_id, c.nama AS nama_customer, p.label AS prioritas_label
      FROM spk s
      JOIN customers c ON c.id = s.customer_id
      LEFT JOIN prioritas p ON p.id = s.prioritas_id
      WHERE s.status_umum = 'qc_inspection'
      ORDER BY s.updated_at ASC
    `);
    for (const spk of rows) {
      const routing = await db.query(`
        SELECT sr.proses_id, sr.urutan_ke, mp.nama_proses, mp.tipe
        FROM spk_routing sr JOIN master_proses mp ON mp.id = sr.proses_id
        WHERE sr.spk_id = $1 ORDER BY sr.urutan_ke ASC
      `, [spk.spk_id]);
      spk.routing = routing.rows;
    }
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// GET /api/qc/history
exports.getHistory = async (req, res) => {
  try {
    const { rows } = await db.query(`
      SELECT q.*, q.waktu AS created_at, s.nomor_spk, c.nama AS nama_customer,
             u.nama AS inspector_nama, rp.nama_proses AS rework_proses_nama
      FROM qc_log q
      JOIN spk s ON s.id = q.spk_id
      JOIN customers c ON c.id = s.customer_id
      JOIN users u ON u.id = q.user_id
      LEFT JOIN master_proses rp ON rp.id = q.proses_tujuan_rework_id
      ORDER BY q.waktu DESC
    `);
    res.json(rows);
  } catch (err) { console.error(err); res.status(500).json({ success: false, message: 'Server Error' }); }
};

// POST /api/qc/inspect — hasil ok -> delivery; ng -> rework ke proses tujuan
exports.inspect = async (req, res) => {
  const { spk_id, hasil, proses_tujuan_rework_id, catatan } = req.body;
  if (!spk_id || !['ok', 'ng'].includes(hasil)) {
    return res.status(400).json({ success: false, message: 'spk_id dan hasil (ok/ng) wajib valid.' });
  }
  if (hasil === 'ng' && !proses_tujuan_rework_id) {
    return res.status(400).json({ success: false, message: 'Proses tujuan rework wajib dipilih untuk hasil NG.' });
  }
  try {
    const data = await db.withTransaction(async (client) => {
      const { rows: spkRows } = await client.query('SELECT status_umum FROM spk WHERE id = $1', [spk_id]);
      if (!spkRows.length) throw new Error('SPK tidak ditemukan.');
      if (spkRows[0].status_umum !== 'qc_inspection') throw new Error('SPK tidak dalam inspeksi QC.');

      const { rows } = await client.query(
        `INSERT INTO qc_log (id, spk_id, hasil, catatan, proses_tujuan_rework_id, user_id)
         VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
        [newId(), spk_id, hasil, catatan || null, hasil === 'ng' ? proses_tujuan_rework_id : null, req.user.id]
      );

      if (hasil === 'ok') {
        await client.query("UPDATE spk SET status_umum = 'delivery', updated_at = NOW() WHERE id = $1", [spk_id]);
      } else {
        await logActivity(client, { spkId: spk_id, prosesId: proses_tujuan_rework_id, status: 'waiting', userId: req.user.id, catatan: `Rework QC: ${catatan || ''}` });
        await client.query("UPDATE spk SET status_umum = 'in_production', updated_at = NOW() WHERE id = $1", [spk_id]);
      }
      return rows[0];
    });
    res.status(201).json({ success: true, message: hasil === 'ok' ? 'QC OK, SPK siap delivery' : 'QC NG, SPK masuk rework', data });
  } catch (err) {
    console.error(err);
    res.status(400).json({ success: false, message: err.message });
  }
};
