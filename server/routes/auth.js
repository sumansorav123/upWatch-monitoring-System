const express = require('express');
const router = express.Router();
const { authMiddleware, csrfMiddleware } = require('../middleware/authMiddleware');
const authController = require('../controllers/authController');

// POST /api/auth/register — create account (state-changing; CSRF token issued in response)
router.post('/register', authController.register);

// POST /api/auth/login — credentials → HttpOnly JWT cookie + CSRF token (state-changing;
// no CSRF token yet — CSRF is enforced on mutations after login)
router.post('/login', authController.login);

// POST /api/auth/logout — clear cookies (state-changing → CSRF required)
router.post('/logout', authMiddleware, csrfMiddleware, authController.logout);

// GET /api/auth/me — current user (safe GET, cookie auth only)
router.get('/me', authMiddleware, authController.me);

module.exports = router;