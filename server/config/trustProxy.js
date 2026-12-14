function parseTrustProxy(value) {
  if (value === undefined || value.trim() === '') {
    return false;
  }

  const setting = value.trim().toLowerCase();
  if (setting === 'false') {
    return false;
  }

  if (!/^\d+$/.test(setting)) {
    throw new Error('TRUST_PROXY must be "false" or a non-negative integer hop count');
  }

  const hops = Number(setting);
  if (!Number.isSafeInteger(hops)) {
    throw new Error('TRUST_PROXY must be "false" or a non-negative integer hop count');
  }

  return hops;
}

module.exports = { parseTrustProxy };
