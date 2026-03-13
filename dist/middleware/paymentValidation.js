"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentValidation = void 0;
const express_validator_1 = require("express-validator");
const validator_1 = require("validator");
// **FIXED: Ensure the export keyword is present**
exports.paymentValidation = [
    (0, express_validator_1.body)("patientId")
        .exists()
        .withMessage("patientId is required for the payment.")
        .custom((value) => (0, validator_1.isUUID)(value))
        .withMessage("patientId must be a valid UUID."),
    (0, express_validator_1.body)("serviceId")
        .exists()
        .withMessage("serviceId is required for the payment.")
        .custom((value) => (0, validator_1.isUUID)(value))
        .withMessage("serviceId must be a valid UUID."),
    (0, express_validator_1.body)("amount")
        .notEmpty()
        .withMessage("Amount is required")
        .isFloat({ min: 0 })
        .withMessage("Amount must be a non-negative number."),
    (0, express_validator_1.body)("paymentMethod")
        .optional()
        .isString()
        .withMessage("Invalid payment method format."),
    (0, express_validator_1.body)("status")
        .optional()
        .isIn(["Paid", "Unpaid"])
        .withMessage("Status must be 'Paid' or 'Unpaid'."),
];
//# sourceMappingURL=paymentValidation.js.map