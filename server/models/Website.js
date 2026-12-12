const mongoose = require('mongoose');

const websiteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    url: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    consecutiveFailures: {
      type: Number,
      default: 0,
    },
    lastStatus: {
      type: String,
      enum: ['up', 'down', 'null'],
      default: 'null',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Owner-scoped list/stats queries — every dashboard read filters by userId.
websiteSchema.index({ userId: 1 });

module.exports = mongoose.model('Website', websiteSchema);