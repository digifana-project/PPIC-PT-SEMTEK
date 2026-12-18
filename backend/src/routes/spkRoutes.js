const express = require('express');
const router = express.Router();
const c = require('../controllers/spkController');
const { verifyToken, checkRole } = require('../middlewares/auth');

router.use(verifyToken);
router.post('/', checkRole(['admin_produksi', 'owner']), c.createSpk);
router.get('/', checkRole(['owner', 'admin_produksi', 'engineering']), c.getAllSpk);
// Urutan penting: literal sebelum /:id agar 'tracking' tidak tertelan sebagai id.
router.get('/tracking', checkRole(['owner', 'admin_produksi', 'engineering']), c.getTracking);
router.get('/completed', checkRole(['owner', 'admin_produksi', 'engineering']), c.getCompletedSpk);
router.put('/:id/routing', checkRole(['engineering', 'owner']), c.setRouting);
router.put('/:id/desain', checkRole(['engineering', 'owner']), c.setDesain);
router.get('/:id', checkRole(['owner', 'admin_produksi', 'engineering']), c.getSpkDetail);
module.exports = router;
