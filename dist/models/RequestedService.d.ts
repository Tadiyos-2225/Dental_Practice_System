import { Service } from "./Service";
import { Payment } from "./Payment";
import { MedicalRecord } from "./MedicalRecord";
import { Patient } from "./Patient";
import { User } from "./User";
export declare class RequestedService {
    id: number;
    patientId: string;
    patient: Patient;
    payment_status: string;
    status: string;
    baseService: Service;
    quantity: number;
    paid_balance: number;
    due_balance: number;
    discount: number;
    payments?: Payment[];
    medicalRecord: MedicalRecord;
    labUser: User | null;
    urgency: "Routine" | "Urgent" | "Emergency";
    testName: string;
    result: string;
    laboratoryName: string;
    fileUrl: string;
    createdAt: Date;
    updatedAt: Date;
}
