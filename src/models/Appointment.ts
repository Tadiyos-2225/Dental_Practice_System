import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
import { Patient } from "./Patient";
import { Service } from "./Service";
import { User } from "./User";
import { Operatory } from "./Operatory";

@Entity()
export class Appointment {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Patient, (patient) => patient.appointments)
  patient !: Patient;


  @ManyToOne(() => Service, (service) => service.appointments)
  service: Service;

  @Column({ type: "timestamp" })
  appointmentDate: Date;

  @Column({ type: "int", default: 30 })
  duration: number; // in minutes

  @Column({ type: "timestamp", nullable: true })
  endTime?: Date;

  @ManyToOne(() => Operatory, (operatory) => operatory.appointments, { nullable: true })
  operatory?: Operatory;

  @Column({ default: "Pending" })
  status: string;

  @Column({ nullable: true, type: "timestamp" })
  checkInTime?: Date;

  @Column({ default: "Scheduled" })
  checkInStatus: "Scheduled" | "Waiting" | "In-Progress" | "Seen";

  @Column({ nullable: true, type: "text" })
  notes?: string;

  @CreateDateColumn()
  createdAt: Date;

  @ManyToOne(() => User, (user) => user.appointments, { nullable: true })
  doctorUser?: User;
}
