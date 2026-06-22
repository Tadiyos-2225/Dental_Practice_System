"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const caseReviewController_1 = require("../controllers/caseReviewController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
// All routes require authentication
router.use((0, authMiddleware_1.authorize)());
router.post("/share", caseReviewController_1.CaseReviewController.shareCase);
router.get("/", caseReviewController_1.CaseReviewController.getAllSharedCases);
router.post("/comment", caseReviewController_1.CaseReviewController.addComment);
router.put("/edit", caseReviewController_1.CaseReviewController.editCase);
router.delete("/:caseId", caseReviewController_1.CaseReviewController.deleteCase);
exports.default = router;
//# sourceMappingURL=caseReviewRoutes.js.map