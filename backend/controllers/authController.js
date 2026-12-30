const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');
const { ROLES } = require('../utils/constants');

/**
 * POST /api/auth/register
 * Registers a new client or freelancer account.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, title, company, location, skills, experience, bio, portfolio, hourlyRate } = req.body;

  // Prevent public self-registration as admin
  const assignedRole = role === ROLES.CLIENT ? ROLES.CLIENT : ROLES.FREELANCER;

  const normalizedEmail = String(email).trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  const parsedSkills = Array.isArray(skills)
    ? skills
    : typeof skills === 'string' && skills.trim()
      ? skills.split(',').map((s) => s.trim()).filter(Boolean)
      : [];

  const user = await User.create({
    name,
    email: normalizedEmail,
    password,
    role: assignedRole,
    title: title || '',
    company: assignedRole === ROLES.CLIENT ? (company || '') : '',
    location: location || '',
    skills: assignedRole === ROLES.FREELANCER ? parsedSkills : [],
    experience: assignedRole === ROLES.FREELANCER ? (experience || '') : '',
    bio: bio || '',
    portfolio: assignedRole === ROLES.FREELANCER ? (portfolio || '') : '',
    hourlyRate: assignedRole === ROLES.FREELANCER ? (Number(hourlyRate) || 0) : 0,
  });

  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

/**
 * POST /api/auth/login
 * Authenticates a user (client, freelancer, or admin) and issues a JWT.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = String(email || '').trim().toLowerCase();

  const user = await User.findOne({ email: normalizedEmail }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been suspended. Please contact support.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  const token = generateToken(user);

  res.status(200).json({
    success: true,
    message: 'Logged in successfully.',
    data: {
      token,
      user: user.toJSON(),
    },
  });
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile.
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
});

module.exports = { register, login, getMe };
