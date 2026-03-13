import { Patient } from "./Patient";
import { MedicalRecord } from "./MedicalRecord";
import { User } from "./User";
import { RequestedService } from "./RequestedService";
export declare class LabResult {
    id: number;
    patient: Patient;
    medicalRecord: MedicalRecord;
    request: RequestedService;
    labUser: User;
    testName: string;
    result?: string;
    laboratoryName?: string;
    fileUrl?: string;
    documents?: {
        filename: string;
        url: string;
    }[];
    isViewedByDoctor: boolean;
    createdAt: Date;
}
