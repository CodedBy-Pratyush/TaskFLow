const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    plan: {
      type: String,
      enum: ["pro"],
      required: true,
    },

    amount: {
      type: Number,
      required: true,
      min: 1,
    },

    currency: {
      type: String,
      default: "INR",
      required: true,
    },

    gateway: {
      type: String,
      required: true,
      default: "razorpay",
    },

    gatewayOrderId: {
      type: String,
      unique: true,
      sparse: true,
    },

    gatewayPaymentId: {
      type: String,
      default: null,
    },

    status: {
      type: String,
      enum: ["created", "pending", "paid", "failed", "refunded"],
      default: "created",
    },

    idempotencyKey: {
      type: String,
      required: true,
    },
  },
  { timestamps: true },
);

// Same user cannot create duplicate requests
// with the same idempotency key.
paymentSchema.index({ user: 1, idempotencyKey: 1 }, { unique: true });

module.exports = mongoose.model("Payment", paymentSchema);
