import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
import { MedicalRecord } from "./MedicalRecord";
import { User } from "./User";

@Entity()
export class MedicalNote {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  content: string;

  @ManyToOne(() => MedicalRecord, (record) => record.notes, { nullable: false })
  medicalRecord: MedicalRecord;

  @ManyToOne(() => User, { nullable: false })
  author: User;

  @CreateDateColumn()
  createdAt: Date;
}
