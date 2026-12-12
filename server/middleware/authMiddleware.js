const jwt = require('jsonwebtoken');
const { csrfCookieOptions } = require('../config/cookie');

/**
 * Verify JWT from HttpOnly cookie and attach req.user.
 * Applied to all /api/websites and /api/monitor routes (protected GETs too).
 */
function authMiddleware(req, res, next) {
  const token = req.cookies && req.cookies.token;
  if (!token) {
    return res.status(401).json({ error: 'Authentication required', statusCode: 401 });
  }
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: decoded.userId };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token', statusCode: 401 });
  }
}

const crypto = require('crypto');

function timingSafeEqualStr(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * CSRF validation for state-changing requests (POST, PATCH, DELETE).
 * Safe methods (GET/HEAD/OPTIONS) are exempt; they remain read-only/idempotent.
 * The CSRF token is issued in a readable cookie/meta tag at login/register and
 * must be sent as X-CSRF-Token header matching the cookie value.
 */
function csrfMiddleware(req, res, next) {
  const stateChanging = ['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method);
  if (!stateChanging) {
    return next();
  }
  const cookieToken = req.cookies && req.cookies.csrfToken;
  const headerToken = req.headers['x-csrf-token'];
  if (!cookieToken || !timingSafeEqualStr(cookieToken, headerToken)) {
    return res.status(403).json({ error: 'CSRF token missing or invalid', statusCode: 403 });
  }
  next();
}

module.exports = { authMiddleware, csrfMiddleware, csrfCookieOptions };