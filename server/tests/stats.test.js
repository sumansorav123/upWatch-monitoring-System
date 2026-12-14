/**
 * Dashboard stats accuracy tests.
 * Seeds known MonitorHistory documents and verifies:
 * - uptime % = upChecks / totalChecks * 100 (2-decimal rounding)
 * - avg response time = mean over up checks only
 * - checks outside the 24 h window are excluded
 * Runs against an in-memory MongoDB.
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

describe('dashboard stats accuracy', () => {
  test('uptime % and avg response time computed correctly from history', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({ username: 'statsuser', email: 'stats@example.com', password: 'secret1' }).expect(201);
    const login = await agent.post('/api/auth/login').send({ email: 'stats@example.com', password: 'secret1' }).expect(200);
    const csrf = login.body.csrfToken;

    const created = await agent
      .post('/api/websites')
      .set('X-CSRF-Token', csrf)
      .send({ name: 'StatsSite', url: 'https://example.com/' })
      .expect(201);
    const websiteId = created.body.website.id;
    const userId = created.body.website.userId;

    const MonitorHistory = require('../models/MonitorHistory');
    const now = Date.now();
    const seed = [
      // 3 up checks in last 24 h: 100ms, 200ms, 300ms → avg 200
      { status: 'up', responseTime: 100, checkedAt: new Date(now - 60_000) },
      { status: 'up', responseTime: 200, checkedAt: new Date(now - 120_000) },
      { status: 'up', responseTime: 300, checkedAt: new Date(now - 180_000) },
      // 1 down check in last 24 h → uptime 3/4 = 75%
      { status: 'down', responseTime: null, checkedAt: new Date(now - 240_000) },
      // 1 up check 25 h ago → excluded from 24 h window
      { status: 'up', responseTime: 9999, checkedAt: new Date(now - 25 * 60 * 60 * 1000) },
    ];
    for (const s of seed) {
      await MonitorHistory.create({ websiteId, userId, ...s });
    }

    const res = await agent.get('/api/monitor/stats').expect(200);
    const site = res.body.stats.find((x) => x.id === websiteId);
    expect(site).toBeDefined();
    expect(site.checks24h).toBe(4);
    expect(site.upChecks24h).toBe(3);
    expect(site.uptimePercentage24h).toBe(75);
    expect(site.avgResponseTime24h).toBe(200);
  });

  test('history endpoint returns points oldest→newest for owner', async () => {
    const agent = request.agent(app);
    const login = await agent.post('/api/auth/login').send({ email: 'stats@example.com', password: 'secret1' }).expect(200);
    expect(login.body.csrfToken).toBeDefined();
    const list = await agent.get('/api/websites').expect(200);
    const websiteId = list.body.websites[0].id;
    const res = await agent.get(`/api/monitor/history/${websiteId}`).expect(200);
    expect(res.body.websiteId).toBe(websiteId);
    expect(res.body.points.length).toBeGreaterThanOrEqual(4);
    // Sorted ascending: each checkedAt >= previous
    for (let i = 1; i < res.body.points.length; i++) {
      expect(new Date(res.body.points[i].checkedAt) >= new Date(res.body.points[i - 1].checkedAt)).toBe(true);
    }
  });

  test('history for another user website → 404', async () => {
    const agentB = request.agent(app);
    await agentB.post('/api/auth/register').send({ username: 'otherstats', email: 'other@example.com', password: 'secret1' }).expect(201);
    // Get user A's website id via a fresh login as A
    const agentA = request.agent(app);
    await agentA.post('/api/auth/login').send({ email: 'stats@example.com', password: 'secret1' }).expect(200);
    const list = await agentA.get('/api/websites').expect(200);
    const websiteId = list.body.websites[0].id;
    await agentB.get(`/api/monitor/history/${websiteId}`).expect(404);
  });
});
