import { Request } from "express";
export declare class AuditLogger {
    static log(req: Request, action: string, module: string, details?: any): Promise<void>;
}
