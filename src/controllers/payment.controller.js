const Payment = require("../models/payment.model");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const paymentConfig = require("../config/payment.config");
const paymentService = require("../services/payment/payment.service");

const { PLAN_PRICES, PAYMENT_CURRENCY } = require("../utils/payment.constants");

const { idempotencyKeySchema } = require("../validators/payment.validator");

const createOrder = asyncHandler(async (req, res) => {
  const result = idempotencyKeySchema.safeParse(req.get("Idempotency-Key"));

  if (!result.success) {
    throw new AppError("A valid Idempotency-Key UUID header is required", 400);
  }

  const idempotencyKey = result.data;
  const { plan } = req.body;

  // Check whether this request was already processed.
  const existingPayment = await Payment.findOne({
    user: req.user._id,
    idempotencyKey,
  });

  if (existingPayment) {
    if (!existingPayment.gatewayOrderId) {
      throw new AppError(
        "This payment request is still processing. Try again shortly.",
        409,
      );
    }

    return res.status(200).json({
      success: true,
      message: "Existing payment order returned",
      data: {
        paymentId: existingPayment._id,
        orderId: existingPayment.gatewayOrderId,
        amount: existingPayment.amount,
        currency: existingPayment.currency,
        plan: existingPayment.plan,
      },
    });
  }

  // Price always comes from the backend.
  const amount = PLAN_PRICES[plan];

  if (!amount) {
    throw new AppError("Invalid payment plan", 400);
  }

  // Reserve the idempotency key before contacting gateway.
  let payment = await Payment.create({
    user: req.user._id,
    plan,
    amount,
    currency: PAYMENT_CURRENCY,
   gateway: paymentConfig.gateway,
    idempotencyKey,
    status: "created",
  });

  try {
    const razorpayOrder = await paymentService.createOrder({
      amount,
      currency: PAYMENT_CURRENCY,
      receipt: `tf_${payment._id}`,
      notes: {
        paymentId: payment._id.toString(),
        userId: req.user._id.toString(),
        plan,
      },
    });

    payment.gatewayOrderId = razorpayOrder.id;

    await payment.save();
  } catch (error) {
    // Release reservation only when no gateway order was saved.
    await Payment.deleteOne({
      _id: payment._id,
      gatewayOrderId: { $exists: false },
    });

    throw error;
  }

  res.status(201).json({
    success: true,
    message: "Payment order created successfully",
    data: {
      paymentId: payment._id,
      orderId: payment.gatewayOrderId,
      amount: payment.amount,
      currency: payment.currency,
      plan: payment.plan,
    },
  });
});

module.exports = {
  createOrder,
};
