/**
 * SSRF middleware — validates the `url` field on requests that create/update
 * a monitored website. Full implementation is in §8 of the plan
 * (`utils/ssrf.js`): scheme allowlist, private-IP blocklist, DNS rebinding
 * guard (IP pinning), port allowlist.
 */
const { isAllowedUrl } = require('../utils/ssrf');

function ssrfMiddleware(req, _res, next) {
  const url = req.body && req.body.url;
  if (url && !isAllowedUrl(url)) {
    const err = new Error('Invalid or blocked URL');
    err.statusCode = 400;
    return next(err);
  }
  next();
}

module.exports = ssrfMiddleware;