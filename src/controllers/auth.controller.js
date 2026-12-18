const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const User = require("../models/user.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const { redirectToGoogle, getGoogleUser } = require("../utils/googleOAuth");

const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
} = require("../utils/token");

// Cookie settings
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

// Convert refresh token into a hash
const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// Generate tokens and save refresh token in database
const sendTokens = async (user, res) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  await User.findByIdAndUpdate(user._id, {
    refreshToken: hashToken(refreshToken),
  });

  res.cookie("accessToken", accessToken, {
    ...cookieOptions,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie("refreshToken", refreshToken, {
    ...cookieOptions,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

// Send common authentication response
const sendAuthResponse = async (res, user, statusCode, message) => {
  await sendTokens(user, res);

  res.status(statusCode).json({
    success: true,
    message,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  });
};

// REGISTER
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError("Email already registered", 409);
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
  });

  await sendAuthResponse(res, user, 201, "Registration successful");
});

// LOGIN
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  if (!user || !user.password) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  await sendAuthResponse(res, user, 200, "Login successful");
});

// REFRESH ACCESS TOKEN
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token) {
    throw new AppError("Refresh token required", 401);
  }

  let decoded;

  try {
    decoded = verifyRefreshToken(token);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const user = await User.findById(decoded.userId).select("+refreshToken");

  if (!user || !user.refreshToken || hashToken(token) !== user.refreshToken) {
    throw new AppError("Invalid refresh token", 401);
  }

  // Generate a new refresh token
  await sendTokens(user, res);

  res.status(200).json({
    success: true,
    message: "Token refreshed",
  });
});

// LOGOUT
const logout = asyncHandler(async (req, res) => {
  if (req.user) {
    await User.findByIdAndUpdate(req.user._id, {
      refreshToken: null,
    });
  }

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
});

// GET LOGGED-IN USER
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  if (!user) {
    throw new AppError("User not found", 404);
  }

  res.status(200).json({
    success: true,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      avatar: user.avatar,
    },
  });
});

// GOOGLE OAUTH 2.0

// GOOGLE AUTH

// STEP 1: Start Google login
const googleAuth = redirectToGoogle;

// STEP 2: Handle Google callback
const googleCallback = asyncHandler(async (req, res) => {
  // Get verified Google user
  const googleUser = await getGoogleUser(req, res);

  const { googleId, email, name, avatar } = googleUser;

  // Check existing Google account
  let user = await User.findOne({ googleId });

  if (user) {
    return sendAuthResponse(res, user, 200, "Google login successful");
  }

  // Check existing email account
  user = await User.findOne({ email });

  if (user) {
    // Link Google to existing account
    user.googleId = googleId;

    await user.save();

    return sendAuthResponse(
      res,
      user,
      200,
      "Google account linked successfully",
    );
  }

  // Register new user
  user = await User.create({
    name,
    email,
    googleId,
    avatar,
  });

  return sendAuthResponse(res, user, 201, "Google registration successful");
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  getMe,
  googleAuth,
  googleCallback,
};
