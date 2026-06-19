  import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
  import { Patient } from "./Patient";
  import { Service } from "./Service";
  import { RequestedService } from "./RequestedService";

  @Entity()
  export class Payment {
    @PrimaryGeneratedColumn("uuid")
    id: string;

    @ManyToOne(() => Patient, (patient) => patient.payments, { onDelete: "CASCADE" })
    patient: Patient;


    @ManyToOne(() => RequestedService, (requestedService) => requestedService.payments, { eager: true, onDelete: "CASCADE", }) requestedService: RequestedService;

    @Column("decimal", { precision: 10, scale: 2 })
    amountPaid: number;

    @Column("decimal", { precision: 10, scale: 2 })
    serviceCost: number;

    @Column("decimal", { precision: 10, scale: 2 })
    remainingBalance: number;

    @Column({ type: "varchar", default: "Cash" })
    method: string;

    @Column({ type: "varchar", nullable: true })
    bankName: string;

    @Column({ type: "varchar", nullable: true })
    ftNumber: string; // Bank Transaction ID
    
    @Column({ type: "varchar", nullable: true })
    companyName: string; // For Credit payments
    
    @Column({ type: "text", nullable: true })
    note: string; // For Credit payments

    @CreateDateColumn()
    createdAt: Date;
  }
