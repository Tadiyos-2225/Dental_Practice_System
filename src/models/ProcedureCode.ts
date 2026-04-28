import { Entity, PrimaryGeneratedColumn, Column } from "typeorm";

@Entity()
export class ProcedureCode {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    code: string; // e.g. "D0120"

    @Column()
    description: string; // e.g. "Periodic Oral Evaluation"

    @Column({ type: "decimal", precision: 10, scale: 2, nullable: true })
    defaultPrice?: number;

    @Column({ nullable: true })
    category?: string; // e.g. "Preventive", "Restorative"
}
