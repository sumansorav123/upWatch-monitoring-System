/**
 * Website CRUD + ownership + SSRF tests.
 * Runs against an in-memory MongoDB.
 */
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let app;
let mongoServer;

async function loginAgent(email, username) {
  const agent = request.agent(app);
  await agent.post('/api/auth/register').send({ username, email, password: 'secret1' }).expect(201);
  const login = await agent.post('/api/auth/login').send({ email, password: 'secret1' }).expect(200);
  return { agent, csrfToken: login.body.csrfToken };
}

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

describe('websites', () => {
  let a; // owner A
  let b; // owner B
  let websiteId;

  beforeAll(async () => {
    a = await loginAgent('a@example.com', 'userA');
    b = await loginAgent('b@example.com', 'userB');
  });

  test('owner can create a website (CSRF + SSRF pass for public URL)', async () => {
    const res = await a.agent
      .post('/api/websites')
      .set('X-CSRF-Token', a.csrfToken)
      .send({ name: 'Example', url: 'https://example.com/' })
      .expect(201);
    websiteId = res.body.website.id;
    expect(res.body.website.name).toBe('Example');
    expect(res.body.website.userId).toBeDefined();
  });

  test('create without CSRF token → 403', async () => {
    await a.agent.post('/api/websites').send({ name: 'X', url: 'https://example.com/' }).expect(403);
  });

  test('create with blocked scheme (file://) → 400', async () => {
    await a.agent
      .post('/api/websites')
      .set('X-CSRF-Token', a.csrfToken)
      .send({ name: 'Bad', url: 'file:///etc/passwd' })
      .expect(400);
  });

  test('create with localhost → 400 (SSRF)', async () => {
    await a.agent
      .post('/api/websites')
      .set('X-CSRF-Token', a.csrfToken)
      .send({ name: 'Local', url: 'http://localhost:5000/health' })
      .expect(400);
  });

  test('create with cloud metadata IP → 400 (SSRF)', async () => {
    await a.agent
      .post('/api/websites')
      .set('X-CSRF-Token', a.csrfToken)
      .send({ name: 'Meta', url: 'http://169.254.169.254/latest/meta-data/' })
      .expect(400);
  });

  test('create with private IP → 400 (SSRF)', async () => {
    await a.agent
      .post('/api/websites')
      .set('X-CSRF-Token', a.csrfToken)
      .send({ name: 'Priv', url: 'http://192.168.1.1/' })
      .expect(400);
  });

  test('create with non-standard port → 400 (SSRF)', async () => {
    await a.agent
      .post('/api/websites')
      .set('X-CSRF-Token', a.csrfToken)
      .send({ name: 'Port', url: 'https://example.com:8443/' })
      .expect(400);
  });

  test('list returns only owner websites', async () => {
    const res = await a.agent.get('/api/websites').expect(200);
    expect(res.body.websites.length).toBe(1);
    expect(res.body.websites[0].id).toBe(websiteId);
    const resB = await b.agent.get('/api/websites').expect(200);
    expect(resB.body.websites.length).toBe(0);
  });

  test('user B cannot read/delete user A website (404 isolation)', async () => {
    await b.agent.get(`/api/websites/${websiteId}`).expect(404);
    await b.agent.delete(`/api/websites/${websiteId}`).set('X-CSRF-Token', b.csrfToken).expect(404);
    await b.agent.patch(`/api/websites/${websiteId}`).set('X-CSRF-Token', b.csrfToken).send({ isActive: false }).expect(404);
  });

  test('owner can PATCH url (SSRF-validated), toggle/rename regressions pass', async () => {
    const created = await a.agent
      .post('/api/websites')
      .set('X-CSRF-Token', a.csrfToken)
      .send({ name: 'ToEdit', url: 'https://example.com/' })
      .expect(201);
    const editId = created.body.website.id;

    // URL change to another public URL — persisted
    const changed = await a.agent
      .patch(`/api/websites/${editId}`)
      .set('X-CSRF-Token', a.csrfToken)
      .send({ url: 'https://www.example.com/' })
      .expect(200);
    expect(changed.body.website.url).toBe('https://www.example.com/');

    // Blocked URL change — SSRF rejects
    await a.agent
      .patch(`/api/websites/${editId}`)
      .set('X-CSRF-Token', a.csrfToken)
      .send({ url: 'http://169.254.169.254/latest/meta-data/' })
      .expect(400);
    await a.agent
      .patch(`/api/websites/${editId}`)
      .set('X-CSRF-Token', a.csrfToken)
      .send({ url: 'http://localhost:5000/health' })
      .expect(400);

    // URL unchanged after rejected edits
    const after = await a.agent.get(`/api/websites/${editId}`).expect(200);
    expect(after.body.website.url).toBe('https://www.example.com/');

    // Name/toggle-only PATCH still works (SSRF skipped when no url)
    const toggled = await a.agent
      .patch(`/api/websites/${editId}`)
      .set('X-CSRF-Token', a.csrfToken)
      .send({ isActive: false, name: 'ToEdit Renamed' })
      .expect(200);
    expect(toggled.body.website.isActive).toBe(false);
    expect(toggled.body.website.name).toBe('ToEdit Renamed');

    // Non-owner cannot change URL
    await b.agent
      .patch(`/api/websites/${editId}`)
      .set('X-CSRF-Token', b.csrfToken)
      .send({ url: 'https://example.org/' })
      .expect(404);

    await a.agent.delete(`/api/websites/${editId}`).set('X-CSRF-Token', a.csrfToken).expect(200);
  });

  test('owner can toggle isActive and rename', async () => {
    const res = await a.agent
      .patch(`/api/websites/${websiteId}`)
      .set('X-CSRF-Token', a.csrfToken)
      .send({ isActive: false, name: 'Example Renamed' })
      .expect(200);
    expect(res.body.website.isActive).toBe(false);
    expect(res.body.website.name).toBe('Example Renamed');
    // restore
    await a.agent.patch(`/api/websites/${websiteId}`).set('X-CSRF-Token', a.csrfToken).send({ isActive: true }).expect(200);
  });

  test('owner can delete (with CSRF)', async () => {
    await a.agent.delete(`/api/websites/${websiteId}`).expect(403); // no CSRF
    await a.agent.delete(`/api/websites/${websiteId}`).set('X-CSRF-Token', a.csrfToken).expect(200);
    await a.agent.get(`/api/websites/${websiteId}`).expect(404);
  });
});
