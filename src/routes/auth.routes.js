const express = require("express");

const {
  register,
  login,
  refresh,
  logout,
  getMe,
  googleAuth,
  googleCallback,
  googleLogin,
} = require("../controllers/auth.controller");

const validate = require("../middlewares/validate.middleware");
const { protect } = require("../middlewares/auth.middleware");

const {
  registerSchema,
  loginSchema,
  googleSchema,
} = require("../validators/auth.validator");

const router = express.Router();

router.post("/register", validate(registerSchema), register);

router.post("/login", validate(loginSchema), login);


router.get("/google", googleAuth);
router.get("/google/callback", googleCallback);


router.post("/refresh", refresh);

router.post("/logout", protect, logout);

router.get("/me", protect, getMe);

module.exports = router;
