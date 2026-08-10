import { Router } from "express";

import { PaymentController } from "../controllers/paymentController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.use(authorize());

router.post("/sync-all", PaymentController.reSyncAll);
router.get("/search", PaymentController.searchPaymentsByPatient);

router.get("/filter", PaymentController.filterPayments);

router.get("/", PaymentController.getAllOrTotals);

router.post("/", PaymentController.create);
router.post("/split", PaymentController.createSplit);

router.get("/:id", PaymentController.getById);


router.put("/:id", PaymentController.update);

router.delete("/:id", PaymentController.delete);


export default router;