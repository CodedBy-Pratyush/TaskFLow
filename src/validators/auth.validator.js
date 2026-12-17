const { z } = require("zod");

const registerSchema = z.object({
  name: z.string().trim().min(2).max(50),

  email: z.string().trim().email().toLowerCase(),

  password: z.string().min(8).max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email().toLowerCase(),

  password: z.string().min(1),
});

const googleSchema = z.object({
  credential: z.string().min(1),
});

module.exports = {
  registerSchema,
  loginSchema,
  googleSchema,
};
