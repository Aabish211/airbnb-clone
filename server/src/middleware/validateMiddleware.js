import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export const validateObjectId = (paramName = 'id') => (req, res, next) => {
  const value = req.params[paramName];
  if (!mongoose.Types.ObjectId.isValid(value)) {
    return next(new ApiError(400, `Invalid ${paramName} format.`));
  }
  return next();
};

export const requireFields = (fields) => (req, res, next) => {
  const missing = fields.filter((field) => {
    const val = req.body?.[field];
    return val === undefined || val === null || val === '';
  });
  if (missing.length > 0) {
    return next(
      new ApiError(400, `Missing required fields: ${missing.join(', ')}`)
    );
  }
  return next();
};
