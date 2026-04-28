import { Router } from "express";
import { BillingController } from "../controllers/billingController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.use(authorize());

router.get("/statement/:patientId", BillingController.getPatientStatement);
router.post("/payment", BillingController.recordPayment);

export default router;
