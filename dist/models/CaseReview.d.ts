import { Patient } from "./Patient";
import { User } from "./User";
export declare class CaseReview {
    id: string;
    patient: Patient;
    sharedBy: User;
    reason: string;
    status: "Open" | "Resolved" | "Archived";
    createdAt: Date;
    comments: CaseComment[];
}
export declare class CaseComment {
    id: string;
    caseReview: CaseReview;
    author: User;
    content: string;
    createdAt: Date;
}
