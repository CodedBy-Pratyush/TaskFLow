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

const createOrder = async (orderData) => {
  try {
    const razorpay = getRazorpayInstance();

    return await razorpay.orders.create(orderData);
  } catch (error) {
    if (error instanceof AppError) throw error;

    throw new AppError("Razorpay order creation failed", 502);
  }
};

module.exports = {
  getRazorpayInstance,
  createOrder,
};
