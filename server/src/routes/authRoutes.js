import express from 'express';
import {
  becomeHost,
  getMe,
  login,
  logout,
  register,
} from '../controllers/authController.js';
import { protect } from '../middleware/authMiddleware.js';
import { requireFields } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.post('/register', requireFields(['name', 'email', 'password']), register);
router.post('/login', requireFields(['email', 'password']), login);
router.post('/logout', logout);
router.get('/me', protect, getMe);
router.post('/become-host', protect, becomeHost);

export default router;
