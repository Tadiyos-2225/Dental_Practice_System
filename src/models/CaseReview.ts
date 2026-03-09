import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, OneToMany } from "typeorm";
import { Patient } from "./Patient";
import { User } from "./User";

@Entity()
export class CaseReview {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Patient)
    patient: Patient;

    @ManyToOne(() => User)
    sharedBy: User;

    @Column("text")
    reason: string;

    @Column({ default: "Open" })
    status: "Open" | "Resolved" | "Archived";

    @CreateDateColumn()
    createdAt: Date;

    @OneToMany(() => CaseComment, (comment) => comment.caseReview)
    comments: CaseComment[];
}

@Entity()
export class CaseComment {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => CaseReview, (caseReview) => caseReview.comments)
    caseReview: CaseReview;

    @ManyToOne(() => User)
    author: User;

    @Column("text")
    content: string;

    @CreateDateColumn()
    createdAt: Date;
}
