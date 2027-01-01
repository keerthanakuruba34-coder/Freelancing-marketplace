const app = require('../backend/server');
const { connectDB } = require('../backend/config/db');

/**
 * Vercel Serverless Function entry point for all /api/* routes.
 * Reuses the cached Mongoose connection across warm invocations.
 */
module.exports = async (req, res) => {
  try {
    await connectDB();
    return app(req, res);
  } catch (err) {
    console.error('[Vercel API] Database connection error:', err.message);
    return res.status(500).json({
      success: false,
      message: 'Database connection failed. Check MONGODB_URI environment variable.',
    });
  }
};
