import express from 'express';
import {
  getProfile,
  listUsers,
  updateProfile,
} from '../controllers/userController.js';
import { authorize, protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.get('/', authorize('admin'), listUsers);

export default router;
