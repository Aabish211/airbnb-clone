import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { MAX_IMAGE_FILE_SIZE_BYTES } from '../middleware/uploadMiddleware.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

const isVercelRuntime = () => process.env.VERCEL === '1';

const uploadToCloudinary = (fileBuffer, folder = 'stayscape/listings') =>
  new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        transformation: [
          { width: 1600, height: 1200, crop: 'limit' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) {
          return reject(
            new ApiError(
              502,
              'Image upload failed with the cloud media provider. Please try again.'
            )
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );
    stream.end(fileBuffer);
  });

const saveLocally = async (file, req) => {
  if (isVercelRuntime()) {
    throw new ApiError(
      503,
      'Image upload service is unavailable. Cloud image storage is not configured.'
    );
  }
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
  const fullPath = path.join(UPLOADS_DIR, safeName);
  await fs.writeFile(fullPath, file.buffer);
  const protocol = req.protocol;
  const host = req.get('host');
  return {
    url: `${protocol}://${host}/uploads/${safeName}`,
    publicId: safeName,
  };
};

export const uploadImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (files.length === 0) {
    throw new ApiError(400, 'Please select at least one image file to upload.');
  }

  const totalBytes = files.reduce((sum, file) => sum + (file.size || 0), 0);
  if (totalBytes > MAX_IMAGE_FILE_SIZE_BYTES) {
    throw new ApiError(
      400,
      'Total upload size exceeds the 4MB per-request limit. Please upload images one at a time.'
    );
  }

  const useCloudinary = isCloudinaryConfigured();
  if (isVercelRuntime() && !useCloudinary) {
    throw new ApiError(
      503,
      'Image upload service is unavailable. Cloud image storage is not configured.'
    );
  }

  const folder =
    req.query?.scope === 'reviews' ? 'stayscape/reviews' : 'stayscape/listings';

  const uploaded = await Promise.all(
    files.map((file) =>
      useCloudinary
        ? uploadToCloudinary(file.buffer, folder)
        : saveLocally(file, req)
    )
  );

  res.status(201).json({
    success: true,
    provider: useCloudinary ? 'cloudinary' : 'local',
    images: uploaded,
  });
});
