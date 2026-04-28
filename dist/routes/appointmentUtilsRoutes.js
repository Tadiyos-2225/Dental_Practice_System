"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const appointmentUtilsController_1 = require("../controllers/appointmentUtilsController");
const router = (0, express_1.Router)();
// GET /appointments/availability?date=YYYY-MM-DD
router.get("/availability", appointmentUtilsController_1.getAvailability);
// GET /patients/search?q=John
router.get("/patients/search", appointmentUtilsController_1.searchPatients);
// POST /patients (quick registration)
router.post("/patients", appointmentUtilsController_1.quickRegisterPatient);
exports.default = router;
//# sourceMappingURL=appointmentUtilsRoutes.js.map