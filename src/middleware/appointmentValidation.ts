import { body } from "express-validator";
import { isUUID } from "validator";

/**
 * Validation rules for creating or updating an Appointment.
 */
export const appointmentValidation = [
  // Patient ID (UUID) is required
  body("patientId")
    .exists()
    .withMessage("patientId is required for the appointment.")
    .custom((value) => isUUID(value))
    .withMessage("patientId must be a valid UUID."),

  // Service ID (UUID, assuming) is required
  body("serviceId")
    .exists()
    .withMessage("serviceId is required for the appointment.")
    .custom((value) => isUUID(value))
    .withMessage("serviceId must be a valid UUID."),

  // Appointment Date is required and must be a valid date format
  body("appointmentDate")
    .notEmpty()
    .withMessage("Appointment date is required.")
    .isISO8601()
    .toDate()
    .withMessage("Invalid date format for appointmentDate. Use ISO 8601."),

  // Status is optional but must be one of the allowed values if provided
  body("status")
    .optional()
    .isIn(["Pending", "Confirmed", "Cancelled", "Completed"])
    .withMessage("Invalid status value."),
];