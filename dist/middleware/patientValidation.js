"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.patientValidation = void 0;
const express_validator_1 = require("express-validator");
/**
 * Validation rules for creating or updating a Patient.
 */
exports.patientValidation = [
    // First Name is required and must not be empty
    (0, express_validator_1.body)("firstName").notEmpty().withMessage("First name is required"),
    // Last Name is required and must not be empty
    (0, express_validator_1.body)("lastName").notEmpty().withMessage("Last name is required"),
    // Phone Number is required, must not be empty, and must be a valid mobile phone format
    (0, express_validator_1.body)("phoneNumber")
        .notEmpty()
        .withMessage("Phone number is required")
        .isMobilePhone("any")
        .withMessage("Invalid phone number format"),
    // Email is optional but must be a valid email format if provided
    (0, express_validator_1.body)("email").optional().isEmail().withMessage("Invalid email format"),
    // Gender is optional but must be one of the allowed enum values
    (0, express_validator_1.body)("gender")
        .optional()
        .isIn(["Male", "Female", "Other"])
        .withMessage("Invalid gender value. Must be Male, Female, or Other."),
    // dateOfBirth is optional and must be a valid date format
    (0, express_validator_1.body)("dateOfBirth")
        .optional()
        .isDate()
        .withMessage("Invalid date format for date of birth."),
    // You can add more specific validation here for fields like allergies, city, etc., if needed.
];
//# sourceMappingURL=patientValidation.js.map