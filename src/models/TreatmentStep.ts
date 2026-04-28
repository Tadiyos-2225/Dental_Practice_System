import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
import { MedicalRecord } from "./MedicalRecord";
import { ProcedureCode } from "./ProcedureCode";

@Entity()
export class TreatmentStep {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => ProcedureCode, { nullable: false })
  procedure: ProcedureCode;

  @Column({ type: "text", nullable: true })
  notes: string;

  @Column({ type: "decimal", precision: 10, scale: 2 })
  cost: number;

  @Column({ default: "Planned" })
  status: "Planned" | "Completed" | "Deferred";

  @Column({ nullable: true })
  toothNumber: string;

  @Column({ nullable: true })
  surface: string;

  @ManyToOne(() => MedicalRecord, (record) => record.treatmentSteps, { onDelete: "CASCADE" })
  medicalRecord: MedicalRecord;

  @CreateDateColumn()
  createdAt: Date;

  @Column({ type: "timestamp", nullable: true })
  completedAt: Date;
}
