const db = require('../config/db');
const { newId } = require('../utils/ids');

// GET /api/proses
const getAllProses = async (req, res) => {
  try {
    const { status, tipe } = req.query;
    let queryText = 'SELECT * FROM master_proses WHERE 1=1';
    const params = [];

    if (status) {
      params.push(status);
      queryText += ` AND status = $${params.length}`;
    }
    if (tipe) {
      params.push(tipe);
      queryText += ` AND tipe = $${params.length}`;
    }

    queryText += ' ORDER BY urutan_default ASC, id ASC';

    const result = await db.query(queryText, params);
    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching master proses:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data master proses.',
    });
  }
};

// GET /api/proses/:id
const getProsesById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('SELECT * FROM master_proses WHERE id = $1', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Master proses tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error fetching master proses by id:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data master proses.',
    });
  }
};

// POST /api/proses
const createProses = async (req, res) => {
  const { nama_proses, urutan_default, tipe, status } = req.body;

  if (!nama_proses || nama_proses.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Nama proses wajib diisi.',
    });
  }

  try {
    // Urutan selalu otomatis rapat: kosong dari form -> MAX+1 di DB.
    // Nilai yang dikirim form tidak dipakai untuk create, cegah bolong dan dobel.
    const maxRes = await db.query('SELECT COALESCE(MAX(urutan_default), 0) + 1 AS next_urutan FROM master_proses');
    const nextUrutan = maxRes.rows[0].next_urutan;
    const result = await db.query(
      `INSERT INTO master_proses (id, nama_proses, urutan_default, tipe, status)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [
        newId(),
        nama_proses.trim(),
        nextUrutan,
        tipe || 'internal',
        status || 'active',
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Master proses berhasil ditambahkan.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating master proses:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan master proses.',
    });
  }
};

// PUT /api/proses/:id
const updateProses = async (req, res) => {
  const { id } = req.params;
  const { nama_proses, urutan_default, tipe, status } = req.body;

  if (!nama_proses || nama_proses.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Nama proses wajib diisi.',
    });
  }

  try {
    const result = await db.query(
      `UPDATE master_proses
       SET nama_proses = $1, urutan_default = $2, tipe = $3, status = $4
       WHERE id = $5
       RETURNING *`,
      [
        nama_proses.trim(),
        urutan_default || null,
        tipe || 'internal',
        status || 'active',
        id,
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Master proses tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      message: 'Master proses berhasil diperbarui.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error updating master proses:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui master proses.',
    });
  }
};

// DELETE /api/proses/:id
const deleteProses = async (req, res) => {
  const { id } = req.params;
  try {
    // Check if proses is used in spk_routing or activity_log
    const checkUsage = await db.query(
      'SELECT 1 FROM spk_routing WHERE proses_id = $1 LIMIT 1',
      [id]
    );
    if (checkUsage.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Proses ini tidak dapat dihapus karena sudah pernah digunakan dalam SPK. Ubah status menjadi Inactive jika tidak ingin digunakan lagi.',
      });
    }

    const result = await db.query('DELETE FROM master_proses WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Master proses tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      message: 'Master proses berhasil dihapus.',
    });
  } catch (error) {
    console.error('Error deleting master proses:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus master proses.',
    });
  }
};

module.exports = {
  getAllProses,
  getProsesById,
  createProses,
  updateProses,
  deleteProses,
};
