const dns = require('dns').promises;
const ipaddr = require('ipaddr.js');

/**
 * SSRF protection (full implementation, plan §8).
 *
 * Layered checks:
 * 1. Scheme allowlist (http/https only)
 * 2. Port allowlist (80/443 only)
 * 3. Private / reserved / loopback / link-local blocklist (incl. cloud metadata)
 * 4. DNS rebinding guard: resolve → validate EVERY address → pin the connection
 *    to the validated IP via custom `lookup`, keeping the original hostname
 *    for the Host header and TLS SNI/cert verification. The connection is
 *    opened against the pinned IP, never a bare hostname, so there is no
 *    rebinding window between validation and connection.
 *
 * Note: IP pinning is performed by `checkSite.js`; this module provides the
 * pure validators and `resolveAndValidate()` used by both the write-time
 * middleware and the monitor.
 */
const ALLOWED_SCHEMES = new Set(['http:', 'https:']);
const ALLOWED_PORTS = new Set(['80', '443', '']);

// Cloud metadata endpoint and link-local ranges that must never be reachable.
const BLOCKED_IPS = new Set(['169.254.169.254']);

function parseUrl(rawUrl) {
  try {
    return new URL(String(rawUrl));
  } catch (_err) {
    return null;
  }
}

function isAllowedScheme(u) {
  return ALLOWED_SCHEMES.has(u.protocol);
}

function isAllowedPort(u) {
  return ALLOWED_PORTS.has(u.port || '');
}

/**
 * Pure shape validation (no DNS). Checks scheme, port, and hostname syntax.
 * Does NOT check whether the host resolves to a private IP — use
 * resolveAndValidate() for the full check.
 */
function isAllowedUrl(rawUrl) {
  const u = parseUrl(rawUrl);
  if (!u) return false;
  if (!isAllowedScheme(u)) return false;
  if (!isAllowedPort(u)) return false;
  if (!u.hostname) return false;
  // Block obvious localhost aliases at the shape level too.
  const host = u.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.localhost')) return false;
  return true;
}

/**
 * Validate a single IP address against private/reserved ranges.
 * Uses ipaddr.js so IPv4-mapped IPv6 and special ranges are handled correctly.
 */
function isBlockedIp(ip) {
  if (BLOCKED_IPS.has(ip)) return true;
  let parsed;
  try {
    parsed = ipaddr.parse(ip);
  } catch (_err) {
    return true; // unparsable → block
  }
  // IPv4-mapped IPv6 (::ffff:127.0.0.1) → check the embedded IPv4.
  if (parsed.kind() === 'ipv6' && parsed.isIPv4MappedAddress()) {
    parsed = parsed.toIPv4Address();
  }
  const range = parsed.range();
  // 'private' covers RFC1918, loopback, unspecified and more;
  // 'linkLocal' covers 169.254/16; 'reserved' covers 240/4 etc.
  return ['private', 'loopback', 'linkLocal', 'reserved', 'multicast', 'unspecified'].includes(range);
}

/**
 * Resolve a hostname and validate every returned address.
 * Returns { addresses: [{address, family}] } on success, or null if any
 * address is blocked / resolution fails.
 * The returned addresses are the pinned set used by checkSite.js.
 */
async function resolveAndValidate(hostname) {
  let records;
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch (_err) {
    return null;
  }
  if (!records || records.length === 0) return null;
  for (const r of records) {
    if (isBlockedIp(r.address)) return null;
  }
  return { addresses: records };
}

module.exports = { isAllowedUrl, isBlockedIp, resolveAndValidate };