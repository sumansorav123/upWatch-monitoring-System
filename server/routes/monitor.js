const express = require('express');
const router = express.Router();

// TODO Phase 5/6: stats, notifications, history endpoints

router.get('/stats', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet (Phase 6)', statusCode: 501 });
});

module.exports = router;