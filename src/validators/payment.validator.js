const { z } = require("zod");

const createOrderSchema = z.object({
  plan: z.enum(["pro"]),
});

const idempotencyKeySchema = z.string().uuid();

module.exports = {
  createOrderSchema,
  idempotencyKeySchema,
};
