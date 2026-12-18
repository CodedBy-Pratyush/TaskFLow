const mongoose = require("mongoose");

const Task = require("../models/task.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");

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

// Get all tasks
const getTasks = asyncHandler(async (req, res) => {
  const filter = {
    user: req.user._id,
  };

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.priority) {
    filter.priority = req.query.priority;
  }

  const tasks = await Task.find(filter).sort({
    createdAt: -1,
  });

  res.status(200).json({
    success: true,
    results: tasks.length,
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

module.exports = {
  createTask,
  getTasks,
  getTask,
  updateTask,
  deleteTask,
};
