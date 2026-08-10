import { Router } from "express";
import { MedicalCertificateController } from "../controllers/medicalCertificateController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.post("/", authorize(), MedicalCertificateController.create);
router.get("/patient/:patientId", authorize(), MedicalCertificateController.getByPatient);
router.get("/:id", authorize(), MedicalCertificateController.getById);
router.put("/:id", authorize(), MedicalCertificateController.update);
router.delete("/:id", authorize(), MedicalCertificateController.delete);

export default router;
