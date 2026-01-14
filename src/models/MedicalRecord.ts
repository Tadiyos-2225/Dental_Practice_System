import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  OneToMany,
  CreateDateColumn,
  ManyToMany,
  JoinColumn,
  JoinTable,
} from "typeorm";
import { Patient } from "./Patient";
import { User } from "./User";
import { Service } from "./Service";

import { MedicalNote } from "./MedicalNote";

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

  @ManyToMany(() => Service, (service) => service.medicalRecords, { nullable: true })
  @JoinTable()
  services?: Service[];



  @OneToMany(() => MedicalNote, (note) => note.medicalRecord, { cascade: true })
  notes?: MedicalNote[];

@Column({ type: "json", nullable: true })
documents?: { filename: string; url: string }[];
  @Column({ type: "json", nullable: true })
files: { filename: string; url: string }[];

  @CreateDateColumn()
  createdAt: Date;
  
}
