
const PAYMENT_GATEWAYS = {
  RAZORPAY: "razorpay",
};

const PAYMENT_STATUS = {
  CREATED: "created",
  PENDING: "pending",
  PAID: "paid",
  FAILED: "failed",
  REFUNDED: "refunded",
};

const PAYMENT_CURRENCY = "INR";



const PLAN_PRICES = {
  pro: 49900, // ₹499 in paise
};

module.exports = {
  PAYMENT_GATEWAYS,
  PAYMENT_STATUS,
  PAYMENT_CURRENCY,
  PLAN_PRICES,
};

