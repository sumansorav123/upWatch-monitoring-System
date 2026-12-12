const https = require('https');
const http = require('http');
const { isAllowedUrl, resolveAndValidate } = require('./ssrf');

const REQUEST_TIMEOUT_MS = 10000; // 10 seconds, hard timeout
const MAX_RESPONSE_BYTES = 1 * 1024 * 1024; // 1 MB cap — only status + timing needed
const USER_AGENT = 'UpWatch-Monitor/1.0 (+https://upwatch.example)';

/**
 * Perform a single monitored-site check with SSRF pinned-IP protection.
 *
 * Flow (plan §8, clarification #1):
 *  1. Validate URL shape (scheme/port/host synthax) synchronously.
 *  2. Resolve hostname via DNS and validate EVERY returned address
 *     (private/reserved/loopback/link-local/metadata blocked).
 *  3. Pin the connection: open the socket to the validated IP, but send
 *     the original hostname in the Host header and use it for TLS SNI/cert
 *     verification. Never connect via a bare hostname + fetch(), so there
 *     is no rebinding window between validation and connection.
 *  4. Redirects: a 3xx is recorded as a successful reachability check
 *     (the site responded). Redirects are NOT followed — preventing a
 *     public URL from bouncing the monitor into a private address.
 *
 * Returns { ok: true, responseTime, statusCode } or
 *         { ok: false, error }.
 */
async function checkSite(rawUrl) {
  if (!isAllowedUrl(rawUrl)) {
    return { ok: false, error: 'URL blocked by SSRF policy' };
  }

  const u = new URL(rawUrl);
  const hostname = u.hostname;
  const isHttps = u.protocol === 'https:';
  const port = u.port ? Number(u.port) : (isHttps ? 443 : 80);
  const path = `${u.pathname || '/'}${u.search || ''}`;

  // Resolve + validate all addresses BEFORE opening any connection.
  const resolved = await resolveAndValidate(hostname);
  if (!resolved || resolved.addresses.length === 0) {
    return { ok: false, error: 'Address blocked or unresolvable' };
  }

  // Pin: use the first validated IP for the socket; keep hostname for Host/TLS.
  const pinned = resolved.addresses[0];
  const transport = isHttps ? https : http;

  return new Promise((resolve) => {
    const start = Date.now();
    let settled = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };

    const req = transport.request(
      {
        host: pinned.address,
        port,
        path,
        method: 'GET',
        headers: {
          Host: hostname,
          'User-Agent': USER_AGENT,
          Accept: '*/*',
        },
        // TLS: verify cert against the original hostname (SNI), not the IP.
        servername: isHttps ? hostname : undefined,
        // Use the pinned IP family for the socket.
        family: pinned.family,
        timeout: REQUEST_TIMEOUT_MS,
      },
      (res) => {
        let bytes = 0;
        res.on('data', (chunk) => {
          bytes += chunk.length;
          if (bytes > MAX_RESPONSE_BYTES) {
            req.destroy(new Error('Response too large'));
          }
        });
        res.on('end', () => {
          finish({
            ok: true,
            responseTime: Date.now() - start,
            statusCode: res.statusCode,
          });
        });
        // Any HTTP response (including 4xx/5xx/3xx) means the site is reachable.
        // Redirects are NOT followed (SSRF-safe).
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Request timed out'));
    });
    req.on('error', (err) => {
      finish({ ok: false, error: err.message || 'Request failed' });
    });
    req.end();
  });
}

module.exports = { checkSite };