/**
 * Monitor unit + integration tests.
 * - decideTransition: two-consecutive-failures rule (pure, no DB)
 * - checkAndRecord: history written, incident lifecycle on status change only
 * Runs against an in-memory MongoDB.
 */
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

let app;
let mongoServer;
let Website;
let MonitorHistory;
let Incident;
let decideTransition;
let checkAndRecord;

beforeAll(async () => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';
  process.env.CSRF_SECRET = process.env.CSRF_SECRET || 'test-csrf';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  Website = require('../models/Website');
  MonitorHistory = require('../models/MonitorHistory');
  Incident = require('../models/Incident');
  ({ decideTransition, checkAndRecord } = require('../utils/monitorJob'));
  app = require('../server');
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('decideTransition (two consecutive failures rule)', () => {
  test('single failure does NOT declare down', () => {
    const r = decideTransition({ lastStatus: 'up', consecutiveFailures: 0 }, false);
    expect(r.newStatus).toBe('up');
    expect(r.newConsecutiveFailures).toBe(1);
    expect(r.transition).toBeNull();
  });

  test('two consecutive failures declare down → up->down transition', () => {
    const r = decideTransition({ lastStatus: 'up', consecutiveFailures: 1 }, false);
    expect(r.newStatus).toBe('down');
    expect(r.transition).toBe('up->down');
  });

  test('success resets failure counter and declares up', () => {
    const r = decideTransition({ lastStatus: 'up', consecutiveFailures: 1 }, true);
    expect(r.newStatus).toBe('up');
    expect(r.newConsecutiveFailures).toBe(0);
    expect(r.transition).toBeNull();
  });

  test('recovery down->up', () => {
    const r = decideTransition({ lastStatus: 'down', consecutiveFailures: 2 }, true);
    expect(r.newStatus).toBe('up');
    expect(r.transition).toBe('down->up');
  });

  test('staying down repeatedly → no new transition (no duplicate incidents)', () => {
    const r = decideTransition({ lastStatus: 'down', consecutiveFailures: 3 }, false);
    expect(r.newStatus).toBe('down');
    expect(r.transition).toBeNull();
  });

  test('first check success establishes up silently', () => {
    const r = decideTransition({ lastStatus: 'null', consecutiveFailures: 0 }, true);
    expect(r.newStatus).toBe('up');
    expect(r.transition).toBeNull();
  });
});

describe('checkAndRecord integration (real HTTP to example.com)', () => {
  test(
    'writes history, establishes up status',
    async () => {
      const userId = new mongoose.Types.ObjectId();
      const w = await Website.create({
        userId,
        name: 'Example',
        url: 'https://example.com/',
        isActive: true,
        lastStatus: 'null',
        consecutiveFailures: 0,
      });
      const { result, transition } = await checkAndRecord(w);
      expect(result.ok).toBe(true);
      expect(result.responseTime).toBeGreaterThan(0);
      const hist = await MonitorHistory.find({ websiteId: w._id });
      expect(hist.length).toBe(1);
      expect(hist[0].status).toBe('up');
      expect(hist[0].responseTime).toBeGreaterThan(0);
      expect(hist[0].userId.toString()).toBe(userId.toString());
      const saved = await Website.findById(w._id);
      expect(saved.lastStatus).toBe('up');
      expect(saved.consecutiveFailures).toBe(0);
    },
    30000
  );

  test(
    'unreachable host records down check but single failure does not open incident',
    async () => {
      const userId = new mongoose.Types.ObjectId();
      const w = await Website.create({
        userId,
        name: 'BadHost',
        url: 'https://this-host-does-not-exist-12345.example/',
        isActive: true,
        lastStatus: 'up',
        consecutiveFailures: 0,
      });
      const { result, transition } = await checkAndRecord(w);
      expect(result.ok).toBe(false);
      expect(transition).toBeNull(); // only 1 consecutive failure
      const hist = await MonitorHistory.find({ websiteId: w._id });
      expect(hist.length).toBe(1);
      expect(hist[0].status).toBe('down');
      // No incident opened on first failure
      const incidents = await Incident.find({ websiteId: w._id });
      expect(incidents.length).toBe(0);
      const saved = await Website.findById(w._id);
      expect(saved.lastStatus).toBe('up'); // still declared up
      expect(saved.consecutiveFailures).toBe(1);
    },
    30000
  );
});

describe('incident lifecycle + notifications (status change only)', () => {
  let userId;
  let websiteId;

  beforeAll(async () => {
    // Seed a real user + website owned by them, and drive two failures
    // against an unresolvable host through checkAndRecord (no fake data —
    // real checks, real DNS failure).
    const User = require('../models/User');
    const u = await User.create({ username: 'owner1', email: 'owner1@example.com', password: 'hash' });
    userId = u._id;
    const w = await Website.create({
      userId,
      name: 'BadSite',
      url: 'https://this-host-does-not-exist-67890.example/',
      isActive: true,
      lastStatus: 'up',
      consecutiveFailures: 0,
    });
    websiteId = w._id;
    await checkAndRecord(w); // failure #1 — no incident
    const after1 = await Website.findById(w._id);
    await checkAndRecord(after1); // failure #2 — incident opens
  }, 60000);

  test('exactly one incident opened after 2 consecutive failures', async () => {
    const incidents = await Incident.find({ websiteId });
    expect(incidents.length).toBe(1);
    expect(incidents[0].status).toBe('open');
    expect(incidents[0].resolvedAt).toBeNull();
  });

  test('third consecutive failure does not open a duplicate incident', async () => {
    const w = await Website.findById(websiteId);
    await checkAndRecord(w); // failure #3
    const incidents = await Incident.find({ websiteId });
    expect(incidents.length).toBe(1);
  }, 30000);

  test('stats endpoint reports uptime 0% and down status for the site', async () => {
    // Log in as owner1 via JWT cookie minted directly (seeded user has no real password)
    const jwt = require('jsonwebtoken');
    const token = jwt.sign({ userId: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const res = await request(app)
      .get('/api/monitor/stats')
      .set('Cookie', `token=${token}`)
      .expect(200);
    const site = res.body.stats.find((s) => s.name === 'BadSite');
    expect(site).toBeDefined();
    expect(site.lastStatus).toBe('down');
    expect(site.uptimePercentage24h).toBe(0);
    expect(site.openIncident).not.toBeNull();
  });

  test('notifications endpoint lists the outage exactly once', async () => {
    const jwt = require('jsonwebtoken');
    const token = jwt.sign({ userId: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const res = await request(app)
      .get('/api/monitor/notifications')
      .set('Cookie', `token=${token}`)
      .expect(200);
    const outages = res.body.notifications.filter((n) => n.type === 'outage' && n.websiteId === websiteId.toString());
    expect(outages.length).toBe(1);
  });

  test('other user sees none of these notifications/stats (isolation)', async () => {
    const jwt = require('jsonwebtoken');
    const otherId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ userId: otherId.toString() }, process.env.JWT_SECRET, { expiresIn: '7d' });
    const notif = await request(app).get('/api/monitor/notifications').set('Cookie', `token=${token}`).expect(200);
    expect(notif.body.notifications.length).toBe(0);
    const stats = await request(app).get('/api/monitor/stats').set('Cookie', `token=${token}`).expect(200);
    expect(stats.body.stats.length).toBe(0);
  });
});
