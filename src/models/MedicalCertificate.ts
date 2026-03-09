import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn } from "typeorm";
import { Patient } from "./Patient";
import { User } from "./User";
import { MedicalRecord } from "./MedicalRecord";

@Entity()
export class MedicalCertificate {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @Column({ type: "enum", enum: ["Sick Leave", "Medical Fitness", "Referral", "Prescription"], default: "Sick Leave" })
    type: "Sick Leave" | "Medical Fitness" | "Referral" | "Prescription";

    @Column({ type: "simple-json", nullable: true })
    medications: { drug: string; dosage: string }[];

    @Column({ type: "date", nullable: true })
    startDate: string;

    @Column({ type: "date", nullable: true })
    endDate: string;

    @Column({ type: "text", nullable: true })
    diagnosis: string;

    @Column({ type: "text", nullable: true })
    recommendations: string;

    @Column({ type: "text", nullable: true })
    referralTo: string; // Used for Referral type

    @Column({ type: "int", nullable: true })
    restDays: number;

    @ManyToOne(() => Patient, { nullable: false, onDelete: "CASCADE" })
    patient: Patient;

    @ManyToOne(() => User, { nullable: false })
    doctor: User;

    @ManyToOne(() => MedicalRecord, { nullable: true, onDelete: "SET NULL" })
    medicalRecord: MedicalRecord;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
