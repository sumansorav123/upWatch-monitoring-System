/**
 * SSRF protection helpers.
 * Phase 4 replaces the shape-only stub here with full validation:
 * - scheme allowlist (http/https only)
 * - port allowlist (80/443)
 * - private/reserved IP blocklist (RFC1918, loopback, link-local, metadata)
 * - DNS rebinding guard: resolve → validate → pin via custom `lookup`
 * Full implementation and unit tests land in Phase 3/4, not in this skeleton.
 */
const ALLOWED_SCHEMES = ['http:', 'https:'];
const ALLOWED_PORTS = ['80', '443', ''];

/**
 * Validate URL shape only (scheme + port). DNS resolution and IP range
 * checks are deferred to the monitor's pinned-IP path (Phase 4).
 */
function isAllowedUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (!ALLOWED_SCHEMES.includes(u.protocol)) return false;
    if (u.port && !ALLOWED_PORTS.includes(u.port)) return false;
    return true;
  } catch (_err) {
    return false;
  }
}

module.exports = { isAllowedUrl };