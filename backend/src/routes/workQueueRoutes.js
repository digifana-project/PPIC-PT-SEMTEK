const express = require('express');
const router = express.Router();
const c = require('../controllers/workQueueController');
const { verifyToken, checkRole } = require('../middlewares/auth');

router.use(verifyToken);
router.get('/', c.getWorkQueue);
router.post('/start', checkRole(['operator', 'admin_produksi', 'owner']), c.startWork);
router.post('/finish', checkRole(['operator', 'admin_produksi', 'owner']), c.finishWork);
router.post('/pending', checkRole(['operator', 'admin_produksi', 'owner']), c.pendingWork);
router.post('/priority', checkRole(['owner', 'admin_produksi']), c.setPriority);
module.exports = router;
