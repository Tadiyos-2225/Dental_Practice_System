export interface ReportData {
    patientId?: number;
    serviceId?: number;
    paymentId?: number;
    [key: string]: any;
}
export declare class Report {
    id: number;
    type: string;
    description?: string;
    data?: ReportData;
    createdAt: Date;
}
