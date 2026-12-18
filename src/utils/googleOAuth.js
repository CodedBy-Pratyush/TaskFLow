const crypto = require("crypto");
const { OAuth2Client } = require("google-auth-library");

const client = new OAuth2Client(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  process.env.GOOGLE_CALLBACK_URL,
);

const COOKIE_NAME = "oauthState";

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

// STEP 1: Redirect to Google
const redirectToGoogle = (req, res) => {
  const state = crypto.randomBytes(32).toString("hex");

  res.cookie(COOKIE_NAME, state, {
    ...cookieOptions,
    maxAge: 10 * 60 * 1000,
  });

  const url = client.generateAuthUrl({
    scope: ["openid", "email", "profile"],
    state,
    prompt: "select_account",
  });

  res.redirect(url);
};

// STEP 2: Get Google user
const getGoogleUser = async (req, res) => {
  const { code, state, error } = req.query;

  const savedState = req.cookies[COOKIE_NAME];

  res.clearCookie(COOKIE_NAME, cookieOptions);

  // Check state
  if (!state || !savedState || state !== savedState) {
    throw new Error("Invalid Google login request");
  }

  // Check Google response
  if (error || !code) {
    throw new Error("Google login cancelled");
  }

  try {
    // Exchange code for token
    const { tokens } = await client.getToken(code);

    // Verify Google token
    const ticket = await client.verifyIdToken({
      idToken: tokens.id_token,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const googleUser = ticket.getPayload();

    // Check email
    if (!googleUser.email || !googleUser.email_verified) {
      throw new Error("Google email is not verified");
    }

    // Return user details
    return {
      googleId: googleUser.sub,
      name: googleUser.name,
      email: googleUser.email.toLowerCase(),
      avatar: googleUser.picture,
    };
  } catch (err) {
    console.log("Google Error:", err.message);
    throw new Error("Google authentication failed");
  }
};

module.exports = {
  redirectToGoogle,
  getGoogleUser,
};
