require("dotenv").config();

const {
  initializePaymentGateway,
} = require("./src/services/payment/payment.service");

try {
  initializePaymentGateway();

  console.log("Payment gateway initialized successfully");
} catch (error) {
  console.error("Payment initialization failed:", error.message);
}
