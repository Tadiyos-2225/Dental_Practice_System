"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const medicalCertificateController_1 = require("../controllers/medicalCertificateController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.post("/", (0, authMiddleware_1.authorize)(), medicalCertificateController_1.MedicalCertificateController.create);
router.get("/patient/:patientId", (0, authMiddleware_1.authorize)(), medicalCertificateController_1.MedicalCertificateController.getByPatient);
router.get("/:id", (0, authMiddleware_1.authorize)(), medicalCertificateController_1.MedicalCertificateController.getById);
router.put("/:id", (0, authMiddleware_1.authorize)(), medicalCertificateController_1.MedicalCertificateController.update);
router.delete("/:id", (0, authMiddleware_1.authorize)(), medicalCertificateController_1.MedicalCertificateController.delete);
exports.default = router;
//# sourceMappingURL=medicalCertificateRoutes.js.map