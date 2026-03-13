import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  OneToOne,
  JoinColumn,
} from "typeorm";
import { Patient } from "./Patient";
import { MedicalRecord } from "./MedicalRecord";
import { User } from "./User";
import { RequestedService } from "./RequestedService";

@Entity()
export class LabResult {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Patient, (patient) => patient.labResults, { onDelete: "CASCADE" })
  patient!: Patient;

  @ManyToOne(() => MedicalRecord, (record) => record.labResults, { onDelete: "CASCADE" })
  medicalRecord!: MedicalRecord;

  @OneToOne(() => RequestedService)
  @JoinColumn()
  request: RequestedService;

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

  @Column("json", { nullable: true })
  documents?: { filename: string; url: string }[];

  @Column({ default: false })
  isViewedByDoctor: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
