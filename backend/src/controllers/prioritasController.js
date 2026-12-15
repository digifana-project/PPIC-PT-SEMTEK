const db = require('../config/db');

// GET /api/prioritas
const getAllPrioritas = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM prioritas ORDER BY level ASC');
    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching prioritas:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data prioritas.',
    });
  }
};

// POST /api/prioritas (optional seed/add)
const createPrioritas = async (req, res) => {
  const { label, level } = req.body;
  if (!label || level === undefined) {
    return res.status(400).json({
      success: false,
      message: 'Label dan level prioritas wajib diisi.',
    });
  }

  try {
    const result = await db.query(
      'INSERT INTO prioritas (label, level) VALUES ($1, $2) RETURNING *',
      [label.trim(), level]
    );

    return res.status(201).json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating prioritas:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan prioritas.',
    });
  }
};

module.exports = {
  getAllPrioritas,
  createPrioritas,
};
