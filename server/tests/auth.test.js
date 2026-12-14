/**
 * Auth tests — register/login/logout/me with HttpOnly cookie + CSRF.
 * Runs against an in-memory MongoDB (mongodb-memory-server) — no Atlas needed.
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
}, 180000);

afterAll(async () => {
  try {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  } finally {
    if (mongoServer) await mongoServer.stop();
  }
});

describe('auth', () => {
  test('register creates user, sets HttpOnly cookie and CSRF token', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice', email: 'alice@example.com', password: 'secret1' })
      .expect(201);
    expect(res.body.user.email).toBe('alice@example.com');
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.csrfToken).toMatch(/^[a-f0-9]{64}$/);
    const setCookie = res.headers['set-cookie'] || [];
    expect(setCookie.some((c) => c.startsWith('token=') && c.includes('HttpOnly'))).toBe(true);
  });

  test('duplicate email rejected', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ username: 'alice2', email: 'alice@example.com', password: 'secret1' })
      .expect(400);
  });

  test('register validates input', async () => {
    await request(app).post('/api/auth/register').send({ username: 'x', email: 'not-an-email', password: 'short' }).expect(400);
  });

  test('login with wrong password → 401', async () => {
    await request(app)
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'wrong-pass' })
      .expect(401);
  });

  test('login → GET /me with cookie → 200', async () => {
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'secret1' })
      .expect(200);
    expect(login.body.csrfToken).toMatch(/^[a-f0-9]{64}$/);
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.email).toBe('alice@example.com');
  });

  test('GET /me without cookie → 401', async () => {
    await request(app).get('/api/auth/me').expect(401);
  });

  test('PATCH /me updates username and password (minimal profile)', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({ username: 'profiler', email: 'profiler@example.com', password: 'secret1' }).expect(201);
    const login = await agent.post('/api/auth/login').send({ email: 'profiler@example.com', password: 'secret1' }).expect(200);
    const csrfToken = login.body.csrfToken;

    // Without CSRF → 403
    await agent.patch('/api/auth/me').send({ username: 'profiler2' }).expect(403);

    // Username change → reflected in /me
    const changed = await agent
      .patch('/api/auth/me')
      .set('X-CSRF-Token', csrfToken)
      .send({ username: 'profiler2' })
      .expect(200);
    expect(changed.body.user.username).toBe('profiler2');
    const me = await agent.get('/api/auth/me').expect(200);
    expect(me.body.user.username).toBe('profiler2');

    // Duplicate username (taken by another account; use a fresh registration attempt guard)
    await agent
      .patch('/api/auth/me')
      .set('X-CSRF-Token', csrfToken)
      .send({ username: 'alice' })
      .expect(400);

    // Short password rejected
    await agent
      .patch('/api/auth/me')
      .set('X-CSRF-Token', csrfToken)
      .send({ password: 'short' })
      .expect(400);

    // Password change: old password fails, new one works
    await agent
      .patch('/api/auth/me')
      .set('X-CSRF-Token', csrfToken)
      .send({ password: 'new-secret-2' })
      .expect(200);
    await request(app).post('/api/auth/login').send({ email: 'profiler@example.com', password: 'secret1' }).expect(401);
    await request(app).post('/api/auth/login').send({ email: 'profiler@example.com', password: 'new-secret-2' }).expect(200);
  });

  test('PATCH /me without auth → 401', async () => {
    await request(app).patch('/api/auth/me').send({ username: 'nope' }).expect(401);
  });

  test('logout requires CSRF and clears cookie', async () => {
    const agent = request.agent(app);
    const login = await agent
      .post('/api/auth/login')
      .send({ email: 'alice@example.com', password: 'secret1' })
      .expect(200);
    const csrfToken = login.body.csrfToken;
    // Without CSRF header → 403
    await agent.post('/api/auth/logout').expect(403);
    // With CSRF header → 200 and cookie cleared
    const res = await agent.post('/api/auth/logout').set('X-CSRF-Token', csrfToken).expect(200);
    expect(res.body.ok).toBe(true);
    // Me should now fail (cookie cleared)
    await agent.get('/api/auth/me').expect(401);
  });
});
