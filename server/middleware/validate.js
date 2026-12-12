/**
 * Light input validation helpers (no extra dependency).
 * Handlers call these and return { error } on failure using the plan's
 * consistent error format: { error: string, statusCode: number }.
 */
function isEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function isNonEmptyString(v, maxLen = 500) {
  return typeof v === 'string' && v.trim().length > 0 && v.trim().length <= maxLen;
}

module.exports = { isEmail, isNonEmptyString };