import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn
} from "typeorm";
import { Service } from "./Service";
import { Payment } from "./Payment";
import { MedicalRecord } from "./MedicalRecord";
import { Patient } from "./Patient";
import { User } from "./User";

@Entity()
export class RequestedService {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ nullable: true })
  patientId: string; // Changed to string to match Patient UUID

  @ManyToOne(() => Patient, (patient) => patient.services, { onDelete: "CASCADE" })
  @JoinColumn({ name: "patientId" })
  patient: Patient;

  @Column({ default: "Pending" })
  payment_status: string;

  @Column({ default: "Pending" })
  status: string;

  @ManyToOne(() => Service, { eager: true })
  baseService: Service;

  @Column("int", { default: 1 })
  quantity: number;

  @Column("decimal", {
    precision: 10, scale: 2, default: 0, transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value)
    }
  })
  paid_balance: number;

  @Column("decimal", {
    precision: 10, scale: 2, transformer: {
      to: (value: number) => value,
      from: (value: string) => parseFloat(value)
    }
  })
  due_balance: number;

  @Column("decimal", { precision: 10, scale: 2, default: 0 })
  discount: number;

  @OneToMany(() => Payment, (payment) => payment.requestedService)
  payments?: Payment[];

  @ManyToOne(() => MedicalRecord, (record) => record.services)
  medicalRecord: MedicalRecord;

  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: "labUserId" })
  labUser: User | null;

  @Column({ default: "Routine" })
  urgency: "Routine" | "Urgent" | "Emergency";

  @Column({ nullable: true })
  testName: string;

  @Column({ type: "text", nullable: true })
  result: string;

  @Column({ nullable: true })
  laboratoryName: string;

  @Column({ nullable: true })
  fileUrl: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}