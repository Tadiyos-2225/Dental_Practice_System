import { Router } from "express";
import { PatientController, bulkUpload, upload } from "../controllers/patientController";
import { authorize } from "../middleware/authMiddleware";
import { RoleEnum } from "../enums/Role_Enums";

const router = Router();

router.use(authorize());

router.get("/search", PatientController.searchPatients);
router.get("/filter/registration", PatientController.filterPatientsByRegistrationDate);
router.get("/filter/appointments", PatientController.filterPatientsByAppointmentDate);
router.get("/filter/payments", PatientController.filterPatientsByPaymentStatus);
router.get("/count", PatientController.getActiveCount);
router.post("/batch-delete", authorize([RoleEnum.ADMIN]), PatientController.batchDeletePatients);
router.post("/bulk-upload", authorize([RoleEnum.ADMIN, RoleEnum.CASHIER, RoleEnum.RECEPTION]), bulkUpload, PatientController.bulkUploadPatients);
router.post("/", authorize([RoleEnum.ADMIN, RoleEnum.CASHIER, RoleEnum.RECEPTION]), upload, PatientController.createPatient);
router.get("/", PatientController.getAllPatients);

router.get("/:id", PatientController.getPatientById);
router.put("/:id", authorize([RoleEnum.ADMIN, RoleEnum.CASHIER, RoleEnum.RECEPTION]), upload, PatientController.updatePatient);
router.delete("/:id", authorize([RoleEnum.ADMIN]), PatientController.deletePatient);
router.put("/:id/renew", PatientController.renewPatientService);
router.get("/assigned/:doctorId", PatientController.getAssignedPatients);
router.put("/transfer/:id", PatientController.transferPatient);

export default router;
