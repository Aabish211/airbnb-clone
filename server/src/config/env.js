import dotenv from 'dotenv';

dotenv.config();

const parseOrigins = (value) => {
  if (!value) {
    return process.env.NODE_ENV === 'production'
      ? []
      : ['http://localhost:5173'];
  }
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/stayscape',
  useMemoryDb: process.env.USE_MEMORY_DB === 'true',
  jwtSecret:
    process.env.JWT_SECRET ||
    (process.env.NODE_ENV === 'production'
      ? ''
      : 'stayscape_dev_jwt_secret_change_in_production_2026'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientOrigins: parseOrigins(process.env.CLIENT_URL),
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    apiKey: process.env.CLOUDINARY_API_KEY || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET || '',
  },
};

export const isCloudinaryConfigured = () =>
  Boolean(
    env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret
  );

export const validateEnv = () => {
  if ((process.env.NODE_ENV || env.nodeEnv) === 'production') {
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 16) {
      throw new Error('JWT_SECRET must be configured with at least 16 characters in production.');
    }
    if (!process.env.MONGO_URI) {
      throw new Error('MONGO_URI must be configured in production.');
    }
    const origins = parseOrigins(process.env.CLIENT_URL);
    if (!process.env.CLIENT_URL || origins.length === 0) {
      throw new Error('CLIENT_URL must be configured with allowed origin(s) in production.');
    }
    if (origins.includes('*')) {
      throw new Error('CLIENT_URL cannot contain wildcard "*" in production.');
    }
    const onlyLocalhost = origins.every((origin) =>
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)
    );
    if (onlyLocalhost) {
      throw new Error('CLIENT_URL cannot allow only localhost origins in production.');
    }
  }

  if (process.env.VERCEL === '1') {
    const missingCloudinaryVars = [
      'CLOUDINARY_CLOUD_NAME',
      'CLOUDINARY_API_KEY',
      'CLOUDINARY_API_SECRET',
    ].filter((key) => !String(process.env[key] || '').trim());

    if (missingCloudinaryVars.length > 0) {
      throw new Error(
        `Missing required Cloudinary configuration on Vercel: ${missingCloudinaryVars.join(', ')}.`
      );
    }
  }
};
