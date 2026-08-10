import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from "typeorm";
import { User } from "./User";
import { Appointment } from "./Appointment";
import { Payment } from "./Payment";
import { MedicalRecord } from "./MedicalRecord";

export type ServiceType = "Treatment" | "Lab";

@Entity()
export class Service {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column("decimal", { precision: 10, scale: 2 })
  price: number;

  @Column({ type: "varchar", default: "Treatment" })
  serviceType: ServiceType;

  @Column({ type: "boolean", default: false })
  isPerUnit: boolean;

  @Column({ type: "varchar", nullable: true })
  unit: string;

  @ManyToOne(() => User, (user) => user.services, { eager: true, nullable: true })
  doctor: User;

  @Column({ nullable: true, type: "text" })
  description?: string;

  @OneToMany(() => Appointment, (appointment) => appointment.service)
  appointments?: Appointment[];


  @OneToMany(() => MedicalRecord, (record) => record.services)
  medicalRecords?: MedicalRecord[];
}
