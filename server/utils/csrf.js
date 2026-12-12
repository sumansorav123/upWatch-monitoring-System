const crypto = require('crypto');
const { csrfCookieOptions } = require('../config/cookie');

/**
 * Generate a CSRF token. The token is stored in a JS-readable cookie
 * (csrfCookieOptions) and must be echoed in X-CSRF-Token on state-changing
 * requests. Server-issued per login/register; rotated on logout.
 */
function generateCsrfToken() {
  return crypto.randomBytes(32).toString('hex');
}

function setCsrfCookie(res, token) {
  res.cookie('csrfToken', token, csrfCookieOptions());
}

function clearCsrfCookie(res) {
  res.cookie('csrfToken', '', { ...csrfCookieOptions(), maxAge: 0 });
}

module.exports = { generateCsrfToken, setCsrfCookie, clearCsrfCookie };