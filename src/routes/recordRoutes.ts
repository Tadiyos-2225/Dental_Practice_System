import { Router } from "express";
import { MedicalController } from "../controllers/medicalController";
import { upload } from "../middleware/upload";
import { authorize } from "../middleware/authMiddleware";
import { checkPatientOwnership, checkRecordOwnership } from "../middleware/ownershipGuard";

const router = Router();

router.post("/", authorize(), (upload as any).array("files"), MedicalController.createRecord);

router.get("/patient/:patientId", authorize(), checkPatientOwnership, MedicalController.getPatientRecords);
router.delete("/:recordId", authorize(["Admin", "Super_Admin"]), MedicalController.deleteRecord);
router.put("/:recordId", authorize(), checkRecordOwnership, (upload as any).array("files"), MedicalController.updateRecord);
router.get('/:recordId', authorize(), checkRecordOwnership, MedicalController.getRecordById);

export default router;