const paymentConfig = {
  gateway: process.env.PAYMENT_GATEWAY || "razorpay",

  razorpay: {
    keyId: process.env.RAZORPAY_KEY_ID,
    keySecret: process.env.RAZORPAY_KEY_SECRET,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET,
  },
};

module.exports = paymentConfig;
