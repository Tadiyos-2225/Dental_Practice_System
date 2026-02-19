import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from "typeorm";
import { Patient } from "./Patient";
import { MedicalRecord } from "./MedicalRecord";
import { User } from "./User";

@Entity()
export class LabResult {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Patient, (patient) => patient.labResults, { onDelete: "CASCADE" })
  patient!: Patient;

  @ManyToOne(() => MedicalRecord, (record) => record.labResults, { onDelete: "CASCADE" })
  medicalRecord!: MedicalRecord;

  // ✅ Lab technician who added this result
  @ManyToOne(() => User, (user) => user.labResults, { eager: true })
  labUser!: User;

  @Column()
  testName!: string;

  @Column({ type: "text", nullable: true })
  result?: string;

  @Column({ nullable: true })
  laboratoryName?: string;

  @Column({ nullable: true })
  fileUrl?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
