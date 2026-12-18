import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer = null;
let listenersAttached = false;

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on('error', (err) => {
    console.error(`[DB] MongoDB runtime error: ${err.message}`);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB connection disconnected.');
  });
};

export const connectDB = async ({
  mongoUri = env.mongoUri,
  useMemoryDb = env.useMemoryDb,
  nodeEnv = env.nodeEnv,
  serverSelectionTimeoutMS = 10000,
} = {}) => {
  mongoose.set('strictQuery', true);
  attachConnectionListeners();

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

    return conn;
  } catch (error) {
    // Strip any credentials from error details before throwing
    throw new Error(
      `Failed to connect to MongoDB (${mode === 'memory' ? 'in-memory' : 'MONGO_URI'}): ${error.message}. Verify MONGO_URI, database user credentials, and MongoDB Atlas Network Access IP rules.`
    );
  }
};

export const disconnectDB = async () => {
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
