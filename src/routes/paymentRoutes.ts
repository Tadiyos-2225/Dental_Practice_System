import { Router } from "express";

import { PaymentController } from "../controllers/paymentController"; 


const router = Router();


router.get("/search", PaymentController.searchPaymentsByPatient);

router.get("/filter", PaymentController.filterPayments);

router.get("/", PaymentController.getAllOrTotals);

router.post("/", PaymentController.create);

router.get("/:id", PaymentController.getById);


router.put("/:id", PaymentController.update);

router.delete("/:id", PaymentController.delete);


export default router;