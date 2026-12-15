const db = require('../config/db');

// GET /api/departemen
const getAllDepartemen = async (req, res) => {
  try {
    const result = await db.query(`
      SELECT 
        d.id, 
        d.nama, 
        d.created_at, 
        d.updated_at,
        COALESCE(
          json_agg(
            json_build_object('id', mp.id, 'nama_proses', mp.nama_proses, 'tipe', mp.tipe)
          ) FILTER (WHERE mp.id IS NOT NULL), 
          '[]'
        ) AS proses_list
      FROM departemen d
      LEFT JOIN departemen_proses dp ON d.id = dp.departemen_id
      LEFT JOIN master_proses mp ON dp.proses_id = mp.id
      GROUP BY d.id
      ORDER BY d.id ASC
    `);

    return res.json({
      success: true,
      data: result.rows,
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
      `SELECT 
        d.id, 
        d.nama, 
        d.created_at, 
        d.updated_at,
        COALESCE(
          json_agg(
            json_build_object('id', mp.id, 'nama_proses', mp.nama_proses)
          ) FILTER (WHERE mp.id IS NOT NULL), 
          '[]'
        ) AS proses_list
      FROM departemen d
      LEFT JOIN departemen_proses dp ON d.id = dp.departemen_id
      LEFT JOIN master_proses mp ON dp.proses_id = mp.id
      WHERE d.id = $1
      GROUP BY d.id`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Departemen tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: result.rows[0],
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

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const insertDept = await client.query(
      'INSERT INTO departemen (nama) VALUES ($1) RETURNING *',
      [nama.trim()]
    );
    const newDept = insertDept.rows[0];

    // Link proses in junction table if provided
    if (Array.isArray(proses_ids) && proses_ids.length > 0) {
      for (const prosesId of proses_ids) {
        await client.query(
          'INSERT INTO departemen_proses (departemen_id, proses_id) VALUES ($1, $2)',
          [newDept.id, prosesId]
        );
      }
    }

    await client.query('COMMIT');

    return res.status(201).json({
      success: true,
      message: 'Departemen berhasil ditambahkan.',
      data: newDept,
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error creating departemen:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan departemen.',
    });
  } finally {
    client.release();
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

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    const updateDept = await client.query(
      'UPDATE departemen SET nama = $1 WHERE id = $2 RETURNING *',
      [nama.trim(), id]
    );

    if (updateDept.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({
        success: false,
        message: 'Departemen tidak ditemukan.',
      });
    }

    // Sync departemen_proses if provided
    if (Array.isArray(proses_ids)) {
      await client.query('DELETE FROM departemen_proses WHERE departemen_id = $1', [id]);
      for (const prosesId of proses_ids) {
        await client.query(
          'INSERT INTO departemen_proses (departemen_id, proses_id) VALUES ($1, $2)',
          [id, prosesId]
        );
      }
    }

    await client.query('COMMIT');

    return res.json({
      success: true,
      message: 'Departemen berhasil diperbarui.',
      data: updateDept.rows[0],
    });
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Error updating departemen:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui departemen.',
    });
  } finally {
    client.release();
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
    if (result.rows.length === 0) {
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
