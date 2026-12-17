const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");

const User = require("../models/user.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Token helpers
const generateAccessToken = (userId) =>
  jwt.sign({ userId }, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES || "15m",
  });

const generateRefreshToken = (userId) =>
  jwt.sign({ userId }, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES || "7d",
  });

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

// Cookie helpers
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
};

const sendAuthResponse = (res, user, statusCode = 200) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  // Store only the hashed refresh token
  user.refreshTokenHash = hashToken(refreshToken);

  return user.save().then(() => {
    res.cookie("accessToken", accessToken, {
      ...cookieOptions,
      maxAge: 15 * 60 * 1000,
    });

    res.cookie("refreshToken", refreshToken, {
      ...cookieOptions,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    res.status(statusCode).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });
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

  await sendAuthResponse(res, user, 201);
});

// LOGIN
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select("+password");

  if (!user || !user.password) {
    throw new AppError("Invalid email or password", 401);
  }

  const isValid = await bcrypt.compare(password, user.password);

  if (!isValid) {
    throw new AppError("Invalid email or password", 401);
  }

  await sendAuthResponse(res, user);
});

// REFRESH TOKEN
const refresh = asyncHandler(async (req, res) => {
  const token = req.cookies.refreshToken;

  if (!token) {
    throw new AppError("Refresh token required", 401);
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const user = await User.findById(decoded.userId).select("+refreshTokenHash");

  if (!user || user.refreshTokenHash !== hashToken(token)) {
    throw new AppError("Refresh token is no longer valid", 401);
  }

  await sendAuthResponse(res, user);
});

// LOGOUT
const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user.id, {
    $unset: { refreshTokenHash: 1 },
  });

  res.clearCookie("accessToken", cookieOptions);
  res.clearCookie("refreshToken", cookieOptions);

  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

// GOOGLE LOGIN
const googleLogin = asyncHandler(async (req, res) => {
  let ticket;

  try {
    ticket = await googleClient.verifyIdToken({
      idToken: req.body.credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch {
    throw new AppError("Invalid Google credential", 401);
  }

  const payload = ticket.getPayload();

  if (!payload?.email || !payload.email_verified) {
    throw new AppError("Google email is not verified", 401);
  }

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: payload.email.toLowerCase() }],
  });

  if (user && user.googleId !== payload.sub) {
    throw new AppError(
      "Email already registered. Login with your existing method.",
      409,
    );
  }

  if (!user) {
    user = await User.create({
      name: payload.name || "User",
      email: payload.email.toLowerCase(),
      googleId: payload.sub,
    });
  }

  await sendAuthResponse(res, user);
});

// CURRENT USER
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  googleLogin,
  getMe,
};
