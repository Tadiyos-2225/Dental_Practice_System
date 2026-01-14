import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
} from "typeorm";
import { Patient } from "./Patient";
import { User } from "./User";

@Entity()
export class Prescription {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => Patient, (patient) => patient.prescriptions, { onDelete: "CASCADE" })
  patient!: Patient;

  @ManyToOne(() => User, { nullable: true })
  doctor?: User;

  @Column({ type: "text" })
  medication!: string;

  @Column({ type: "text", nullable: true })
  dosage?: string;

  @Column({ type: "text", nullable: true })
  instructions?: string;

  @CreateDateColumn()
  createdAt!: Date;
}
