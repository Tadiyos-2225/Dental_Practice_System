import { Router } from "express";
import { AppointmentController } from "../controllers/appointmentController";
import { appointmentValidation } from "../middleware/appointmentValidation";

const router = Router();

router.get("/search", AppointmentController.getByPatientAttributes);
router.get("/filter/date", AppointmentController.filterByDate);
router.post("/", appointmentValidation, AppointmentController.create);
router.get("/", AppointmentController.getAll);
router.put("/:id", appointmentValidation.map((validation: any) => validation.optional()), AppointmentController.update);
router.delete("/:id", AppointmentController.delete);
router.get("/today", AppointmentController.getToday);
router.get("/patient/:patientId", AppointmentController.getAppointmentsByPatient);
router.get("/count", AppointmentController.getCount);


export default router;