import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
import { MedicalRecord } from "./MedicalRecord";
import { Patient } from "./Patient";

@Entity()
export class VitalSign {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  bp_systolic: number;

  @Column({ nullable: true })
  bp_diastolic: number;

  @Column({ nullable: true })
  pulse: number;

  @Column({ type: "decimal", precision: 4, scale: 1, nullable: true })
  temp: number; // Celsius

  @Column({ nullable: true })
  rr: number; // Respiratory Rate

  @Column({ nullable: true })
  spo2: number;

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  weight: number; // kg

  @Column({ type: "decimal", precision: 5, scale: 2, nullable: true })
  height: number; // cm

  @Column({ type: "decimal", precision: 4, scale: 1, nullable: true })
  bmi: number;

  @ManyToOne(() => MedicalRecord, (record) => record.vitals, { onDelete: "CASCADE" })
  medicalRecord: MedicalRecord;

  @ManyToOne(() => Patient, { nullable: false })
  patient: Patient;

  @CreateDateColumn()
  createdAt: Date;
}
