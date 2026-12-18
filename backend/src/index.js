const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Sentry: aktif hanya bila SENTRY_DSN terisi di env server. Tanpa DSN, init dilewati.
const Sentry = require('@sentry/node');
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'production',
    tracesSampleRate: 0.1,
  });
}

const authRoutes = require('./routes/authRoutes');
const departemenRoutes = require('./routes/departemenRoutes');
const prosesRoutes = require('./routes/prosesRoutes');
const userRoutes = require('./routes/userRoutes');
const customerRoutes = require('./routes/customerRoutes');
const prioritasRoutes = require('./routes/prioritasRoutes');
const mesinRoutes = require('./routes/mesinRoutes');
const vendorRoutes = require('./routes/vendorRoutes');
const spkRoutes = require('./routes/spkRoutes');
const materialRoutes = require('./routes/materialRoutes');
const workQueueRoutes = require('./routes/workQueueRoutes');
const karyawanRoutes = require('./routes/karyawanRoutes');
const subcontRoutes = require('./routes/subcontRoutes');
const qcRoutes = require('./routes/qcRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const reportRoutes = require('./routes/reportRoutes');
const tvRoutes = require('./routes/tvRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: env dibersihkan dulu (kutip/spasi/slash akhir sering nyangkut saat paste di dashboard).
const cleanOrigin = (s) => s.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
const corsOrigin = [
  ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map(cleanOrigin).filter(Boolean) : []),
  'https://ppic-pt-sinergi.vercel.app',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:3000',
];
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true); // curl/aplikasi non-browser
      const allowed = corsOrigin.includes(cleanOrigin(origin)) || /\.vercel\.app$/.test(new URL(origin).hostname);
      return allowed ? callback(null, true) : callback(new Error(`Origin ditolak: ${origin}`));
    },
  })
);
app.use(express.json());

// Base Route & Health Check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    system: 'Sinergi Metal Teknik API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/departemen', departemenRoutes);
app.use('/api/proses', prosesRoutes);
app.use('/api/users', userRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/prioritas', prioritasRoutes);
app.use('/api/mesin', mesinRoutes);
app.use('/api/vendors', vendorRoutes);
app.use('/api/spk', spkRoutes);
app.use('/api/material', materialRoutes);
app.use('/api/work-queue', workQueueRoutes);
app.use('/api/karyawan', karyawanRoutes);
app.use('/api/subcont', subcontRoutes);
app.use('/api/qc', qcRoutes);
app.use('/api/delivery', deliveryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/tv', tvRoutes);

// Sentry error handler Express 5: setelah semua routes, sebelum error handler manual.
if (process.env.SENTRY_DSN) {
  Sentry.setupExpressErrorHandler(app);
}

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled Error:', err);
  res.status(500).json({
    success: false,
    message: 'Internal server error.',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Serve Frontend Static Files in Production / Deployment mode
const path = require('path');
const frontendPath = path.join(__dirname, '../../frontend/dist');
app.use(express.static(frontendPath));

// Catch-all route to serve index.html for React Router
app.use((req, res) => {
  res.sendFile(path.join(frontendPath, 'index.html'));
});

// Start Server
app.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(`🚀 Sinergi Metal Teknik Backend Server Active`);
  console.log(`📡 URL: http://localhost:${PORT}`);
  console.log(`=========================================`);
});
