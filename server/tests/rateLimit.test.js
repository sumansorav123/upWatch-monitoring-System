/**
 * Rate-limit tests — login/register capped at 10 attempts / 15 min / IP.
 * Uses a dedicated app instance so the limiter state does not leak into
 * the shared suites (each suite boots its own server module instance).
 */
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let app;
let mongoServer;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  process.env.CSRF_SECRET = process.env.CSRF_SECRET || 'test-csrf';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  app = require('../server');
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('auth rate limiting', () => {
  test('login attempts beyond the cap return 429 in the house error shape', async () => {
    let saw429 = false;
    // 12 failing attempts: the first 10 pass through to the credential
    // check (401), the rest must be throttled (429).
    for (let i = 0; i < 12; i++) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nobody@example.com', password: 'wrong-pass' });
      if (res.status === 429) {
        saw429 = true;
        expect(res.body.statusCode).toBe(429);
        expect(typeof res.body.error).toBe('string');
        break;
      }
      expect([400, 401]).toContain(res.status);
    }
    expect(saw429).toBe(true);
  });

  test('register is also limited (same bucket behavior)', async () => {
    let saw429 = false;
    for (let i = 0; i < 12; i++) {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ username: `rluser${i}`, email: `rl${i}@example.com`, password: 'secret1' });
      if (res.status === 429) { saw429 = true; break; }
    }
    expect(saw429).toBe(true);
  });
});
