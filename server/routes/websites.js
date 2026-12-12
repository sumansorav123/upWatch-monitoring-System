const express = require('express');
const router = express.Router();

// TODO Phase 3: GET/POST /api/websites, GET/DELETE/PATCH /api/websites/:id
// (owner-scoped CRUD with SSRF validation on create)

router.get('/', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet (Phase 3)', statusCode: 501 });
});

module.exports = router;