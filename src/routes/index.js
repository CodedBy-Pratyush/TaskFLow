const express = require("express");

const paymentRoutes = require("./payment.routes");
const healthRoutes = require("./health.routes");
const authRoutes = require("./auth.routes");
const taskRoutes = require("./task.routes");
const router = express.Router();

router.use("/health", healthRoutes);
router.use("/auth", authRoutes);
router.use("/tasks", taskRoutes);
router.use("/payments", paymentRoutes);

module.exports = router;
