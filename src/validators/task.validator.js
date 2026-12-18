const { z } = require("zod");

const createTaskSchema = z.object({
  title: z.string().trim().min(1).max(100),

  description: z.string().trim().max(1000).optional(),

  status: z.enum(["pending", "in-progress", "completed"]).optional(),

  priority: z.enum(["low", "medium", "high"]).optional(),

  dueDate: z.coerce.date().nullable().optional(),
});

const updateTaskSchema = createTaskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

module.exports = {
  createTaskSchema,
  updateTaskSchema,
};
