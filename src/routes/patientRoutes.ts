import { Router } from "express";
import { PatientController } from "../controllers/patientController";
import { upload } from "../middleware/upload";

const router = Router();

router.get("/search", PatientController.searchPatients);
router.get("/filter/registration", PatientController.filterPatientsByRegistrationDate);
router.get("/filter/appointments", PatientController.filterPatientsByAppointmentDate);
router.get("/filter/payments", PatientController.filterPatientsByPaymentStatus);
router.get("/count", PatientController.getCount);
// router.post("/medhis/:id", upload.array("files"), PatientController .addMedicalHistory);
// router.get("/medhis", PatientController.getMedicalHistories);
// router.get("/medhis/:id", PatientController.getMedicalHistoryByPatientId);
// router.get("/medhis/single/:recordId",PatientController.getRecord);
router.post("/", PatientController.createPatient);
router.get("/", PatientController.getAllPatients);

router.get("/:id", PatientController.getPatientById); 
router.put("/:id", PatientController.updatePatient);
router.delete("/:id", PatientController.deletePatient);
router.put("/:id/renew", PatientController.renewPatientService); 
// router.get("/assigned/:doctorId", PatientController.getAssignedPatients);
// router.post("/:id/upload", PatientController.uploadMedicalRecordDocument);

export default router;