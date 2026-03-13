import { Role } from "./Role";
import { Patient } from "./Patient";
import { MedicalRecord } from "./MedicalRecord";
import { Service } from "./Service";
import { LabResult } from "./Labresult";
import { Appointment } from "./Appointment";
export declare class User {
    id: string;
    username: string;
    email: string;
    password: string;
    status: 'Active' | 'Pending';
    refreshToken?: string;
    resetPasswordToken?: string;
    resetPasswordExpires?: Date;
    role: Role;
    medicalRecords?: MedicalRecord[];
    patients?: Patient[];
    services?: Service[];
    labResults?: LabResult[];
    appointments?: Appointment[];
    createdAt: Date;
}
