/**
 * Monitor unit + integration tests.
 * - decideTransition: two-consecutive-failures rule (pure, no DB)
 * - checkAndRecord: history written, incident lifecycle on status change only
 * Runs against an in-memory MongoDB.
 */
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer;
let Website;
let MonitorHistory;
let Incident;
let decideTransition;
let checkAndRecord;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  Website = require('../models/Website');
  MonitorHistory = require('../models/MonitorHistory');
  Incident = require('../models/Incident');
  ({ decideTransition, checkAndRecord } = require('../utils/monitorJob'));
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
