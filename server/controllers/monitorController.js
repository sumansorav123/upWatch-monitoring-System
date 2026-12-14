const Website = require('../models/Website');
const MonitorHistory = require('../models/MonitorHistory');
const Incident = require('../models/Incident');

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * GET /api/monitor/stats — uptime % + avg response time per website
 * for the current user (last 24 h), computed from MonitorHistory.
 * Also returns the current declared status + open incident, if any.
 */
async function stats(req, res, next) {
  try {
    const since = new Date(Date.now() - DAY_MS);
    const websites = await Website.find({ userId: req.user.userId }).sort({ createdAt: -1 });

    const result = [];
    for (const w of websites) {
      const hist = await MonitorHistory.find({
        websiteId: w._id,
        userId: req.user.userId,
        checkedAt: { $gte: since },
      }).select('status responseTime checkedAt');

      const total = hist.length;
      const upCount = hist.filter((h) => h.status === 'up').length;
      const upTimes = hist.filter((h) => h.status === 'up' && typeof h.responseTime === 'number').map((h) => h.responseTime);
      const avgResponseTime = upTimes.length ? Math.round(upTimes.reduce((a, b) => a + b, 0) / upTimes.length) : null;
      const uptimePercentage = total ? Math.round((upCount / total) * 10000) / 100 : null;

      const openIncident = await Incident.findOne({ websiteId: w._id, userId: req.user.userId, status: 'open' })
        .sort({ startedAt: -1 });

      result.push({
        id: w._id.toString(),
        name: w.name,
        url: w.url,
        isActive: w.isActive,
        lastStatus: w.lastStatus,
        consecutiveFailures: w.consecutiveFailures,
        uptimePercentage24h: uptimePercentage,
        avgResponseTime24h: avgResponseTime,
        checks24h: total,
        upChecks24h: upCount,
        openIncident: openIncident
          ? { id: openIncident._id.toString(), startedAt: openIncident.startedAt }
          : null,
      });
    }

    res.json({ stats: result });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/monitor/notifications — recent outage/recovery events for the
 * current user. Incidents are created only on actual status change, so
 * this list contains only real transitions (no duplicates). Open incidents
 * appear as "outage"; resolved ones as "recovery".
 */
async function notifications(req, res, next) {
  try {
    const limit = Math.min(parseInt(req.query.limit, 10) || 20, 100);
    const incidents = await Incident.find({ userId: req.user.userId })
      .sort({ startedAt: -1 })
      .limit(limit);

    const items = [];
    for (const inc of incidents) {
      const site = await Website.findOne({ _id: inc.websiteId, userId: req.user.userId }).select('name url');
      const siteName = site ? site.name : 'Unknown website';
      const siteUrl = site ? site.url : null;
      items.push({
        id: inc._id.toString(),
        websiteId: inc.websiteId.toString(),
        websiteName: siteName,
        websiteUrl: siteUrl,
        type: 'outage',
        startedAt: inc.startedAt,
        resolvedAt: inc.resolvedAt,
        status: inc.status,
        message: `${siteName} is down`,
      });
      if (inc.status === 'resolved' && inc.resolvedAt) {
        items.push({
          id: `${inc._id.toString()}-recovery`,
          websiteId: inc.websiteId.toString(),
          websiteName: siteName,
          websiteUrl: siteUrl,
          type: 'recovery',
          startedAt: inc.startedAt,
          resolvedAt: inc.resolvedAt,
          status: inc.status,
          message: `${siteName} recovered`,
        });
      }
    }
    // Newest first by the time the event happened
    items.sort((a, b) => {
      const ta = a.type === 'recovery' ? a.resolvedAt : a.startedAt;
      const tb = b.type === 'recovery' ? b.resolvedAt : b.startedAt;
      return new Date(tb) - new Date(ta);
    });
    res.json({ notifications: items.slice(0, limit) });
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/monitor/history/:websiteId — history points for a website
 * (owner only). Optional ?since=<ISO date> (defaults to last 24 h).
 */
async function history(req, res, next) {
  try {
    const website = await Website.findOne({ _id: req.params.websiteId, userId: req.user.userId });
    if (!website) {
      return res.status(404).json({ error: 'Website not found', statusCode: 404 });
    }
    const since = req.query.since ? new Date(req.query.since) : new Date(Date.now() - DAY_MS);
    if (Number.isNaN(since.getTime())) {
      return res.status(400).json({ error: 'Invalid since date', statusCode: 400 });
    }
    const points = await MonitorHistory.find({
      websiteId: website._id,
      userId: req.user.userId,
      checkedAt: { $gte: since },
    }).sort({ checkedAt: 1 }).limit(2000);

    res.json({
      websiteId: website._id.toString(),
      points: points.map((p) => ({
        status: p.status,
        httpStatusCode: p.httpStatusCode ?? null,
        responseTime: p.responseTime,
        error: p.error,
        checkedAt: p.checkedAt,
      })),
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { stats, notifications, history };