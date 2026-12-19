import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { signToken } from '../utils/token.js';

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, profilePicture } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Public registration allows guest or host; admin must be provisioned separately
  const allowedRole = role === 'host' ? 'host' : 'guest';

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    password,
    role: allowedRole,
    profilePicture: profilePicture || '',
  });

  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toSafeObject(),
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new ApiError(400, 'Email and password are required.');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+password');

  if (!user || !(await user.comparePassword(String(password)))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = signToken(user);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toSafeObject(),
  });
});

export const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
});

export const logout = asyncHandler(async (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
});

export const becomeHost = asyncHandler(async (req, res) => {
  if (req.user.role === 'host' || req.user.role === 'admin') {
    return res.status(200).json({
      success: true,
      message: 'Host privileges are already active.',
      user: req.user.toSafeObject(),
    });
  }

  req.user.role = 'host';
  await req.user.save();
  const token = signToken(req.user);

  res.status(200).json({
    success: true,
    message: 'Your account has been upgraded to Host.',
    token,
    user: req.user.toSafeObject(),
  });
});
