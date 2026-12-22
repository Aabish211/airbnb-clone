import express from 'express';
import { uploadImages } from '../controllers/uploadController.js';
import { protect } from '../middleware/authMiddleware.js';
import {
  enforceUploadRequestLimit,
  uploadImagesMiddleware,
} from '../middleware/uploadMiddleware.js';

const router = express.Router();

router.post(
  '/images',
  protect,
  enforceUploadRequestLimit,
  uploadImagesMiddleware.array('images', 8),
  uploadImages
);

export default router;
