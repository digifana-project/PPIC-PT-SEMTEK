const express = require('express');
const router = express.Router();
const c = require('../controllers/workQueueController');
const { verifyToken, checkRole } = require('../middlewares/auth');

router.use(verifyToken);
router.get('/', c.getWorkQueue);
router.post('/start', c.startWork);
router.post('/finish', c.finishWork);
router.post('/pending', c.pendingWork);
router.post('/priority', checkRole(['supervisor', 'owner', 'admin_produksi']), c.setPriority);
module.exports = router;
