"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const paymentController_1 = require("../controllers/paymentController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.use((0, authMiddleware_1.authorize)());
router.post("/sync-all", paymentController_1.PaymentController.reSyncAll);
router.get("/search", paymentController_1.PaymentController.searchPaymentsByPatient);
router.get("/filter", paymentController_1.PaymentController.filterPayments);
router.get("/", paymentController_1.PaymentController.getAllOrTotals);
router.post("/", paymentController_1.PaymentController.create);
router.post("/split", paymentController_1.PaymentController.createSplit);
router.get("/:id", paymentController_1.PaymentController.getById);
router.put("/:id", paymentController_1.PaymentController.update);
router.delete("/:id", paymentController_1.PaymentController.delete);
exports.default = router;
//# sourceMappingURL=paymentRoutes.js.map