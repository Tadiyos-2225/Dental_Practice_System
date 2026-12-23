import { Patient } from "./Patient";
import { User } from "./User";
import { RequestedService } from "./RequestedService";
import { LabResult } from "./Labresult";
import { VitalSign } from "./VitalSign";
import { TreatmentStep } from "./TreatmentStep";
export declare class MedicalRecord {
    id: string;
    description?: string;
    chiefComplaint?: string;
    historyOfPresentIllness?: string;
    pastMedicalHistory?: string;
    pastDentalHistory?: string;
    extraOralExamination?: string;
    intraOralExamination?: string;
    prescribedMedicine?: string;
    medications?: {
        drug: string;
        dosage: string;
    }[];
    fileUrl?: string;
    mobilityGrading?: "G1" | "G2" | "G3";
    toothData?: any;
    dosage?: string;
    vitalSigns?: {
        bp?: string;
        pulse?: string;
        temp?: string;
        rr?: string;
        spo2?: string;
        weight?: string;
        height?: string;
        bmi?: string;
    };
    procedures?: {
        name: string;
        notes?: string;
        cost?: number;
        date: Date;
    }[];
    treatmentPlan?: {
        plannedProcedure: string;
        estimatedCost?: number;
        priority?: "Low" | "Medium" | "High";
        serviceId?: number;
    }[];
    patient: Patient;
    doctor: User;
    services?: RequestedService[];
    documents?: {
        filename: string;
        url: string;
    }[];
    files?: {
        filename: string;
        url: string;
    }[];
    createdAt: Date;
    labResults?: LabResult[];
    vitals: VitalSign[];
    treatmentSteps: TreatmentStep[];
}
