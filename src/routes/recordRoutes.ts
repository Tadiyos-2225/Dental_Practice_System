import { Router } from "express";
import { MedicalController } from "../controllers/medicalController";
import { upload } from "../controllers/patientController";

const router = Router();

router.get("/patinet/:patientId", MedicalController.getPatientRecords);
router.delete("/:recordId", MedicalController.deleteRecord);
router.post("/",MedicalController.createRecord);
router.put("/:recordId", MedicalController.updateRecord);
router.get('/:recordId', MedicalController.getRecordById);
// router.get('/:recordId/files', MedicalController.uploadFile);
export default router;