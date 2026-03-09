import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from "typeorm";
import { MedicalRecord } from "./MedicalRecord";
import { Patient } from "./Patient";


@Entity()
export class MedicalFile {
  @PrimaryGeneratedColumn("uuid")
  id: string;

  @Column()
  filename: string;

  @Column()
  url: string;

  @ManyToOne(() => MedicalRecord, (record) => record.files, { nullable: false })
  medicalRecord: MedicalRecord;
  @ManyToOne(() => Patient, { nullable: true })
  patient?: Patient;

  @CreateDateColumn()
  uploadedAt: Date;
}
