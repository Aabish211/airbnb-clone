import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
];

export const MAX_IMAGE_FILE_SIZE_BYTES = 4 * 1024 * 1024; // 4 MB per image
export const MAX_UPLOAD_REQUEST_BYTES = 4400000; // Stay safely under Vercel's 4.5 MB request body limit
export const MAX_UPLOAD_FIELD_SIZE_BYTES = 64 * 1024; // 64 KB per non-file form field
export const MAX_UPLOAD_FIELDS = 10;
export const MAX_UPLOAD_FILES = 8;

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new ApiError(
        400,
        'Only JPEG, PNG, WebP, and AVIF image files are allowed.'
      ),
      false
    );
  }
};

const createByteLimitedStreamHandler = (maxBytes) => (req, busboy) => {
  let totalBytes = 0;
  let aborted = false;

  const onData = (chunk) => {
    totalBytes += chunk.length;
    if (!aborted && totalBytes > maxBytes) {
      aborted = true;
      req.off('data', onData);
      req.unpipe(busboy);
      busboy.destroy(
        new ApiError(
          400,
          'Total upload request exceeds the 4MB limit. Please upload images one at a time (max 4MB each).'
        )
      );
    }
  };

  const cleanup = () => {
    req.off('data', onData);
  };

  req.on('data', onData);
  req.once('end', cleanup);
  req.once('close', cleanup);
  busboy.once('close', cleanup);
  busboy.once('error', cleanup);

  req.pipe(busboy);
};

export const enforceUploadRequestLimit = (req, _res, next) => {
  const rawLength = req.headers['content-length'];
  if (rawLength === undefined) {
    return next();
  }

  const contentLength = Number(rawLength);
  if (
    !Number.isFinite(contentLength) ||
    contentLength <= MAX_UPLOAD_REQUEST_BYTES
  ) {
    return next();
  }

  const limitError = new ApiError(
    400,
    'Total upload request exceeds the 4MB limit. Please upload images one at a time (max 4MB each).'
  );

  if (req.complete || req.readableEnded) {
    return next(limitError);
  }

  // Drain bounded bodies without buffering so HTTP clients receive the 400 JSON instead of ECONNRESET
  if (contentLength <= 20 * 1024 * 1024) {
    req.resume();
    req.once('end', () => next(limitError));
    req.once('error', () => next(limitError));
    return undefined;
  }

  return next(limitError);
};

export const uploadImagesMiddleware = multer({
  storage,
  fileFilter,
  streamHandler: createByteLimitedStreamHandler(MAX_UPLOAD_REQUEST_BYTES),
  limits: {
    fileSize: MAX_IMAGE_FILE_SIZE_BYTES,
    files: MAX_UPLOAD_FILES,
    fields: MAX_UPLOAD_FIELDS,
    fieldSize: MAX_UPLOAD_FIELD_SIZE_BYTES,
    parts: MAX_UPLOAD_FILES + MAX_UPLOAD_FIELDS,
  },
});
