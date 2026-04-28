import { MedicalRecord } from "./MedicalRecord";
import { Patient } from "./Patient";
export declare class VitalSign {
    id: number;
    bp_systolic: number;
    bp_diastolic: number;
    pulse: number;
    temp: number;
    rr: number;
    spo2: number;
    weight: number;
    height: number;
    bmi: number;
    medicalRecord: MedicalRecord;
    patient: Patient;
    createdAt: Date;
}
