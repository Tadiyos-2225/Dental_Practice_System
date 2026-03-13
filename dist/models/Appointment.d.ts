import { Patient } from "./Patient";
import { Service } from "./Service";
import { User } from "./User";
export declare class Appointment {
    id: number;
    patient: Patient;
    service: Service;
    appointmentDate: Date;
    status: string;
    checkInTime?: Date;
    checkInStatus: "Scheduled" | "Waiting" | "In-Progress" | "Seen";
    notes?: string;
    createdAt: Date;
    doctorUser?: User;
}
