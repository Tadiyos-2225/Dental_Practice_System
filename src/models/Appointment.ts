import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
import { Patient } from "./Patient";
import { Service } from "./Service";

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

  @Column({ default: "Pending" })
  status: string; // Pending | Confirmed | Completed | Cancelled

  @CreateDateColumn()
  createdAt: Date;
    doctor: any;
    
}
  