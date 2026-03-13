import { Router } from "express";
import { ReportController } from "../controllers/reportController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.use(authorize());

// Filter report (daily, weekly, monthly)
router.get("/:type", ReportController.generateReport);

// Get all reports with pagination
router.get("/", ReportController.getReports);

// Get a specific report by ID
// router.get("/:id", ReportController.getReportById);
router.get("/revenue/monthly", ReportController.monthlyRevenue);
router.get("/payments/summary", ReportController.paymentSummary);

export default router;
