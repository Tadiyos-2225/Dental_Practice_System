"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const reportController_1 = require("../controllers/reportController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.use((0, authMiddleware_1.authorize)());
// Filter report (daily, weekly, monthly)
router.get("/:type", reportController_1.ReportController.generateReport);
// Get all reports with pagination
router.get("/", reportController_1.ReportController.getReports);
// Get a specific report by ID
// router.get("/:id", ReportController.getReportById);
router.get("/revenue/monthly", reportController_1.ReportController.monthlyRevenue);
router.get("/payments/summary", reportController_1.ReportController.paymentSummary);
exports.default = router;
//# sourceMappingURL=reportRoutes.js.map