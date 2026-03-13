"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const serviceController_1 = require("../controllers/serviceController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.use((0, authMiddleware_1.authorize)());
router.post("/", new serviceController_1.ServiceController().create);
router.get("/", new serviceController_1.ServiceController().getAll);
router.get("/:id", new serviceController_1.ServiceController().getById);
router.put("/:id", new serviceController_1.ServiceController().update);
router.delete("/:id", new serviceController_1.ServiceController().delete);
router.get("/patient/:patientId", serviceController_1.ServiceController.getServicesByPatient);
exports.default = router;
//# sourceMappingURL=serviceRoutes.js.map