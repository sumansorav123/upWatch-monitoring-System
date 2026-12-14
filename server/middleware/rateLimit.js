const rateLimit = require('express-rate-limit');

/**
 * Minimal auth rate limiting (decision 5).
 * Login/register are the credential-stuffing surface: cap at
 * 10 attempts per 15 minutes per IP. In-memory store is correct for
 * the documented single-instance deployment; it resets on restart and
 * does not coordinate across instances (noted in README). The default
 * express-rate-limit key uses req.ip, which Express derives according to
 * the narrowly configured TRUST_PROXY setting.
 * Responds in the house error shape: { error, statusCode: 429 }.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => {
    res.status(429).json({ error: 'Too many attempts. Please try again later.', statusCode: 429 });
  },
});

module.exports = { authLimiter };