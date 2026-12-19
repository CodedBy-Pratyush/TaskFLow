const express = require("express");

const { protect } = require("../middlewares/auth.middleware");
const validate = require("../middlewares/validate.middleware");

const { createOrder } = require("../controllers/payment.controller");

const { createOrderSchema } = require("../validators/payment.validator");

const router = express.Router();

router.use(protect);

router.post("/orders", validate(createOrderSchema), createOrder);

module.exports = router;
