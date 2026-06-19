import { Patient } from "./Patient";
import { RequestedService } from "./RequestedService";
export declare class Payment {
    id: string;
    patient: Patient;
    requestedService: RequestedService;
    amountPaid: number;
    serviceCost: number;
    remainingBalance: number;
    method: string;
    bankName: string;
    ftNumber: string;
    companyName: string;
    note: string;
    createdAt: Date;
}
