import compression from 'compression';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDbStatus } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import { createRateLimiters } from './middleware/rateLimitMiddleware.js';
import { ApiError } from './utils/ApiError.js';
import authRoutes from './routes/authRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import listingRoutes from './routes/listingRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import reviewRoutes from './routes/reviewRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import userRoutes from './routes/userRoutes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const createApp = ({ rateLimits } = {}) => {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        if (
          (env.nodeEnv !== 'production' && env.clientOrigins.includes('*')) ||
          env.clientOrigins.includes(origin)
        ) {
          return callback(null, true);
        }
        return callback(new ApiError(403, `CORS policy blocked origin: ${origin}`));
      },
      credentials: true,
    })
  );

  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));

  if (env.nodeEnv === 'development') {
    app.use(morgan('dev'));
  }

  app.get('/api/health', (_req, res) => {
    const database = getDbStatus();
    const isHealthy = database === 'connected';
    res.status(isHealthy ? 200 : 503).json({
      success: isHealthy,
      service: 'stayscape-api',
      status: isHealthy ? 'healthy' : 'degraded',
      environment: env.nodeEnv,
      database,
      timestamp: new Date().toISOString(),
    });
  });

  const {
    apiLimiter,
    loginLimiter,
    registerLimiter,
    uploadLimiter,
    paymentLimiter,
  } = createRateLimiters(rateLimits);

  app.use('/api', apiLimiter);

  app.post('/api/auth/login', loginLimiter);
  app.post('/api/auth/register', registerLimiter);
  app.post('/api/uploads/images', uploadLimiter);
  app.post('/api/payments/mock', paymentLimiter);

  if (process.env.VERCEL !== '1') {
    app.use('/uploads', express.static(path.resolve(__dirname, '../uploads')));
  }

  app.use('/api/auth', authRoutes);
  app.use('/api/users', userRoutes);
  app.use('/api/listings', listingRoutes);
  app.use('/api/bookings', bookingRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/uploads', uploadRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
};
