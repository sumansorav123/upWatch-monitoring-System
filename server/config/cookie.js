/**
 * Cookie configuration for JWT auth.
 *
 * Deployment modes (see plan §11 "Cookie deployment modes"):
 * - same_site (default): frontend is served by Express on the same origin.
 *   Set-Cookie: token=<jwt>; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=...
 *   `Secure` is omitted only when serving over plain HTTP (local dev without TLS).
 * - cross_site: frontend on another origin. Cookie needs SameSite=None; Secure
 *   and CORS must allow credentials with an explicit origin allowlist.
 */
const COOKIE_MODE = process.env.COOKIE_MODE || 'same_site';

function cookieOptions() {
  const base = {
    httpOnly: true,
    path: '/',
  };
  if (process.env.NODE_ENV === 'production') {
    base.secure = true;
  }
  if (COOKIE_MODE === 'cross_site') {
    base.sameSite = 'none';
    base.secure = true;
  } else {
    base.sameSite = 'strict';
  }
  return base;
}

/**
 * Options for the HttpOnly auth cookie.
 * @param {object} payload - the JWT payload (userId, etc.)
 * @param {number} maxAgeMs - cookie Max-Age in ms
 */
function authCookieOptions(maxAgeMs) {
  return { ...cookieOptions(), maxAge: maxAgeMs / 1000 };
}

/**
 * Options for the CSRF token cookie (readable by JS, SameSite=Strict
 * so it cannot be sent cross-site).
 */
function csrfCookieOptions() {
  return { httpOnly: false, sameSite: 'strict', path: '/' };
}

module.exports = { cookieOptions, authCookieOptions, csrfCookieOptions };