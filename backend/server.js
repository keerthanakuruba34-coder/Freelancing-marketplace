const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const { seedDatabase } = require('./utils/seed');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const projectRoutes = require('./routes/projectRoutes');
const proposalRoutes = require('./routes/proposalRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminRoutes = require('./routes/adminRoutes');

const app = express();

// Security & middleware
app.use(helmet());
const allowedOrigins = [
  config.clientUrl,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin/non-browser requests and configured origins (plus Vercel previews)
      if (!origin || allowedOrigins.includes(origin) || /\.vercel\.app$/.test(origin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

if (config.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

// Gentle rate limiting on auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again later.',
  },
});

// Health check
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'SkillConnect API',
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

// Ensure MongoDB is connected on serverless invocations (reuses cached connection)
async function ensureDatabase(_req, res, next) {
  try {
    await connectDB();
    return next();
  } catch (err) {
    console.error('[API] Database connection failed:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Database connection failed. Please verify MONGODB_URI.',
    });
  }
}

// Mount REST API routes
app.use('/api/auth', ensureDatabase, authLimiter, authRoutes);
app.use('/api/users', ensureDatabase, userRoutes);
app.use('/api/projects', ensureDatabase, projectRoutes);
app.use('/api/proposals', ensureDatabase, proposalRoutes);
app.use('/api/reviews', ensureDatabase, reviewRoutes);
app.use('/api/admin', ensureDatabase, adminRoutes);

// 404 & centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

async function startServer() {
  try {
    const dbInfo = await connectDB();
    // Auto-seed only when running an ephemeral in-memory dev DB or explicitly requested
    if (dbInfo.inMemory || String(process.env.SEED_ON_EMPTY || '').toLowerCase() === 'true') {
      await seedDatabase();
    }

    const server = app.listen(config.port, () => {
      console.log(`[API] SkillConnect server listening on http://localhost:${config.port}`);
    });

    const shutdown = async () => {
      console.log('\n[API] Shutting down gracefully...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[API] Failed to start server:', err.message);
    process.exit(1);
  }
}

if (require.main === module) {
  startServer();
}

module.exports = app;
