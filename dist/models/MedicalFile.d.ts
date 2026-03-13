import { MedicalRecord } from "./MedicalRecord";
import { Patient } from "./Patient";
export declare class MedicalFile {
    id: string;
    filename: string;
    url: string;
    medicalRecord: MedicalRecord;
    patient?: Patient;
    uploadedAt: Date;
}
