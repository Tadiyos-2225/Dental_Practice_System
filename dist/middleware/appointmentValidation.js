"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentValidation = void 0;
const express_validator_1 = require("express-validator");
const validator_1 = require("validator");
/**
 * Validation rules for creating or updating an Appointment.
 */
exports.appointmentValidation = [
    // Patient ID (UUID) is required
    (0, express_validator_1.body)("patientId")
        .exists()
        .withMessage("patientId is required for the appointment.")
        .custom((value) => (0, validator_1.isUUID)(value))
        .withMessage("patientId must be a valid UUID."),
    // Service ID (UUID, assuming) is required
    (0, express_validator_1.body)("serviceId")
        .exists()
        .withMessage("serviceId is required for the appointment.")
        .custom((value) => (0, validator_1.isUUID)(value))
        .withMessage("serviceId must be a valid UUID."),
    // Appointment Date is required and must be a valid date format
    (0, express_validator_1.body)("appointmentDate")
        .notEmpty()
        .withMessage("Appointment date is required.")
        .isISO8601()
        .toDate()
        .withMessage("Invalid date format for appointmentDate. Use ISO 8601."),
    // Status is optional but must be one of the allowed values if provided
    (0, express_validator_1.body)("status")
        .optional()
        .isIn(["Pending", "Confirmed", "Cancelled", "Completed"])
        .withMessage("Invalid status value."),
];
//# sourceMappingURL=appointmentValidation.js.map