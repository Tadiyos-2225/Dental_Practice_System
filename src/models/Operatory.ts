import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from "typeorm";
import { Appointment } from "./Appointment";

@Entity()
export class Operatory {
    @PrimaryGeneratedColumn()
    id: number;

    @Column()
    name: string; // e.g. "Chair 1", "Surgery Room A"

    @Column({ default: true })
    isActive: boolean;

    @OneToMany(() => Appointment, (appointment) => appointment.operatory)
    appointments: Appointment[];
}
