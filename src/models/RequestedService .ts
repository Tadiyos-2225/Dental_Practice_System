import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from "typeorm";
import { Service } from "./Service";
import { Payment } from "./Payment";
import { MedicalRecord } from "./MedicalRecord";
import { User } from "./User";

@Entity()
export class RequestedService {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ default: "Pending" })
  payment_status: string;

  @Column({ default: "Pending" })
  status: string;

  @ManyToOne(() => Service, { eager: true })
  baseService: Service;

  @Column("decimal", { precision: 10, scale: 2, default: 0 })
  paid_balance: number;

  @Column("decimal", { precision: 10, scale: 2 })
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

  @Column({ nullable: true })
  testName: string;

  @Column({ type: "text", nullable: true })
  result: string;

  @Column({ nullable: true })
  laboratoryName: string;

  @Column({ nullable: true })
  fileUrl: string;
}
