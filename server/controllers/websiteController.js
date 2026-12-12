const Website = require('../models/Website');
const MonitorHistory = require('../models/MonitorHistory');
const Incident = require('../models/Incident');
const { isNonEmptyString } = require('../middleware/validate');

function publicWebsite(w) {
  return {
    id: w._id.toString(),
    userId: w.userId.toString(),
    name: w.name,
    url: w.url,
    isActive: w.isActive,
    consecutiveFailures: w.consecutiveFailures,
    lastStatus: w.lastStatus,
    createdAt: w.createdAt,
  };
}

// POST /api/websites — create (SSRF-validated by middleware before this)
async function create(req, res, next) {
  try {
    const { name, url } = req.body || {};
    if (!isNonEmptyString(name, 100)) {
      return res.status(400).json({ error: 'name is required (max 100 chars)', statusCode: 400 });
    }
    if (!isNonEmptyString(url, 1000)) {
      return res.status(400).json({ error: 'url is required', statusCode: 400 });
    }
    const website = await Website.create({
      userId: req.user.userId,
      name: name.trim(),
      url: url.trim(),
      isActive: true,
      consecutiveFailures: 0,
      lastStatus: 'null',
    });
    res.status(201).json({ website: publicWebsite(website) });
  } catch (err) {
    next(err);
  }
}

// GET /api/websites — list current user's websites
async function list(req, res, next) {
  try {
    const websites = await Website.find({ userId: req.user.userId }).sort({ createdAt: -1 });
    res.json({ websites: websites.map(publicWebsite) });
  } catch (err) {
    next(err);
  }
}

// GET /api/websites/:id — one website (owner only) + recent history
async function getOne(req, res, next) {
  try {
    const website = await Website.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!website) {
      return res.status(404).json({ error: 'Website not found', statusCode: 404 });
    }
    const history = await MonitorHistory.find({ websiteId: website._id, userId: req.user.userId })
      .sort({ checkedAt: -1 })
      .limit(50);
    res.json({ website: publicWebsite(website), history });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/websites/:id — owner only; cascades history + incidents
async function remove(req, res, next) {
  try {
    const website = await Website.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!website) {
      return res.status(404).json({ error: 'Website not found', statusCode: 404 });
    }
    await MonitorHistory.deleteMany({ websiteId: website._id, userId: req.user.userId });
    await Incident.deleteMany({ websiteId: website._id, userId: req.user.userId });
    await website.deleteOne();
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/websites/:id — toggle isActive / rename / change URL (owner only).
// SSRF middleware runs only when a url is present (it skips otherwise), so
// URL changes get the same shape+DNS validation as creation.
async function update(req, res, next) {
  try {
    const website = await Website.findOne({ _id: req.params.id, userId: req.user.userId });
    if (!website) {
      return res.status(404).json({ error: 'Website not found', statusCode: 404 });
    }
    const { name, url, isActive } = req.body || {};
    if (name !== undefined) {
      if (!isNonEmptyString(name, 100)) {
        return res.status(400).json({ error: 'name must be 1–100 chars', statusCode: 400 });
      }
      website.name = name.trim();
    }
    if (url !== undefined) {
      if (!isNonEmptyString(url, 1000)) {
        return res.status(400).json({ error: 'url must be 1–1000 chars', statusCode: 400 });
      }
      website.url = url.trim();
    }
    if (isActive !== undefined) {
      if (typeof isActive !== 'boolean') {
        return res.status(400).json({ error: 'isActive must be a boolean', statusCode: 400 });
      }
      website.isActive = isActive;
    }
    await website.save();
    res.json({ website: publicWebsite(website) });
  } catch (err) {
    next(err);
  }
}

module.exports = { create, list, getOne, remove, update };