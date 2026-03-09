import { Router } from "express";
import { createOrUpdateIntake, getIntakeByPatient } from "../controllers/patientIntakeController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.post("/", authorize(["Doctor", "Nurse", "Admin"]), createOrUpdateIntake);
router.get("/patient/:patientId", authorize(["Doctor", "Nurse", "Admin"]), getIntakeByPatient);

export default router;
