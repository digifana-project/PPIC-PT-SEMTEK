const express = require('express');
const router = express.Router();
const c = require('../controllers/reportController');
const { authenticateToken } = require('../middlewares/auth');

router.get('/summary', authenticateToken, c.getSummary);
module.exports = router;
