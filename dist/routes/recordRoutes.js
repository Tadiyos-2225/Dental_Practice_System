"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const medicalController_1 = require("../controllers/medicalController");
const upload_1 = require("../middleware/upload");
const authMiddleware_1 = require("../middleware/authMiddleware");
const ownershipGuard_1 = require("../middleware/ownershipGuard");
const router = (0, express_1.Router)();
router.post("/", (0, authMiddleware_1.authorize)(), upload_1.upload.array("files"), medicalController_1.MedicalController.createRecord);
router.get("/patient/:patientId", (0, authMiddleware_1.authorize)(), ownershipGuard_1.checkPatientOwnership, medicalController_1.MedicalController.getPatientRecords);
router.delete("/:recordId", (0, authMiddleware_1.authorize)(), ownershipGuard_1.checkRecordOwnership, medicalController_1.MedicalController.deleteRecord);
router.put("/:recordId", (0, authMiddleware_1.authorize)(), ownershipGuard_1.checkRecordOwnership, upload_1.upload.array("files"), medicalController_1.MedicalController.updateRecord);
router.get('/:recordId', (0, authMiddleware_1.authorize)(), ownershipGuard_1.checkRecordOwnership, medicalController_1.MedicalController.getRecordById);
exports.default = router;
//# sourceMappingURL=recordRoutes.js.map