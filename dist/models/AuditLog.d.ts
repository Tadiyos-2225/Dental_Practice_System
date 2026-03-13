import { User } from "./User";
export declare class AuditLog {
    id: number;
    action: string;
    module: string;
    details: string;
    user: User;
    ipAddress: string;
    createdAt: Date;
}
