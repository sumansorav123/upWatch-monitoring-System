const express = require('express');
const router = express.Router();
const { authMiddleware, csrfMiddleware } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimit');
const authController = require('../controllers/authController');

// POST /api/auth/register — create account (state-changing; CSRF token issued in response).
// Rate-limited (10/15min/IP) against automated signup abuse.
router.post('/register', authLimiter, authController.register);

// POST /api/auth/login — credentials → HttpOnly JWT cookie + CSRF token (state-changing;
// no CSRF token yet — CSRF is enforced on mutations after login).
// Rate-limited against credential stuffing.
router.post('/login', authLimiter, authController.login);

// POST /api/auth/logout — clear cookies (state-changing → CSRF required)
router.post('/logout', authMiddleware, csrfMiddleware, authController.logout);

// GET /api/auth/me — current user (safe GET, cookie auth only)
router.get('/me', authMiddleware, authController.me);

// PATCH /api/auth/me — minimal profile update (state-changing → cookie + CSRF)
router.patch('/me', authMiddleware, csrfMiddleware, authController.updateMe);

module.exports = router;