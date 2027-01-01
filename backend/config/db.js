const mongoose = require('mongoose');
const config = require('./env');

let memoryServer = null;
let connectionPromise = null;

/**
 * Connects Mongoose to MongoDB.
 * Reuses an existing active/in-flight connection for serverless environments (e.g. Vercel).
 * Uses MONGODB_URI by default. In non-production mode, if USE_MEMORY_DB=true,
 * starts an in-memory MongoDB instance (real mongod binary via mongodb-memory-server)
 * so reviewers can test without installing MongoDB locally.
 */
async function connectDB() {
  mongoose.set('strictQuery', true);

  if (mongoose.connection.readyState === 1) {
    return { inMemory: Boolean(memoryServer), uri: config.mongoUri };
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  if (config.useMemoryDb && config.nodeEnv !== 'production') {
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create({
      instance: { dbName: 'skillconnect' },
    });
    const uri = memoryServer.getUri();
    await mongoose.connect(uri);
    console.log(`[DB] Connected to in-memory MongoDB instance (${uri})`);
    return { inMemory: true, uri };
  }

  connectionPromise = mongoose
    .connect(config.mongoUri, {
      serverSelectionTimeoutMS: 10000,
    })
    .then(() => {
      console.log(`[DB] Connected to MongoDB: ${mongoose.connection.host}/${mongoose.connection.name}`);
      return { inMemory: false, uri: config.mongoUri };
    })
    .catch((err) => {
      connectionPromise = null;
      throw err;
    });

  return connectionPromise;
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB };
