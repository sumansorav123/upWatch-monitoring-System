const Website = require('../models/Website');
const MonitorHistory = require('../models/MonitorHistory');
const Incident = require('../models/Incident');
const { checkSite } = require('./checkSite');

const INTERVAL_MS = 60 * 1000; // exactly 60 seconds
const CONCURRENCY = 5; // bounded concurrency for monitoring checks

let timer = null;
let running = false; // overlap guard: never run two ticks at once

/**
 * Pure status-transition decision (unit-testable without DB/network).
 *
 * Down is declared only after TWO consecutive failed checks.
 * Incident/notification side effects are handled by the caller only
 * when the declared status actually changes:
 *   up → down : open incident + outage notification
 *   down → up : resolve incident + recovery notification
 *   no change : no incident, no notification (prevents duplicates)
 *
 * @param {object} website - current Website doc fields
 * @param {boolean} checkOk - result of the latest check
 * @returns {{ newStatus: 'up'|'down', newConsecutiveFailures: number, transition: 'up->down'|'down->up'|null }}
 */
function decideTransition(website, checkOk) {
  const current = website.lastStatus; // 'up' | 'down' | 'null'
  const consecutive = checkOk ? 0 : (website.consecutiveFailures || 0) + 1;

  let newStatus = current;
  if (checkOk) {
    newStatus = 'up';
  } else if (consecutive >= 2) {
    newStatus = 'down';
  }
  // If failed once and not yet declared down, keep previous declared status.

  let transition = null;
  if (current !== newStatus) {
    if (current === 'up' && newStatus === 'down') transition = 'up->down';
    else if (current === 'down' && newStatus === 'up') transition = 'down->up';
    else if (current === 'null') {
      // First valid declaration — establish status without an incident storm:
      // record 'up' silently; record 'down' as an outage (site never verified).
      if (newStatus === 'down') transition = 'up->down';
    }
  }

  return { newStatus, newConsecutiveFailures: consecutive, transition };
}

/**
 * Run one check for a website, persist history, update declared status,
 * and open/resolve incidents ONLY on actual status change.
 */
async function checkAndRecord(website) {
  const result = await checkSite(website.url);

  await MonitorHistory.create({
    websiteId: website._id,
    userId: website.userId,
    status: result.ok ? 'up' : 'down',
    httpStatusCode: result.httpStatusCode ?? null,
    responseTime: typeof result.responseTime === 'number' ? result.responseTime : null,
    error: result.ok ? null : result.error,
    checkedAt: new Date(),
  });

  const { newStatus, newConsecutiveFailures, transition } = decideTransition(website, result.ok);

  website.consecutiveFailures = newConsecutiveFailures;
  website.lastStatus = newStatus;

  if (transition === 'up->down') {
    // Open an incident only if none is already open (no duplicates).
    const open = await Incident.findOne({ websiteId: website._id, userId: website.userId, status: 'open' });
    if (!open) {
      await Incident.create({
        websiteId: website._id,
        userId: website.userId,
        startedAt: new Date(),
        resolvedAt: null,
        status: 'open',
      });
    }
  } else if (transition === 'down->up') {
    await Incident.updateMany(
      { websiteId: website._id, userId: website.userId, status: 'open' },
      { status: 'resolved', resolvedAt: new Date() }
    );
  }

  await website.save();
  return { result, transition };
}

/**
 * One scheduler tick: check every active website with bounded concurrency.
 * Overlapping ticks are refused via the `running` guard.
 */
async function tick() {
  if (running) return; // never overlap ticks
  running = true;
  try {
    const websites = await Website.find({ isActive: true });
    // Bounded concurrency queue (simple counter — no extra dependency)
    let index = 0;
    async function worker() {
      while (index < websites.length) {
        const w = websites[index++];
        try {
          await checkAndRecord(w);
        } catch (err) {
          console.error(`Monitor check failed for website ${w._id}:`, err.message);
        }
      }
    }
    const workers = Array.from({ length: Math.min(CONCURRENCY, websites.length || 1) }, () => worker());
    await Promise.all(workers);
  } finally {
    running = false;
  }
}

/**
 * Start the 60-second scheduler. Called once from server.js after listen.
 */
function startMonitorScheduler() {
  if (timer) return;
  timer = setInterval(tick, INTERVAL_MS);
  timer.unref && timer.unref();
  console.log('Monitoring scheduler started (60s interval, concurrency cap ' + CONCURRENCY + ')');
  // Run one tick shortly after boot so fresh sites get an initial status
  setTimeout(() => { tick().catch((e) => console.error('Initial monitor tick failed:', e)); }, 1000).unref?.();
}

function stopMonitorScheduler() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
}

module.exports = { startMonitorScheduler, stopMonitorScheduler, tick, decideTransition, checkAndRecord, INTERVAL_MS, CONCURRENCY };