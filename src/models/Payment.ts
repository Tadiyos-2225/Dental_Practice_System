import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
import { Patient } from "./Patient";
import { Service } from "./Service";

@Entity()
export class Payment {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @ManyToOne(() => Patient, (patient) => patient.payments, { onDelete: "CASCADE" })
  patient: Patient;

  @ManyToOne(() => Service, (service) => service.payments, { onDelete: "CASCADE" })
  service: Service;

  @Column("decimal", { precision: 10, scale: 2 })
  amountPaid: number;

  @Column("decimal", { precision: 10, scale: 2 })
  serviceCost: number;

  @Column("decimal", { precision: 10, scale: 2 })
  remainingBalance: number;

  @CreateDateColumn()
  createdAt: Date;
}
