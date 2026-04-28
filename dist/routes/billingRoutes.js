"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const billingController_1 = require("../controllers/billingController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.use((0, authMiddleware_1.authorize)());
router.get("/statement/:patientId", billingController_1.BillingController.getPatientStatement);
router.post("/payment", billingController_1.BillingController.recordPayment);
exports.default = router;
//# sourceMappingURL=billingRoutes.js.map