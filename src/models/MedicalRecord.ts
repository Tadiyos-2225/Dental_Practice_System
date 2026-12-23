import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from "typeorm";
import { Patient } from "./Patient";
import { User } from "./User";
import { RequestedService } from "./RequestedService";
import { Payment } from "./Payment";
import { LabResult } from "./Labresult";
import { VitalSign } from "./VitalSign";
import { TreatmentStep } from "./TreatmentStep";

@Entity()
export class MedicalRecord {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ nullable: true, type: "text" })
  description?: string;

  @Column({ nullable: true, type: "text" })
  chiefComplaint?: string;

  @Column({ nullable: true, type: "text" })
  historyOfPresentIllness?: string;

  @Column({ nullable: true, type: "text" })
  pastMedicalHistory?: string;

  @Column({ nullable: true, type: "text" })
  pastDentalHistory?: string;

  @Column({ nullable: true, type: "text" })
  extraOralExamination?: string;

  @Column({ nullable: true, type: "text" })
  intraOralExamination?: string;

  @Column({ nullable: true })
  prescribedMedicine?: string;

  @Column("json", { nullable: true })
  medications?: { drug: string, dosage: string }[];

  @Column({ nullable: true })
  fileUrl?: string;

  @Column({ type: "enum", enum: ["G1", "G2", "G3"], nullable: true })
  mobilityGrading?: "G1" | "G2" | "G3";

  @Column("json", { nullable: true })
  toothData?: any;

  @Column({ nullable: true })
  dosage?: string;

  @Column("json", { nullable: true })
  vitalSigns?: {
    bp?: string;
    pulse?: string;
    temp?: string;
    rr?: string;
    spo2?: string;
    weight?: string;
    height?: string;
    bmi?: string;
  };

  @Column("json", { nullable: true })
  procedures?: {
    name: string;
    notes?: string;
    cost?: number;
    date: Date;
  }[];

  @Column("json", { nullable: true })
  treatmentPlan?: {
    plannedProcedure: string;
    estimatedCost?: number;
    priority?: "Low" | "Medium" | "High";
    serviceId?: number;
  }[];

  @ManyToOne(() => Patient, (patient) => patient.medicalRecords, { nullable: false })
  patient: Patient;

  @ManyToOne(() => User, (doctor) => doctor.medicalRecords, { nullable: false })
  doctor: User;

  // ✅ Correct relation: one record can have many requested services
  @OneToMany(() => RequestedService, (requestedService) => requestedService.medicalRecord, { cascade: true })
  services?: RequestedService[];

  @Column({ type: "json", nullable: true })
  documents?: { filename: string; url: string }[];

  @Column({ type: "json", nullable: true })
  files?: { filename: string; url: string }[];


  @CreateDateColumn()
  createdAt: Date;
  @OneToMany(() => LabResult, (labResult) => labResult.medicalRecord)
  labResults?: LabResult[];

  @OneToMany(() => VitalSign, (vital) => vital.medicalRecord)
  vitals: VitalSign[];

  @OneToMany(() => TreatmentStep, (step) => step.medicalRecord)
  treatmentSteps: TreatmentStep[];
}
