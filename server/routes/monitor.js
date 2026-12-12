const express = require('express');
const router = express.Router();
const monitorController = require('../controllers/monitorController');

// All routes are behind authMiddleware in server.js (cookie auth).
// Safe GETs — CSRF not required.

// GET /api/monitor/stats — uptime % + avg response time per website (24 h)
router.get('/stats', monitorController.stats);

// GET /api/monitor/notifications — recent outage/recovery events (status-change only)
router.get('/notifications', monitorController.notifications);

// GET /api/monitor/history/:websiteId — history points for one website (owner only)
router.get('/history/:websiteId', monitorController.history);

module.exports = router;