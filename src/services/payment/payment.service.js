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

const createOrder = async (orderData) => {
  const gateway = getPaymentGateway();

  return gateway.createOrder(orderData);
};

const fetchOrder = async (orderId) => {
  const gateway = getPaymentGateway();

  return gateway.fetchOrder(orderId);
};

const fetchPayment = async (paymentId) => {
  const gateway = getPaymentGateway();

  return gateway.fetchPayment(paymentId);
};

module.exports = {
  createOrder,
  fetchOrder,
  fetchPayment,
};
