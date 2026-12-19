const mongoose = require("mongoose");

const Task = require("../models/task.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

const {
  taskListQuerySchema,
  overdueQuerySchema,
} = require("../validators/task.validator");

// Escape special regex characters
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Reusable pagination helper
const getPaginatedTasks = async (filter, page, limit, sort) => {
  const skip = (page - 1) * limit;

  const [tasks, totalResults] = await Promise.all([
    Task.find(filter).sort(sort).skip(skip).limit(limit),
    Task.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(totalResults / limit);

  return {
    tasks,
    pagination: {
      currentPage: page,
      limit,
      totalResults,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

// Create task
const createTask = asyncHandler(async (req, res) => {
  const task = await Task.create({
    ...req.body,
    user: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: "Task created successfully",
    data: task,
  });
});

// Get tasks with search, filter, pagination and sorting
const getTasks = asyncHandler(async (req, res) => {
  const result = taskListQuerySchema.safeParse(req.query);

  if (!result.success) {
    throw new AppError(
      result.error.issues.map((issue) => issue.message).join(", "),
      400,
    );
  }

  const { page, limit, search, status, priority, sortBy, order } = result.data;

  const filter = {
    user: req.user._id,
  };

  if (status) filter.status = status;
  if (priority) filter.priority = priority;

  if (search) {
    filter.title = {
      $regex: escapeRegex(search),
      $options: "i",
    };
  }

  const sortOrder = order === "asc" ? 1 : -1;

  const { tasks, pagination } = await getPaginatedTasks(filter, page, limit, {
    [sortBy]: sortOrder,
    _id: sortOrder,
  });

  res.status(200).json({
    success: true,
    pagination,
    data: tasks,
  });
});

// Get single task
const getTask = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError("Invalid task ID", 400);
  }

  const task = await Task.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  res.status(200).json({
    success: true,
    data: task,
  });
});

// Update task
const updateTask = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError("Invalid task ID", 400);
  }

  const task = await Task.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user._id,
    },
    req.body,
    {
      new: true,
      runValidators: true,
    },
  );

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  res.status(200).json({
    success: true,
    message: "Task updated successfully",
    data: task,
  });
});

// Delete task
const deleteTask = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    throw new AppError("Invalid task ID", 400);
  }

  const task = await Task.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!task) {
    throw new AppError("Task not found", 404);
  }

  res.status(200).json({
    success: true,
    message: "Task deleted successfully",
  });
});

// Get task statistics
const getTaskStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const now = new Date();

  const [total, pending, inProgress, completed, overdue] = await Promise.all([
    Task.countDocuments({ user: userId }),

    Task.countDocuments({
      user: userId,
      status: "pending",
    }),

    Task.countDocuments({
      user: userId,
      status: "in-progress",
    }),

    Task.countDocuments({
      user: userId,
      status: "completed",
    }),

    Task.countDocuments({
      user: userId,
      status: { $ne: "completed" },
      dueDate: { $ne: null, $lt: now },
    }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      total,
      pending,
      inProgress,
      completed,
      overdue,
    },
  });
});

// Get overdue tasks
const getOverdueTasks = asyncHandler(async (req, res) => {
  const result = overdueQuerySchema.safeParse(req.query);

  if (!result.success) {
    throw new AppError(
      result.error.issues.map((issue) => issue.message).join(", "),
      400,
    );
  }

  const { page, limit, search, priority } = result.data;

  const filter = {
    user: req.user._id,
    status: { $ne: "completed" },
    dueDate: { $ne: null, $lt: new Date() },
  };

  if (priority) filter.priority = priority;

  if (search) {
    filter.title = {
      $regex: escapeRegex(search),
      $options: "i",
    };
  }

  const { tasks, pagination } = await getPaginatedTasks(filter, page, limit, {
    dueDate: 1,
  });

  res.status(200).json({
    success: true,
    pagination,
    data: tasks,
  });
});

module.exports = {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
  getTaskStats,
  getOverdueTasks,
};
