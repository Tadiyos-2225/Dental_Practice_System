import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
} from "typeorm";
import { User } from "./User";
import { Appointment } from "./Appointment";
import { Payment } from "./Payment";
import { MedicalRecord } from "./MedicalRecord";
import { RequestedService } from "./RequestedService";

@Entity()
export class Patient {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  firstName: string;

  @Column()
  lastName: string;

  @Column({ type: "enum", enum: ["Male", "Female"], nullable: true })
  gender?: "Male" | "Female";

  @Column({ type: "int", nullable: true })
  age?: number;

  @Column()
  phoneNumber: string;

  @Column({ unique: true })
  cardNumber: string;

  @Column({ nullable: true })
  email?: string;

  @Column({ nullable: true })
  city?: string;

  @Column({ nullable: true })
  subcity?: string;

  @Column({ nullable: true })
  houseNumber?: string;

  @Column("simple-array", { nullable: true })
  allergies?: string[];

  @Column({ type: "text", nullable: true })
  medicalHistory?: string;

  @Column({ type: "text", nullable: true })
  dentalHistory?: string;

  @Column({ type: "timestamp", nullable: true })
  serviceEndDate?: Date;

  @ManyToOne(() => User, (user) => user.patients, { eager: true, nullable: true })
  assignedDoctor?: User;

  @OneToMany(() => Appointment, (appointment) => appointment.patient, { cascade: true })
  appointments?: Appointment[];

  @OneToMany(() => Payment, (payment) => payment.patient)
  payments?: Payment[];

  @OneToMany(() => MedicalRecord, (record) => record.patient, { cascade: true })
  medicalRecords?: MedicalRecord[];

  @Column("simple-json", { nullable: true })
  labResults?: any;

  @Column("simple-json", { nullable: true })
  prescriptions?: any;

  @Column("simple-array", { nullable: true })
  documents?: string[];

  @OneToMany(() => RequestedService, (requestedService) => requestedService.patient)
  services: RequestedService[];

  @Column({ type: "timestamp", default: () => "CURRENT_TIMESTAMP" })
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @Column({ 
    type: "enum", 
    enum: ["New", "Active", "Inactive", "Seen", "Completed", "In Treatment", "Follow-up Required"], 
    default: "New" 
  })
  status: string;
}
