import { User } from "./User";
import { Appointment } from "./Appointment";
import { Payment } from "./Payment";
import { MedicalRecord } from "./MedicalRecord";
export declare class Card {
    id: number;
    name: string;
    price: number;
    doctor: User;
    status: string;
    description?: string;
    appointments?: Appointment[];
    payments?: Payment[];
    medicalRecords?: MedicalRecord[];
    labResults: any;
}
