const express = require("express");

const {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
  getTaskStats,
  getOverdueTasks,
} = require("../controllers/task.controller");

const { protect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");

const {
  createTaskSchema,
  updateTaskSchema,
} = require("../validators/task.validator");

const router = express.Router();

router.use(protect);

// Phase 4 routes — keep before /:id
router.get("/stats", getTaskStats);
router.get("/overdue", getOverdueTasks);

// Phase 3 CRUD routes
router.route("/").post(validate(createTaskSchema), createTask).get(getTasks);

router
  .route("/:id")
  .get(getTask)
  .patch(validate(updateTaskSchema), updateTask)
  .delete(deleteTask);

module.exports = router;
