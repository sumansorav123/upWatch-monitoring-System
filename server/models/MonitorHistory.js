const mongoose = require('mongoose');

const monitorHistorySchema = new mongoose.Schema(
  {
    websiteId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Website',
      required: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['up', 'down'],
      required: true,
    },
    httpStatusCode: {
      type: Number,
      default: null,
    },
    responseTime: {
      type: Number,
      default: null,
    },
    error: {
      type: String,
      default: null,
    },
    checkedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Indexes (beginner, minimal):
// - Per-website history newest-first (detail page, uptime calc)
// - Per-user queries (dashboard stats/notifications)
// - 30-day TTL retention: expireAfterSeconds = 30 * 24 * 60 * 60 = 2592000.
//   MongoDB's TTL monitor deletes expired docs automatically (~every 60 s),
//   bounding storage regardless of website count. checkedAt is set once at
//   insert and never updated, so expiry is predictable. 24 h stats unaffected.
monitorHistorySchema.index({ websiteId: 1, checkedAt: -1 });
monitorHistorySchema.index({ userId: 1, checkedAt: -1 });
monitorHistorySchema.index({ checkedAt: 1 }, { expireAfterSeconds: 30 * 24 * 60 * 60 });

module.exports = mongoose.model('MonitorHistory', monitorHistorySchema);