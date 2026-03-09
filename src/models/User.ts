import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne, CreateDateColumn } from "typeorm";
import { Length, IsEmail } from "class-validator";
import { Role } from "./Role";
import { Patient } from "./Patient";
import { MedicalRecord } from "./MedicalRecord";
import { Service } from "./Service";
import { LabResult } from "./Labresult";
import { Appointment } from "./Appointment";

@Entity()
export class User {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column()
  @Length(3, 50)
  username!: string;

  @Column({ unique: true })
  @IsEmail()
  email!: string;

  @Column()
  password!: string;

  @Column({ type: 'enum', enum: ['Active', 'Pending'], default: 'Pending' })
  status!: 'Active' | 'Pending';

  @Column({ nullable: true })
  refreshToken?: string;

  @Column({ nullable: true })
  resetPasswordToken?: string;

  @Column({ type: "timestamp", nullable: true })
  resetPasswordExpires?: Date;

  @ManyToOne(() => Role, (role) => role.users, { eager: true })
  role!: Role;

  // Relations
  @OneToMany(() => MedicalRecord, (record) => record.doctor)
  medicalRecords?: MedicalRecord[];

  @OneToMany(() => Patient, (patient) => patient.assignedDoctor)
  patients?: Patient[];

  @OneToMany(() => Service, (service) => service.doctor)
  services?: Service[];

  @OneToMany(() => LabResult, (lab) => lab.labUser)
  labResults?: LabResult[];

  @OneToMany(() => Appointment, (appointment) => appointment.doctorUser)
  appointments?: Appointment[];


  @CreateDateColumn()
  createdAt!: Date;
}
