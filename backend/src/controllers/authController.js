const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const ROLE_TITLES = {
  owner: 'Owner',
  admin_produksi: 'Admin Produksi',
  engineering: 'Engineering',
  supervisor: 'Supervisor',
  qc: 'Quality Control',
  operator: 'Operator',
  admin_system: 'Admin System',
};
const getRoleTitle = (role) =>
  ROLE_TITLES[role] || (role ? role.replace(/_/g, ' ') : 'User');

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET wajib di-set di .env');
  return secret;
}

// POST /api/auth/login
const login = async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({
      success: false,
      message: 'Username dan password wajib diisi.',
    });
  }

  try {
    const userResult = await db.query(
      `SELECT u.id, u.nama, u.username, u.password_hash, u.role, u.departemen_id, u.status, d.nama AS nama_departemen
       FROM users u
       LEFT JOIN departemen d ON u.departemen_id = d.id
       WHERE u.username = $1`,
      [username]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
    }

    const user = userResult.rows[0];

    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        message: 'Akun Anda nonaktif. Hubungi Admin/Owner.',
      });
    }

    // Verify bcrypt password
    const isPasswordValid = await bcrypt.compare(password, user.password_hash);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: 'Username atau password salah.',
      });
    }

    // Generate JWT payload (role-only name without personal names)
    const roleTitle = getRoleTitle(user.role);
    const tokenPayload = {
      id: user.id,
      nama: roleTitle,
      username: user.username,
      role: user.role,
      departemen_id: user.departemen_id,
      nama_departemen: user.nama_departemen,
    };

    const secret = jwtSecret();
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';

    const token = jwt.sign(tokenPayload, secret, { expiresIn });

    return res.json({
      success: true,
      message: 'Login berhasil.',
      data: {
        token,
        user: tokenPayload,
      },
    });
  } catch (error) {
    console.error('Error during login:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server saat login.',
    });
  }
};

// GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const userResult = await db.query(
      `SELECT u.id, u.nama, u.username, u.role, u.departemen_id, u.status, d.nama AS nama_departemen
       FROM users u
       LEFT JOIN departemen d ON u.departemen_id = d.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'User tidak ditemukan.',
      });
    }

    const userData = {
      ...userResult.rows[0],
      nama: getRoleTitle(userResult.rows[0].role),
    };

    return res.json({
      success: true,
      data: userData,
    });
  } catch (error) {
    console.error('Error in getMe:', error);
    return res.status(500).json({
      success: false,
      message: 'Terjadi kesalahan pada server.',
    });
  }
};

module.exports = {
  login,
  getMe,
};
