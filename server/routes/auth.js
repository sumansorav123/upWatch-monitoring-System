const express = require('express');
const router = express.Router();

// TODO Phase 2: POST /register, /login, /logout, GET /me
// (JWT in HttpOnly cookie + CSRF token, bcrypt password hashing)

router.get('/me', (_req, res) => {
  res.status(501).json({ error: 'Not implemented yet (Phase 2)', statusCode: 501 });
});

module.exports = router;