import { Router } from "express";
import { getAvailability, searchPatients, quickRegisterPatient } from "../controllers/appointmentUtilsController";

const router = Router();

// GET /appointments/availability?date=YYYY-MM-DD
router.get("/availability", getAvailability);

// GET /patients/search?q=John
router.get("/patients/search", searchPatients);

// POST /patients (quick registration)
router.post("/patients", quickRegisterPatient);

export default router;
