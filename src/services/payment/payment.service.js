const paymentConfig = require("../../config/payment.config");

const razorpayGateway = require("./gateways/razorpay.gateway");

const gateways = {
  razorpay: razorpayGateway,
};

const getPaymentGateway = () => {
  const gateway = gateways[paymentConfig.gateway];

  if (!gateway) {
    throw new Error(`Unsupported payment gateway: ${paymentConfig.gateway}`);
  }

  return gateway;
};

const initializePaymentGateway = () => {
  const gateway = getPaymentGateway();

  gateway.getRazorpayInstance();
};

const createOrder = async (orderData) => {
  const gateway = getPaymentGateway();

  return gateway.createOrder(orderData);
};

module.exports = {
  initializePaymentGateway,
  createOrder,
};
