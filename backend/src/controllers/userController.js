const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { newId } = require('../utils/ids');

// GET /api/users
const getAllUsers = async (req, res) => {
  try {
    const { role, departemen_id, status } = req.query;
    let queryText = `
      SELECT 
        u.id, 
        u.nama, 
        u.username, 
        u.role, 
        u.departemen_id, 
        d.nama AS nama_departemen, 
        u.status, 
        u.created_at, 
        u.updated_at
      FROM users u
      LEFT JOIN departemen d ON u.departemen_id = d.id
      WHERE 1=1
    `;
    const params = [];

    if (role) {
      params.push(role);
      queryText += ` AND u.role = $${params.length}`;
    }
    if (departemen_id) {
      params.push(departemen_id);
      queryText += ` AND u.departemen_id = $${params.length}`;
    }
    if (status) {
      params.push(status);
      queryText += ` AND u.status = $${params.length}`;
    }

    queryText += ' ORDER BY u.id ASC';

    const result = await db.query(queryText, params);
    return res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data user.',
    });
  }
};

// GET /api/users/:id
const getUserById = async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query(
      `SELECT 
        u.id, 
        u.nama, 
        u.username, 
        u.role, 
        u.departemen_id, 
        d.nama AS nama_departemen, 
        u.status, 
        u.created_at, 
        u.updated_at
      FROM users u
      LEFT JOIN departemen d ON u.departemen_id = d.id
      WHERE u.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error fetching user by id:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal mengambil data user.',
    });
  }
};

// POST /api/users
const createUser = async (req, res) => {
  const { nama, username, password, role, departemen_id, status } = req.body;

  if (!nama || !username || !password || !role) {
    return res.status(400).json({
      success: false,
      message: 'Nama, username, password, dan role wajib diisi.',
    });
  }

  try {
    // Check if username already exists
    const checkUsername = await db.query('SELECT 1 FROM users WHERE username = $1', [username.trim()]);
    if (checkUsername.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Username '${username.trim()}' sudah digunakan. Gunakan username lain.`,
      });
    }

    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const result = await db.query(
      `INSERT INTO users (id, nama, username, password_hash, role, departemen_id, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING id, nama, username, role, departemen_id, status, created_at`,
      [
        newId(),
        nama.trim(),
        username.trim().toLowerCase(),
        passwordHash,
        role,
        departemen_id || null,
        status || 'active',
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'User berhasil ditambahkan.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error creating user:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menambahkan user.',
    });
  }
};

// PUT /api/users/:id
const updateUser = async (req, res) => {
  const { id } = req.params;
  const { nama, username, password, role, departemen_id, status } = req.body;

  if (!nama || !username || !role) {
    return res.status(400).json({
      success: false,
      message: 'Nama, username, dan role wajib diisi.',
    });
  }

  try {
    // Check if new username conflicts with another user
    const checkUsername = await db.query('SELECT 1 FROM users WHERE username = $1 AND id != $2', [username.trim(), id]);
    if (checkUsername.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Username '${username.trim()}' sudah digunakan oleh user lain.`,
      });
    }

    let queryText = '';
    let params = [];

    if (password && password.trim() !== '') {
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      queryText = `
        UPDATE users
        SET nama = $1, username = $2, password_hash = $3, role = $4, departemen_id = $5, status = $6
        WHERE id = $7
        RETURNING id, nama, username, role, departemen_id, status, updated_at
      `;
      params = [nama.trim(), username.trim().toLowerCase(), passwordHash, role, departemen_id || null, status || 'active', id];
    } else {
      queryText = `
        UPDATE users
        SET nama = $1, username = $2, role = $3, departemen_id = $4, status = $5
        WHERE id = $6
        RETURNING id, nama, username, role, departemen_id, status, updated_at
      `;
      params = [nama.trim(), username.trim().toLowerCase(), role, departemen_id || null, status || 'active', id];
    }

    const result = await db.query(queryText, params);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      message: 'Data user berhasil diperbarui.',
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Error updating user:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal memperbarui data user.',
    });
  }
};

// DELETE /api/users/:id
const deleteUser = async (req, res) => {
  const { id } = req.params;
  try {
    // Check if user is referencing any activity logs or SPKs
    const checkLog = await db.query('SELECT 1 FROM activity_log WHERE user_id = $1 LIMIT 1', [id]);
    if (checkLog.rows.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'User tidak dapat dihapus karena memiliki riwayat aktivitas produksi. Ubah status menjadi Inactive.',
      });
    }

    const result = await db.query('DELETE FROM users WHERE id = $1 RETURNING id', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    return res.json({
      success: true,
      message: 'User berhasil dihapus.',
    });
  } catch (error) {
    console.error('Error deleting user:', error);
    return res.status(500).json({
      success: false,
      message: 'Gagal menghapus user.',
    });
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};
