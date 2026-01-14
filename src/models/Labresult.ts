import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from "typeorm";
import { Patient } from "./Patient";

@Entity()
export class LabResult {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Patient, (patient) => patient.labResults, { onDelete: "CASCADE" })
  patient!: Patient;

  @Column()
  testName!: string;

  @Column({ type: "text" })
  result!: string;

  @Column({ type: "text", nullable: true })
  remarks?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
