"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CaseReviewController = void 0;
const data_source_1 = require("../config/data_source");
const CaseReview_1 = require("../models/CaseReview");
const Patient_1 = require("../models/Patient");
const User_1 = require("../models/User");
const caseReviewRepo = data_source_1.AppDataSource.getRepository(CaseReview_1.CaseReview);
const caseCommentRepo = data_source_1.AppDataSource.getRepository(CaseReview_1.CaseComment);
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
class CaseReviewController {
    static async shareCase(req, res) {
        try {
            const { patientId, reason } = req.body;
            const sharedBy = req.user.id;
            const patient = await patientRepo.findOneBy({ id: patientId });
            const doctor = await userRepo.findOneBy({ id: sharedBy });
            if (!patient || !doctor) {
                return res.status(404).json({ message: "Patient or Doctor not found" });
            }
            const caseReview = caseReviewRepo.create({
                patient,
                sharedBy: doctor,
                reason,
                status: "Open"
            });
            await caseReviewRepo.save(caseReview);
            return res.status(201).json({
                message: "Case shared successfully for review",
                caseReview
            });
        }
        catch (error) {
            console.error("Error sharing case:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async getAllSharedCases(req, res) {
        try {
            const cases = await caseReviewRepo.find({
                relations: ["patient", "sharedBy", "comments", "comments.author"],
                order: { createdAt: "DESC" }
            });
            return res.status(200).json(cases);
        }
        catch (error) {
            console.error("Error fetching cases:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async addComment(req, res) {
        try {
            const { caseId, content } = req.body;
            const authorId = req.user.id;
            const caseReview = await caseReviewRepo.findOneBy({ id: caseId });
            const author = await userRepo.findOneBy({ id: authorId });
            if (!caseReview || !author) {
                return res.status(404).json({ message: "Case or Author not found" });
            }
            const comment = caseCommentRepo.create({
                caseReview,
                author,
                content
            });
            await caseCommentRepo.save(comment);
            return res.status(201).json({
                message: "Comment added successfully",
                comment
            });
        }
        catch (error) {
            console.error("Error adding comment:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}
exports.CaseReviewController = CaseReviewController;
//# sourceMappingURL=caseReviewController.js.map