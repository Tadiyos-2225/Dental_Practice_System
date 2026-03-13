import { Patient } from "./Patient";
import { User } from "./User";
import { MedicalRecord } from "./MedicalRecord";
export declare class MedicalCertificate {
    id: string;
    type: "Sick Leave" | "Medical Fitness" | "Referral" | "Prescription";
    medications: {
        drug: string;
        dosage: string;
    }[];
    startDate: string;
    endDate: string;
    diagnosis: string;
    recommendations: string;
    referralTo: string;
    restDays: number;
    patient: Patient;
    doctor: User;
    medicalRecord: MedicalRecord;
    createdAt: Date;
    updatedAt: Date;
}
