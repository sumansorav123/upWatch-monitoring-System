/** Display helpers for uptime percentage and response time. */

export function formatUptime(value) {
  if (value === null || value === undefined) return '—';
  return `${Number(value).toFixed(2)}%`;
}

export function formatMs(value) {
  if (value === null || value === undefined) return '—';
  return `${value} ms`;
}

export function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString();
}