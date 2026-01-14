import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from "typeorm";

export interface ReportData {
  patientId?: number;
  serviceId?: number;
  paymentId?: number;
  [key: string]: any;
}

@Entity()
export class Report {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  type!: string;

  @Column({ type: "text", nullable: true })
  description?: string;

  @Column({ type: "json", nullable: true })
  data?: ReportData;

  @CreateDateColumn()
  createdAt!: Date;
}
