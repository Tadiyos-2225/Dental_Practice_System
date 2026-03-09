import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { CaseReview, CaseComment } from "../models/CaseReview";
import { Patient } from "../models/Patient";
import { User } from "../models/User";

const caseReviewRepo = AppDataSource.getRepository(CaseReview);
const caseCommentRepo = AppDataSource.getRepository(CaseComment);
const patientRepo = AppDataSource.getRepository(Patient);
const userRepo = AppDataSource.getRepository(User);

export class CaseReviewController {
    static async shareCase(req: Request, res: Response) {
        try {
            const { patientId, reason } = req.body;
            const sharedBy = (req as any).user.id;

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
        } catch (error) {
            console.error("Error sharing case:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }

    static async getAllSharedCases(req: Request, res: Response) {
        try {
            const cases = await caseReviewRepo.find({
                relations: ["patient", "sharedBy", "comments", "comments.author"],
                order: { createdAt: "DESC" }
            });

            return res.status(200).json(cases);
        } catch (error) {
            console.error("Error fetching cases:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }

    static async addComment(req: Request, res: Response) {
        try {
            const { caseId, content } = req.body;
            const authorId = (req as any).user.id;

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
        } catch (error) {
            console.error("Error adding comment:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}
