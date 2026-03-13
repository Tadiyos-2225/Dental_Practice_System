import { Router } from "express";
import { LabController } from "../controllers/labController";
import { authorize } from "../middleware/authMiddleware";
import multer from "multer";
import path from "path";
import fs from "fs";

const router = Router();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = "uploads/lab-results/";

    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, "lab-" + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage: storage });

router.use(authorize());

router.get("/pending", LabController.getPendingLabRequests);
router.post("/", upload.fields([{ name: "file", maxCount: 1 }, { name: "files", maxCount: 10 }]), LabController.createLabResult);
router.put("/:id", upload.fields([{ name: "file", maxCount: 1 }, { name: "files", maxCount: 10 }]), LabController.updateLabResult);
router.get("/patient/:patientId", LabController.getLabResultsByPatient);
router.get("/stats/unviewed/:doctorId", LabController.getUnviewedCount);
router.patch("/mark-viewed/:id", LabController.markAsViewed);
router.get("/record/:recordId", LabController.getLabResultsByRecord);
router.delete("/:id", LabController.deleteLabResult);
router.get("/completed", LabController.getCompletedResults);
router.get("/all", LabController.getAllLabResults);
export default router;
