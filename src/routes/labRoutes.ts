import { Router } from "express";
import { LabController } from "../controllers/labController";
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

router.post("/", upload.single("file"), LabController.createLabResult);
router.put("/:id", upload.single("file"), LabController.updateLabResult);
router.get("/patient/:patientId", LabController.getLabResultsByPatient);
router.get("/record/:recordId", LabController.getLabResultsByRecord);
router.delete("/:id", LabController.deleteLabResult);

export default router;