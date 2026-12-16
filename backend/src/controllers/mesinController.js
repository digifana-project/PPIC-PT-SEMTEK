const db = require('../config/db');

exports.getAllMesin = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT m.*, d.nama as nama_departemen 
      FROM mesin m
      LEFT JOIN departemen d ON m.departemen_id = d.id
      ORDER BY m.id ASC
    `);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.createMesin = async (req, res) => {
  try {
    const { nama, departemen_id, status } = req.body;
    const result = await db.query(
      'INSERT INTO mesin (id, nama, departemen_id, status) VALUES ($1, $2, $3, $4) RETURNING *',
      [require('crypto').randomUUID(), nama, departemen_id, status || 'active']
    );
    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.updateMesin = async (req, res) => {
  try {
    const { id } = req.params;
    const { nama, departemen_id, status } = req.body;
    const result = await db.query(
      'UPDATE mesin SET nama = $1, departemen_id = $2, status = $3 WHERE id = $4 RETURNING *',
      [nama, departemen_id, status, id]
    );
    if (result.rows.length === 0) return res.status(404).json({ error: 'Mesin not found' });
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

exports.deleteMesin = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM mesin WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Mesin not found' });
    res.json({ message: 'Mesin deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
