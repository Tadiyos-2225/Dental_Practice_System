"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditLogger = void 0;
const data_source_1 = require("../config/data_source");
const AuditLog_1 = require("../models/AuditLog");
const auditRepo = data_source_1.AppDataSource.getRepository(AuditLog_1.AuditLog);
class AuditLogger {
    static async log(req, action, module, details) {
        try {
            const user = req.user;
            const ipAddress = req.ip || req.socket.remoteAddress || "0.0.0.0";
            const log = auditRepo.create({
                action,
                module,
                details: details ? JSON.stringify(details) : undefined,
                user,
                ipAddress,
            });
            await auditRepo.save(log);
        }
        catch (error) {
            console.error("Failed to save audit log:", error);
        }
    }
}
exports.AuditLogger = AuditLogger;
//# sourceMappingURL=auditLogger.js.map