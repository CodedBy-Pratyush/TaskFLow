const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { OAuth2Client } = require("google-auth-library");

const User = require("../models/user.model");
const AppError = require("../utils/AppError");

const {
  generateAccessToken,
  generateRefreshToken,
  hashToken,
} = require("../utils/token");

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const createSession = async (user) => {
  const accessToken = generateAccessToken(user._id);
  const refreshToken = generateRefreshToken(user._id);

  user.refreshTokenHash = hashToken(refreshToken);
  await user.save();

  return {
    accessToken,
    refreshToken,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
    },
  };
};

// REGISTER
const register = async ({ name, email, password }) => {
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

  return createSession(user);
};

// LOGIN
const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select("+password");

  if (!user || !user.password) {
    throw new AppError("Invalid email or password", 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  return createSession(user);
};

// REFRESH TOKEN
const refreshSession = async (token) => {
  if (!token) {
    throw new AppError("Refresh token required", 401);
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
  } catch {
    throw new AppError("Invalid or expired refresh token", 401);
  }

  const user = await User.findOne({
    _id: decoded.userId,
    refreshTokenHash: hashToken(token),
  }).select("+refreshTokenHash");

  if (!user) {
    throw new AppError("Refresh token is no longer valid", 401);
  }

  return createSession(user);
};

// LOGOUT
const logout = async (userId) => {
  await User.findByIdAndUpdate(userId, {
    $unset: { refreshTokenHash: 1 },
  });
};

// GOOGLE LOGIN
const googleLogin = async (credential) => {
  let ticket;

  try {
    ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
  } catch {
    throw new AppError("Invalid Google credential", 401);
  }

  const payload = ticket.getPayload();

  if (!payload || !payload.email || !payload.email_verified) {
    throw new AppError("Google email is not verified", 401);
  }

  let user = await User.findOne({
    $or: [{ googleId: payload.sub }, { email: payload.email.toLowerCase() }],
  });

  if (user && !user.googleId) {
    if (user.password) {
      throw new AppError(
        "Email already registered. Login with password first.",
        409,
      );
    }

    user.googleId = payload.sub;
    await user.save();
  }

  if (!user) {
    user = await User.create({
      name: payload.name || "User",
      email: payload.email,
      googleId: payload.sub,
    });
  }

  return createSession(user);
};

module.exports = {
  register,
  login,
  refreshSession,
  logout,
  googleLogin,
};
