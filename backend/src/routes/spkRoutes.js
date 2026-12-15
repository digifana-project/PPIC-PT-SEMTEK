const express = require('express');
const router = express.Router();
const c = require('../controllers/spkController');
const { verifyToken, checkRole } = require('../middlewares/auth');

router.use(verifyToken);
router.post('/', checkRole(['engineering', 'admin_produksi', 'owner', 'admin_system']), c.createSpk);
router.get('/', c.getAllSpk);
// Urutan penting: literal sebelum /:id agar 'tracking' tidak tertelan sebagai id.
router.get('/tracking', c.getTracking);
router.get('/completed', checkRole(['owner', 'admin_produksi', 'supervisor', 'admin_system']), c.getCompletedSpk);
router.get('/:id', c.getSpkDetail);
module.exports = router;
