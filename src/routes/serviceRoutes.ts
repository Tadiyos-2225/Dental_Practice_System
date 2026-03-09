import { Router } from "express";
import { ServiceController } from "../controllers/serviceController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.use(authorize());

router.post("/", new ServiceController().create);
router.get("/", new ServiceController().getAll);
router.get("/:id", new ServiceController().getById);
router.put("/:id", new ServiceController().update);
router.delete("/:id", new ServiceController().delete);
router.get("/patient/:patientId", ServiceController.getServicesByPatient);

export default router;