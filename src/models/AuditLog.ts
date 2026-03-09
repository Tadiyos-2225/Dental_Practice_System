import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from "typeorm";
import { User } from "./User";

@Entity("audit_logs")
export class AuditLog {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    action: string; // e.g. "DELETE_PATIENT", "UPDATE_PAYMENT", "RESET_PASSWORD"

    @Column()
    module: string; // e.g. "PATIENTS", "PAYMENTS", "USERS"

    @Column({ type: "text", nullable: true })
    details: string; // JSON string with affected IDs or old/new values

    @ManyToOne(() => User, { nullable: true })
    user: User;

    @Column({ nullable: true })
    ipAddress: string;

    @CreateDateColumn()
    createdAt: Date;
}
