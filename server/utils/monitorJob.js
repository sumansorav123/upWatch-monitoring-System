/**
 * Monitoring scheduler — 60-second polling loop. Full implementation
 * (bounded concurrency, two-consecutive-failure rule, IP-pinned checks,
 * incident lifecycle) lands in Phase 4/5. This stub ensures the server
 * skeleton is self-consistent.
 */
function startMonitorScheduler() {
  console.log('Monitoring scheduler (stub — full implementation in Phase 4)');
}

module.exports = { startMonitorScheduler };