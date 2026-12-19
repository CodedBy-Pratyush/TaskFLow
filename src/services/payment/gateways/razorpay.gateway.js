const Razorpay = require("razorpay");

const paymentConfig = require("../../../config/payment.config");
const AppError = require("../../../utils/AppError");

let razorpayInstance = null;

const getRazorpayInstance = () => {
  if (razorpayInstance) {
    return razorpayInstance;
  }

  const { keyId, keySecret } = paymentConfig.razorpay;

  if (!keyId || !keySecret) {
    throw new AppError("Razorpay credentials are missing", 500);
  }

  razorpayInstance = new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });

  return razorpayInstance;
};

// Create Razorpay order
const createOrder = async (orderData) => {
  try {
    const razorpay = getRazorpayInstance();

    return await razorpay.orders.create(orderData);
  } catch (error) {
    throw new AppError(error.message || "Razorpay order creation failed", 502);
  }
};

// Fetch Razorpay order
const fetchOrder = async (orderId) => {
  try {
    const razorpay = getRazorpayInstance();

    return await razorpay.orders.fetch(orderId);
  } catch (error) {
    throw new AppError(error.message || "Unable to fetch Razorpay order", 502);
  }
};

// Fetch Razorpay payment
const fetchPayment = async (paymentId) => {
  try {
    const razorpay = getRazorpayInstance();

    return await razorpay.payments.fetch(paymentId);
  } catch (error) {
    throw new AppError(
      error.message || "Unable to fetch Razorpay payment",
      502,
    );
  }
};

module.exports = {
  createOrder,
  fetchOrder,
  fetchPayment,
};
