const pool = require('../config/db');

exports.getAllVendors = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM vendors_subcont ORDER BY id ASC');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createVendor = async (req, res) => {
  try {
    const { kode, nama, jenis_proses, pic, telepon, alamat, status } = req.body;
    const result = await pool.query(
      'INSERT INTO vendors_subcont (kode, nama, jenis_proses, pic, telepon, alamat, status) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [kode, nama, jenis_proses, pic, telepon, alamat, status || 'active']
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateVendor = async (req, res) => {
  try {
    const { id } = req.params;
    const { kode, nama, jenis_proses, pic, telepon, alamat, status } = req.body;
    const result = await pool.query(
      'UPDATE vendors_subcont SET kode = $1, nama = $2, jenis_proses = $3, pic = $4, telepon = $5, alamat = $6, status = $7, updated_at = NOW() WHERE id = $8 RETURNING *',
      [kode, nama, jenis_proses, pic, telepon, alamat, status, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Vendor not found' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteVendor = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query('DELETE FROM vendors_subcont WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Vendor not found' });
    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
