import { Patient } from "./Patient";
import { Service } from "./Service";
import { User } from "./User";
import { Operatory } from "./Operatory";
export declare class Appointment {
    id: number;
    patient: Patient;
    service: Service;
    appointmentDate: Date;
    duration: number;
    endTime?: Date;
    operatory?: Operatory;
    status: string;
    checkInTime?: Date;
    checkInStatus: "Scheduled" | "Waiting" | "In-Progress" | "Seen";
    notes?: string;
    createdAt: Date;
    doctorUser?: User;
}
