import { AppDataSource } from "../config/data_source";
import { AuditLog } from "../models/AuditLog";
import { User } from "../models/User";
import { Request } from "express";

const auditRepo = AppDataSource.getRepository(AuditLog);

export class AuditLogger {
    static async log(req: Request, action: string, module: string, details?: any) {
        try {
            const user = (req as any).user as User;
            const ipAddress = req.ip || req.socket.remoteAddress || "0.0.0.0";

            const log = auditRepo.create({
                action,
                module,
                details: details ? JSON.stringify(details) : undefined,
                user,
                ipAddress,
            });

            await auditRepo.save(log);
        } catch (error) {
            console.error("Failed to save audit log:", error);
        }
    }
}
