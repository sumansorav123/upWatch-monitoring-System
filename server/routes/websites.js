const express = require('express');
const router = express.Router();
const { csrfMiddleware } = require('../middleware/authMiddleware');
const ssrfMiddleware = require('../middleware/ssrfMiddleware');
const websiteController = require('../controllers/websiteController');

// GET /api/websites — list current user's websites (safe GET, cookie auth)
router.get('/', websiteController.list);

// POST /api/websites — add a website (state-changing → CSRF + SSRF)
// CSRF runs first (header check), then SSRF (shape + DNS validation).
router.post('/', csrfMiddleware, ssrfMiddleware, websiteController.create);

// GET /api/websites/:id — one website (owner only) + recent history (safe GET)
router.get('/:id', websiteController.getOne);

// DELETE /api/websites/:id — owner only (state-changing → CSRF)
router.delete('/:id', csrfMiddleware, websiteController.remove);

// PATCH /api/websites/:id — toggle isActive / rename / change URL (owner only,
// state-changing → CSRF; SSRF validated when a url is present)
router.patch('/:id', csrfMiddleware, ssrfMiddleware, websiteController.update);

module.exports = router;