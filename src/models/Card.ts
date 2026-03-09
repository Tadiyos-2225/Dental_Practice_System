import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from "typeorm";
import { User } from "./User";
import { Appointment } from "./Appointment";
import { Payment } from "./Payment";
import { MedicalRecord } from "./MedicalRecord";

@Entity()
export class Card {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column("decimal", { precision: 10, scale: 2 })
  price: number;

  @ManyToOne(() => User, (user) => user.serviceId, { eager: true, nullable: true })
  doctor: User; 

  @Column({ default: "Pending" })
  status: string;

  @Column({ nullable: true, type: "text" })
  description?: string;

  @OneToMany(() => Appointment, (appointment) => appointment.service)
  appointments?: Appointment[];

  @OneToMany(() => Payment, (payment) => payment.requestedService)
  payments?: Payment[];

  @OneToMany(() => MedicalRecord, (record) => record.services)
  medicalRecords?: MedicalRecord[];
  labResults: any;
}
