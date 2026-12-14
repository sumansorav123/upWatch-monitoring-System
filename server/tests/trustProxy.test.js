const { parseTrustProxy } = require('../config/trustProxy');

describe('TRUST_PROXY configuration', () => {
  test.each([
    [undefined, false],
    ['', false],
    ['false', false],
    ['FALSE', false],
    ['0', 0],
    ['1', 1],
    ['2', 2],
  ])('parses %p as %p', (value, expected) => {
    expect(parseTrustProxy(value)).toBe(expected);
  });

  test.each(['true', '1.5', '-1', 'loopback', '10.0.0.1', '9007199254740992'])(
    'rejects unsupported setting %p',
    (value) => {
      expect(() => parseTrustProxy(value)).toThrow(/TRUST_PROXY/);
    }
  );
});
