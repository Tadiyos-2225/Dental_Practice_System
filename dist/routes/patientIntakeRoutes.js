"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const patientIntakeController_1 = require("../controllers/patientIntakeController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.post("/", (0, authMiddleware_1.authorize)(["Doctor", "Nurse", "Admin", "Reception", "Super_Admin"]), patientIntakeController_1.createOrUpdateIntake);
router.get("/patient/:patientId", (0, authMiddleware_1.authorize)(["Doctor", "Nurse", "Admin", "Reception", "Super_Admin"]), patientIntakeController_1.getIntakeByPatient);
exports.default = router;
//# sourceMappingURL=patientIntakeRoutes.js.map