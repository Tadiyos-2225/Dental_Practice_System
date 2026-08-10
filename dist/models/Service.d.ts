import { User } from "./User";
import { Appointment } from "./Appointment";
import { MedicalRecord } from "./MedicalRecord";
export type ServiceType = "Treatment" | "Lab";
export declare class Service {
    id: number;
    name: string;
    price: number;
    serviceType: ServiceType;
    isPerUnit: boolean;
    unit: string;
    doctor: User;
    description?: string;
    appointments?: Appointment[];
    medicalRecords?: MedicalRecord[];
}
