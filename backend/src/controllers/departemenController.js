const db = require('../config/db');

// GET /api/departemen
const getAllDepartemen = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT d.id, d.nama, d.created_at, d.updated_at
      FROM departemen d
      ORDER BY d.nama ASC
    `);
    const data = [];
    for (const d of result.rows) {
      const p = await db.query(
        `SELECT mp.id, mp.nama_proses, mp.tipe FROM departemen_proses dp
         JOIN master_proses mp ON mp.id = dp.proses_id WHERE dp.departemen_id = $1 ORDER BY mp.urutan_default ASC`,
        [d.id]
      );
      data.push({ ...d, proses_list: p.rows });
    }

    return res.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error('Error fetching departemen:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data departemen.',
    });
  }
};

// GET /api/departemen/:id
const getDepartemenById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `SELECT d.id, d.nama, d.created_at, d.updated_at
       FROM departemen d
       WHERE d.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Departemen tidak ditemukan.',
      });
    }
    const p = await db.query(
      `SELECT mp.id, mp.nama_proses FROM departemen_proses dp
       JOIN master_proses mp ON mp.id = dp.proses_id WHERE dp.departemen_id = $1 ORDER BY mp.urutan_default ASC`,
      [id]
    );

    return res.json({
      success: true,
      data: { ...result.rows[0], proses_list: p.rows },
    });
  } catch (error) {
    console.error('Error fetching departemen by id:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data departemen.',
    });
  }
};

// POST /api/departemen
const createDepartemen = async (req, res) => {
  const { nama, proses_ids } = req.body; // proses_ids = [1, 2, 3]

  if (!nama || nama.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Nama departemen wajib diisi.',
    });
  }

  let newDept;
  try {
    newDept = await db.withTransaction(async (client) => {
      const insertDept = await client.query('INSERT INTO departemen (id, nama) VALUES ($1, $2) RETURNING *', [require('crypto').randomUUID(), nama.trim()]);
      const dept = insertDept.rows[0];
      if (Array.isArray(proses_ids) && proses_ids.length > 0) {
        for (const prosesId of proses_ids) {
          await client.query('INSERT INTO departemen_proses (id, departemen_id, proses_id) VALUES ($1, $2, $3)', [require('crypto').randomUUID(), dept.id, prosesId]);
        }
      }
      return dept;
    });

    return res.status(201).json({
      success: true,
      message: 'Departemen berhasil ditambahkan.',
      data: newDept,
    });
  } catch (error) {
    console.error('Error creating departemen:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan departemen.',
    });
  }
};

// PUT /api/departemen/:id
const updateDepartemen = async (req, res) => {
  const { id } = req.params;
  const { nama, proses_ids } = req.body;

  if (!nama || nama.trim() === '') {
    return res.status(400).json({
      success: false,
      message: 'Nama departemen wajib diisi.',
    });
  }

  let updatedDept;
  try {
    updatedDept = await db.withTransaction(async (client) => {
      const updateDept = await client.query('UPDATE departemen SET nama = $1 WHERE id = $2 RETURNING *', [nama.trim(), id]);
      if (updateDept.rows.length === 0) throw new Error('NOT_FOUND');
      if (Array.isArray(proses_ids)) {
        await client.query('DELETE FROM departemen_proses WHERE departemen_id = $1', [id]);
        for (const prosesId of proses_ids) {
          await client.query('INSERT INTO departemen_proses (id, departemen_id, proses_id) VALUES ($1, $2, $3)', [require('crypto').randomUUID(), id, prosesId]);
        }
      }
      return updateDept.rows[0];
    });

    return res.json({
      success: true,
      message: 'Departemen berhasil diperbarui.',
      data: updatedDept,
    });
  } catch (error) {
    if (error.message === 'NOT_FOUND') {
      return res.status(404).json({ success: false, message: 'Departemen tidak ditemukan.' });
    }
    console.error('Error updating departemen:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui departemen.',
    });
  }
};

// DELETE /api/departemen/:id
const deleteDepartemen = async (req, res) => {
  const { id } = req.params;
  try {
    // Check if departemen is used by any users
    const userCheck = await db.query('SELECT 1 FROM users WHERE departemen_id = $1 LIMIT 1', [id]);
    if (userCheck.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Departemen tidak dapat dihapus karena masih ada user yang terdaftar di departemen ini.',
      });
    }

    const result = await db.query('DELETE FROM departemen WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0 || result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: 'Departemen tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      message: 'Departemen berhasil dihapus.',
    });
  } catch (error) {
    console.error('Error deleting departemen:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus departemen.',
    });
  }
};

module.exports = {
  getAllDepartemen,
  getDepartemenById,
  createDepartemen,
  updateDepartemen,
  deleteDepartemen,
};
