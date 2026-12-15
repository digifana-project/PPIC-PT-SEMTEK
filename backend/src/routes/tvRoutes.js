const express = require('express');
const router = express.Router();
const c = require('../controllers/tvController');

// Publik read-only untuk layar TV workshop (sesuai rute /tv di frontend).
router.get('/workshop', c.getWorkshop);
module.exports = router;
