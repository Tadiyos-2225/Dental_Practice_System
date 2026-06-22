import { Router } from "express";
import { PatientController, bulkUpload, upload } from "../controllers/patientController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.use(authorize());

router.get("/search", PatientController.searchPatients);
router.get("/filter/registration", PatientController.filterPatientsByRegistrationDate);
router.get("/filter/appointments", PatientController.filterPatientsByAppointmentDate);
router.get("/filter/payments", PatientController.filterPatientsByPaymentStatus);
router.get("/count", PatientController.getActiveCount);
router.post("/batch-delete", PatientController.batchDeletePatients);
router.post("/bulk-upload", bulkUpload, PatientController.bulkUploadPatients);
router.post("/",upload, PatientController.createPatient);
router.get("/", PatientController.getAllPatients);

router.get("/:id", PatientController.getPatientById);
router.put("/:id", upload, PatientController.updatePatient);
router.delete("/:id", PatientController.deletePatient);
router.put("/:id/renew", PatientController.renewPatientService);
router.get("/assigned/:doctorId", PatientController.getAssignedPatients);
router.put("/transfer/:id", PatientController.transferPatient);

export default router;
