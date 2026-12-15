const jwt = require('jsonwebtoken');

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET wajib di-set di .env');
  return secret;
}

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Format: Bearer <token>

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Akses ditolak. Token autentikasi tidak ditemukan.',
    });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret());
    req.user = decoded; // { id, username, role, departemen_id, nama }
    next();
  } catch (err) {
    return res.status(403).json({
      success: false,
      message: 'Token tidak valid atau sudah kedaluwarsa.',
    });
  }
};

// Middleware untuk membatasi akses berdasarkan role tertentu
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Akses ditolak. Role '${req.user ? req.user.role : 'Guest'}' tidak memiliki izin untuk fitur ini.`,
      });
    }
    next();
  };
};

// Middleware alias checkRole (supports array or spread arguments)
const checkRole = (roles) => {
  const roleList = Array.isArray(roles) ? roles : [roles];
  return authorizeRoles(...roleList);
};

module.exports = {
  authenticateToken,
  authorizeRoles,
  verifyToken: authenticateToken,
  checkRole,
};
