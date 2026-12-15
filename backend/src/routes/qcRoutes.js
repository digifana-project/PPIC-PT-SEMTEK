const express = require('express');
const router = express.Router();
const c = require('../controllers/qcController');
const { authenticateToken, authorizeRoles } = require('../middlewares/auth');

router.get('/waiting', authenticateToken, c.getWaiting);
router.get('/history', authenticateToken, c.getHistory);
router.post('/inspect', authenticateToken, authorizeRoles('qc', 'owner', 'supervisor'), c.inspect);
module.exports = router;
