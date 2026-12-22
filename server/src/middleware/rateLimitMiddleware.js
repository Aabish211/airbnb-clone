import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

/**
 * Rate-limit middleware factory for Express API routes.
 *
 * Known serverless limitation: without a shared external store (such as Redis/Upstash),
 * express-rate-limit defaults to its in-memory MemoryStore, which tracks counters per
 * Node instance and resets on cold starts rather than sharing state across Vercel
 * serverless instances.
 */
const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

const createRateLimiter = ({ windowMs = FIFTEEN_MINUTES_MS, max, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    statusCode: 429,
    message: {
      success: false,
      message,
    },
  });

export const createRateLimiters = (overrides = {}) => ({
  apiLimiter: createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    max: overrides.apiMax ?? (env.nodeEnv === 'test' ? 1000 : 300),
    message: 'Too many requests from this IP, please try again later.',
  }),
  loginLimiter: createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    max: overrides.loginMax ?? 15,
    message: 'Too many login attempts. Please wait 15 minutes and try again.',
  }),
  registerLimiter: createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    max: overrides.registerMax ?? 10,
    message: 'Too many registration attempts. Please try again later.',
  }),
  uploadLimiter: createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    max: overrides.uploadMax ?? 60,
    message: 'Too many image upload requests. Please wait before uploading more photos.',
  }),
  paymentLimiter: createRateLimiter({
    windowMs: FIFTEEN_MINUTES_MS,
    max: overrides.paymentMax ?? 20,
    message: 'Too many payment attempts. Please wait before trying again.',
  }),
});
