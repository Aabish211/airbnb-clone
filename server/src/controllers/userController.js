import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, bio, phone, profilePicture } = req.body;

  if (name !== undefined) {
    if (String(name).trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters.');
    }
    req.user.name = String(name).trim();
  }
  if (bio !== undefined) req.user.bio = String(bio).trim();
  if (phone !== undefined) req.user.phone = String(phone).trim();
  if (profilePicture !== undefined) {
    req.user.profilePicture = String(profilePicture).trim();
  }

  await req.user.save();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    user: req.user.toSafeObject(),
  });
});

export const listUsers = asyncHandler(async (_req, res) => {
  const users = await User.find()
    .select('-password')
    .sort({ createdAt: -1 });
  res.status(200).json({
    success: true,
    count: users.length,
    users,
  });
});
