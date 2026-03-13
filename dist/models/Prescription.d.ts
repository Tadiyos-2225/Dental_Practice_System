import { Patient } from "./Patient";
import { User } from "./User";
export declare class Prescription {
    id: number;
    patient: Patient;
    doctor?: User;
    medication: string;
    dosage?: string;
    instructions?: string;
    createdAt: Date;
}
