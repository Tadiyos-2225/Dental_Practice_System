import { MedicalRecord } from "./MedicalRecord";
import { ProcedureCode } from "./ProcedureCode";
export declare class TreatmentStep {
    id: number;
    procedure: ProcedureCode;
    notes: string;
    cost: number;
    status: "Planned" | "Completed" | "Deferred";
    toothNumber: string;
    surface: string;
    medicalRecord: MedicalRecord;
    createdAt: Date;
    completedAt: Date;
}
