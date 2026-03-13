"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const labController_1 = require("../controllers/labController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const router = (0, express_1.Router)();
const storage = multer_1.default.diskStorage({
    destination: (req, file, cb) => {
        const uploadPath = "uploads/lab-results/";
        if (!fs_1.default.existsSync(uploadPath)) {
            fs_1.default.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
        cb(null, "lab-" + uniqueSuffix + path_1.default.extname(file.originalname));
    }
});
const upload = (0, multer_1.default)({ storage: storage });
router.use((0, authMiddleware_1.authorize)());
router.get("/pending", labController_1.LabController.getPendingLabRequests);
router.post("/", upload.fields([{ name: "file", maxCount: 1 }, { name: "files", maxCount: 10 }]), labController_1.LabController.createLabResult);
router.put("/:id", upload.fields([{ name: "file", maxCount: 1 }, { name: "files", maxCount: 10 }]), labController_1.LabController.updateLabResult);
router.get("/patient/:patientId", labController_1.LabController.getLabResultsByPatient);
router.get("/stats/unviewed/:doctorId", labController_1.LabController.getUnviewedCount);
router.patch("/mark-viewed/:id", labController_1.LabController.markAsViewed);
router.get("/record/:recordId", labController_1.LabController.getLabResultsByRecord);
router.delete("/:id", labController_1.LabController.deleteLabResult);
router.get("/completed", labController_1.LabController.getCompletedResults);
router.get("/all", labController_1.LabController.getAllLabResults);
exports.default = router;
//# sourceMappingURL=labRoutes.js.map