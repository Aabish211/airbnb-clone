import assert from 'node:assert/strict';
import { after, describe, it } from 'node:test';
import { connectDB, disconnectDB, getDbStatus } from '../src/config/db.js';
import { validateEnv } from '../src/config/env.js';

describe('Database Configuration & Failure Handling', () => {
  after(async () => {
    await disconnectDB();
  });

  it('rejects placeholder Atlas credentials safely without exposing a password', async () => {
    await assert.rejects(
      () =>
        connectDB({
          mongoUri:
            'mongodb+srv://<username>:<password>@cluster0.mongodb.net/stayscape',
          useMemoryDb: false,
          nodeEnv: 'development',
          serverSelectionTimeoutMS: 500,
        }),
      /placeholder credentials/i
    );
    assert.equal(getDbStatus(), 'disconnected');
  });

  it('handles unreachable MONGO_URI safely when USE_MEMORY_DB=false', async () => {
    await assert.rejects(
      () =>
        connectDB({
          mongoUri: 'mongodb://127.0.0.1:27999/stayscape_unreachable',
          useMemoryDb: false,
          nodeEnv: 'development',
          serverSelectionTimeoutMS: 500,
        }),
      /Failed to connect to MongoDB \(MONGO_URI\)/
    );
    assert.equal(getDbStatus(), 'disconnected');
  });

  it('uses in-memory MongoDB only when USE_MEMORY_DB=true outside production', async () => {
    const conn = await connectDB({
      mongoUri: 'mongodb://127.0.0.1:27999/should_not_be_used',
      useMemoryDb: true,
      nodeEnv: 'test',
    });
    assert.equal(conn.connection.readyState, 1);
    assert.equal(getDbStatus(), 'connected');
    await disconnectDB();
    assert.equal(getDbStatus(), 'disconnected');
  });

  it('validateEnv requires JWT_SECRET and MONGO_URI in production', () => {
    const prevEnv = process.env.NODE_ENV;
    const prevJwt = process.env.JWT_SECRET;
    const prevUri = process.env.MONGO_URI;

    try {
      process.env.NODE_ENV = 'production';
      delete process.env.JWT_SECRET;
      delete process.env.MONGO_URI;
      assert.throws(() => validateEnv(), /JWT_SECRET/);

      process.env.JWT_SECRET = 'a_very_secure_test_jwt_secret_123456';
      assert.throws(() => validateEnv(), /MONGO_URI/);
    } finally {
      if (prevEnv === undefined) delete process.env.NODE_ENV;
      else process.env.NODE_ENV = prevEnv;
      if (prevJwt === undefined) delete process.env.JWT_SECRET;
      else process.env.JWT_SECRET = prevJwt;
      if (prevUri === undefined) delete process.env.MONGO_URI;
      else process.env.MONGO_URI = prevUri;
    }
  });
});
