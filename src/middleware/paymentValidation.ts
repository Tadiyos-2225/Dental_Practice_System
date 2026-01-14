import { body } from "express-validator";
import { isUUID } from "validator";

// **FIXED: Ensure the export keyword is present**
export const paymentValidation = [
  body("patientId")
    .exists()
    .withMessage("patientId is required for the payment.")
    .custom((value) => isUUID(value))
    .withMessage("patientId must be a valid UUID."),

  body("serviceId")
    .exists()
    .withMessage("serviceId is required for the payment.")
    .custom((value) => isUUID(value))
    .withMessage("serviceId must be a valid UUID."),

  body("amount")
    .notEmpty()
    .withMessage("Amount is required")
    .isFloat({ min: 0 })
    .withMessage("Amount must be a non-negative number."),

  body("paymentMethod")
    .optional()
    .isString()
    .withMessage("Invalid payment method format."),

  body("status")
    .optional()
    .isIn(["Paid", "Unpaid"])
    .withMessage("Status must be 'Paid' or 'Unpaid'."),
];