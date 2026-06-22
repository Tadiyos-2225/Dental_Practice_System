import { Router } from "express";
import { CaseReviewController } from "../controllers/caseReviewController";
import { authorize } from "../middleware/authMiddleware";

const router = Router();

// All routes require authentication
router.use(authorize());

router.post("/share", CaseReviewController.shareCase);
router.get("/", CaseReviewController.getAllSharedCases);
router.post("/comment", CaseReviewController.addComment);
router.put("/edit", CaseReviewController.editCase);
router.delete("/:caseId", CaseReviewController.deleteCase);

export default router;
