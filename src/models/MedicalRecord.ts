import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, CreateDateColumn } from "typeorm";
import { Patient } from "./Patient";
import { User } from "./User";
import { RequestedService } from "./RequestedService ";
import { Payment } from "./Payment";

@Entity()
export class MedicalRecord {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column({ nullable: true, type: "text" })
  description?: string;

  @Column({ nullable: true })
  prescribedMedicine?: string;

  @Column({ nullable: true })
  dosage?: string;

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
  @OneToMany(() => Payment, (payment) => payment.requestedService)
  payments?: Payment[];

  @CreateDateColumn()
  createdAt: Date;
  labResults: any;
}
