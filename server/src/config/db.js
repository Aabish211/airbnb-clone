import mongoose from 'mongoose';
import { env } from './env.js';

const CACHE_KEY = '__stayscapeMongooseCache';

let memoryServer = null;

const getMongooseCache = () => {
  if (!globalThis[CACHE_KEY]) {
    globalThis[CACHE_KEY] = {
      conn: null,
      promise: null,
      listenersAttached: false,
    };
  }
  return globalThis[CACHE_KEY];
};

const sanitizeMongoErrorMessage = (message) =>
  String(message || 'Unknown database connection error').replace(
    /(mongodb(?:\+srv)?:\/\/)([^:@/\s]+):([^@/\s]+)@/gi,
    '$1***:***@'
  );

const attachConnectionListeners = () => {
  const cache = getMongooseCache();
  if (cache.listenersAttached) return;
  cache.listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error(
      `[DB] MongoDB runtime error: ${sanitizeMongoErrorMessage(err?.message)}`
    );
  });

  mongoose.connection.on('disconnected', () => {
    const currentCache = getMongooseCache();
    currentCache.conn = null;
    console.warn('[DB] MongoDB connection disconnected.');
  });
};

export const connectDB = ({
  mongoUri = env.mongoUri,
  useMemoryDb = env.useMemoryDb,
  nodeEnv = env.nodeEnv,
  serverSelectionTimeoutMS = 10000,
} = {}) => {
  mongoose.set('strictQuery', true);
  attachConnectionListeners();

  const cache = getMongooseCache();

  if (cache.conn && mongoose.connection.readyState === 1) {
    return Promise.resolve(cache.conn);
  }

  if (mongoose.connection.readyState === 1) {
    cache.conn = mongoose;
    return Promise.resolve(cache.conn);
  }

  if (cache.promise) {
    return cache.promise;
  }

  const pendingPromise = (async () => {
    let uri = mongoUri;
    let mode = 'mongodb';

    if (useMemoryDb && nodeEnv !== 'production') {
      const { MongoMemoryServer } = await import('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create();
      uri = memoryServer.getUri();
      mode = 'memory';
    } else {
      if (!uri || typeof uri !== 'string') {
        throw new Error(
          'Database connection failed: MONGO_URI is not configured.'
        );
      }
      if (uri.includes('<username>') || uri.includes('<password>')) {
        throw new Error(
          'Database connection failed: MONGO_URI still contains placeholder credentials. Replace <username> and <password> in server/.env.'
        );
      }
    }

    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS,
      });

      if (mode === 'memory') {
        console.warn(
          `[DB] Connected to ephemeral in-memory MongoDB (db: ${conn.connection.name}). Registered users reset on server restart unless MONGO_URI is configured with USE_MEMORY_DB=false.`
        );
      } else {
        console.info(
          `[DB] Connected to persistent MongoDB (db: ${conn.connection.name}).`
        );
      }

      cache.conn = conn;
      return conn;
    } catch (error) {
      cache.conn = null;
      const safeMessage = sanitizeMongoErrorMessage(error?.message);
      throw new Error(
        `Failed to connect to MongoDB (${mode === 'memory' ? 'in-memory' : 'MONGO_URI'}): ${safeMessage}. Verify MONGO_URI, database user credentials, and MongoDB Atlas Network Access IP rules.`
      );
    }
  })().finally(() => {
    if (cache.promise === pendingPromise) {
      cache.promise = null;
    }
  });

  cache.promise = pendingPromise;
  return pendingPromise;
};

export const disconnectDB = async () => {
  const cache = getMongooseCache();
  cache.conn = null;
  cache.promise = null;
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

export const getDbStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
};
