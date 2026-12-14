require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const path = require('path');
const fs = require('fs');

const { connectDB } = require('./config/db');
const { parseTrustProxy } = require('./config/trustProxy');
const { authMiddleware, csrfMiddleware } = require('./middleware/authMiddleware');
const ssrfMiddleware = require('./middleware/ssrfMiddleware');
const authRoutes = require('./routes/auth');
const websiteRoutes = require('./routes/websites');
const monitorRoutes = require('./routes/monitor');
const { startMonitorScheduler } = require('./utils/monitorJob');

const app = express();
const PORT = process.env.PORT || 5000;

// Only trust the explicitly configured proxy hop count; never trust all forwarded headers.
app.set('trust proxy', parseTrustProxy(process.env.TRUST_PROXY));

// CORS: restrict to configured frontend origin; credentials required for cookies
const allowedOrigin = process.env.CORS_ORIGIN || 'http://localhost:5173';
app.use(cors({
  origin: allowedOrigin,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
}));

app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));

// Health check (safe GET — no auth required)
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'upwatch-server' });
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/websites', authMiddleware, websiteRoutes);
app.use('/api/monitor', authMiddleware, monitorRoutes);

// Single-origin production hosting (decision 7): when the client has been
// built (client/dist exists), Express serves the SPA on the same origin as
// the API, so cookies are same-site and no CORS dance is needed. In dev the
// Vite proxy handles /api instead and this block is skipped.
const clientDist = path.join(__dirname, '..', 'client', 'dist');
const hasClientBuild = fs.existsSync(path.join(clientDist, 'index.html'));
if (hasClientBuild) {
  app.use(express.static(clientDist));
  // SPA fallback: non-API, non-health routes serve the app shell
  // (client-side routing takes over from /). API 404s stay JSON above.
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path === '/health') return next();
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// 404
app.use((_req, res) => {
  res.status(404).json({ error: 'Not found', statusCode: 404 });
});

// Error handler — generic messages to client, detailed errors server-side only
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.statusCode || 500;
  res.status(status).json({
    error: err.message || 'Internal server error',
    statusCode: status,
  });
});

async function start() {
  await connectDB();
  app.listen(PORT, () => {
    console.log(`UpWatch server listening on http://localhost:${PORT}`);
    // Start monitoring scheduler (60-second interval) once the server is up
    startMonitorScheduler();
  });
}

// Only auto-start when run directly (not when required by tests).
if (require.main === module) {
  start().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = app;