import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn, JoinColumn, OneToOne } from "typeorm";
import { Patient } from "./Patient";

@Entity()
export class PatientIntake {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @OneToOne(() => Patient, { onDelete: "CASCADE" })
    @JoinColumn()
    patient: Patient;

    // ABOUT YOU SECTION
    @Column({ nullable: true })
    preferredName: string;

    @Column({ nullable: true })
    maritalStatus: string;

    @Column({ nullable: true })
    homePhone: string;

    @Column({ nullable: true })
    workPhone: string;

    @Column({ nullable: true })
    cellPhone: string;

    @Column({ nullable: true })
    preferredContact: "Text" | "Call" | "Email";

    @Column({ type: "boolean", default: false })
    consentPromotions: boolean;

    @Column({ nullable: true })
    reasonForVisit: "Check-up" | "Cleaning" | "Toothache" | "Other";

    @Column({ nullable: true })
    referredBy: string; // Tv, Radio, Facebook, Instagram, Tiktok, Previous Patient, Outside Sign, Mail, Neighbor, Other

    // MEDICAL HISTORY
    @Column({ type: "boolean", default: false })
    everBeenHospitalized: boolean;

    @Column({ type: "text", nullable: true })
    hospitalizationReason: string;

    @Column({ nullable: true })
    hospitalizationYear: string;

    @Column({ type: "text", nullable: true })
    currentMedications: string;

    @Column({ type: "boolean", default: false })
    useTobacco: boolean;

    @Column({ type: "boolean", default: false })
    anyAllergies: boolean;

    @Column({ type: "text", nullable: true })
    allergyDetails: string;

    @Column({ type: "boolean", default: false })
    anemiaOrBleedAbnormally: boolean;

    // DISEASE CHECKLIST (Stored as JSON or individual booleans - booleans preferred for clarity)
    @Column({ type: "boolean", default: false })
    highBloodPressure: boolean;
    @Column({ type: "boolean", default: false })
    asthma: boolean;
    @Column({ type: "boolean", default: false })
    cancer: boolean;
    @Column({ type: "boolean", default: false })
    diabetes: boolean;
    @Column({ type: "boolean", default: false })
    epilepsy: boolean;
    @Column({ type: "boolean", default: false })
    gastrointestinalDisease: boolean;
    @Column({ type: "boolean", default: false })
    heartMurmur: boolean;
    @Column({ type: "boolean", default: false })
    heartProblems: boolean;
    @Column({ type: "boolean", default: false })
    hepatitisA_B_C: boolean;
    @Column({ type: "boolean", default: false })
    aids_hiv: boolean;
    @Column({ type: "boolean", default: false })
    jaundice: boolean;
    @Column({ type: "boolean", default: false })
    kidneyDisease: boolean;
    @Column({ type: "boolean", default: false })
    mentalIllness: boolean;
    @Column({ type: "boolean", default: false })
    rheumaticFever: boolean;
    @Column({ type: "boolean", default: false })
    stroke: boolean;
    @Column({ type: "boolean", default: false })
    tuberculosis: boolean;
    @Column({ type: "boolean", default: false })
    thyroidDisease: boolean;
    @Column({ type: "boolean", default: false })
    ulcers: boolean;

    @Column({ type: "text", nullable: true })
    medicalNotes: string;

    @Column({ type: "boolean", default: false })
    isPregnant: boolean;

    @Column({ type: "boolean", default: false })
    otherMedicalProblems: boolean;

    @Column({ type: "text", nullable: true })
    otherMedicalProblemDetails: string;

    // DENTAL HISTORY
    @Column({ type: "boolean", default: false })
    difficultiesPastTreatment: boolean;

    @Column({ type: "int", nullable: true })
    anxietyScale: number; // 1-10

    @Column({ nullable: true })
    lastDentalVisit: string;

    @Column({ type: "text", nullable: true })
    lastVisitTreatment: string;

    @Column({ type: "boolean", default: false })
    painSensitivity: boolean;

    @Column({ type: "boolean", default: false })
    jawJointProblems: boolean;

    @Column({ type: "boolean", default: false })
    bleedingGums: boolean;

    @Column({ type: "boolean", default: false })
    badBreath: boolean;

    @Column({ type: "boolean", default: false })
    headaches: boolean;

    @Column({ type: "boolean", default: false })
    grindTeeth: boolean;

    @Column({ type: "boolean", default: false })
    happyWithSmile: boolean;

    @Column({ type: "int", nullable: true })
    smileRating: number; // 1-10

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
