const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');
const { sendSuccess } = require('../utils/apiResponse');
const { ROLES } = require('../constants/enums');

// @route  POST /api/auth/register   (public)
// Public registration always creates a CUSTOMER. Any "role" in the body is ignored.
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone, address } = req.body;

  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const user = await User.create({ name, email, password, phone, address, role: ROLES.CUSTOMER });

  sendSuccess(res, {
    statusCode: 201,
    message: 'Registration successful',
    data: { user, token: generateToken(user._id) },
  });
});

// @route  POST /api/auth/login   (public)
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  // Same message for unknown email and wrong password (no account enumeration).
  if (!user || !(await user.matchPassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  sendSuccess(res, {
    message: 'Login successful',
    data: { user, token: generateToken(user._id) },
  });
});

// @route  GET /api/auth/me   (logged in)
const getMe = asyncHandler(async (req, res) => {
  sendSuccess(res, { message: 'Current user fetched successfully', data: req.user });
});

// @route  PUT /api/auth/change-password   (logged in)
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    throw ApiError.badRequest('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  sendSuccess(res, {
    message: 'Password changed successfully',
    data: { token: generateToken(user._id) },
  });
});

module.exports = { register, login, getMe, changePassword };
