const { isAllowedUrl, resolveAndValidate } = require('../utils/ssrf');

/**
 * SSRF middleware — validates the `url` field on requests that create/update
 * a monitored website (write-time defence in depth; checkSite.js re-validates
 * and pins at fetch time).
 *
 * 1. Shape check (scheme/port/host syntax) — synchronous, no network.
 * 2. DNS resolve + private-IP validation — async, no connection opened yet.
 */
async function ssrfMiddleware(req, res, next) {
  const url = req.body && req.body.url;
  if (url === undefined) {
    // No URL in this request (e.g. name/toggle-only PATCH) — nothing to
    // validate. The create route always sends one, so this skip only
    // enables PATCHes that don't change the URL.
    return next();
  }
  if (!isAllowedUrl(url)) {
    return res.status(400).json({ error: 'Invalid or blocked URL', statusCode: 400 });
  }
  const hostname = new URL(url).hostname;
  const resolved = await resolveAndValidate(hostname);
  if (!resolved) {
    return res.status(400).json({
      error: 'URL resolves to a blocked or unreachable address',
      statusCode: 400,
    });
  }
  next();
}

module.exports = ssrfMiddleware;