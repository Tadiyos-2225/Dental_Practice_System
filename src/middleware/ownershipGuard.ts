import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../config/data_source";
import { Patient } from "../models/Patient";
import { MedicalRecord } from "../models/MedicalRecord";
import { RoleEnum } from "../enums/Role_Enums";

const normalizeRole = (role: any): string => {
    if (!role) return "";
    if (typeof role === "object" && role !== null && role.name) {
        return String(role.name).trim().toLowerCase();
    }
    return String(role).trim().toLowerCase();
};

const ROLE = {
    ADMIN: RoleEnum.ADMIN.toLowerCase(),
    DOCTOR: RoleEnum.DOCTOR.toLowerCase(),
    RECEPTION: RoleEnum.RECEPTION.toLowerCase(),
    LAB_TECHNICIAN: RoleEnum.LAB_TECHNICIAN.toLowerCase(),
    PHARMACIST: RoleEnum.PHARMACIST.toLowerCase(),
    CASHIER: RoleEnum.CASHIER.toLowerCase(),
    SUPER_ADMIN: "super_admin",
    NURSE: "nurse",
};

const GLOBAL_ACCESS_ROLES = [
    ROLE.ADMIN, 
    ROLE.SUPER_ADMIN, 
    ROLE.RECEPTION, 
    ROLE.PHARMACIST, 
    ROLE.CASHIER, 
    ROLE.LAB_TECHNICIAN, 
    ROLE.NURSE
];

/**
 * Middleware to check if the user is authorized to perform actions on a Patient.
 * Admins, Super_Admins, and Receptionists have global access.
 * Doctors only have access if they are assigned to the patient.
 */
export const checkPatientOwnership = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = (req as any).user;
        console.log("🔍 checkPatientOwnership - user:", user);
        
        if (!user) return res.status(401).json({ message: "Unauthorized" });

        const userRole = normalizeRole(user.role);
        console.log("🔍 checkPatientOwnership - userRole:", userRole);

        // Global roles bypass ownership checks
        if (GLOBAL_ACCESS_ROLES.includes(userRole)) {
            return next();
        }

        const patientId = req.params.patientId || req.body.patientId;
        if (!patientId) {
            // If no target patient is specified, let the controller handle it
            return next();
        }

        if (userRole === ROLE.DOCTOR) {
            const patientRepo = AppDataSource.getRepository(Patient);
            const patient = await patientRepo.findOne({
                where: { id: patientId },
                relations: ["assignedDoctor"],
            });

            if (!patient) return res.status(404).json({ message: "Patient not found" });

            if (patient.assignedDoctor?.id !== user.id) {
                return res.status(403).json({ message: "Forbidden: You are not assigned to this patient" });
            }
        }

        next();
    } catch (error) {
        console.error("Ownership guard error:", error);
        return res.status(500).json({ message: "Internal server error during authorization" });
    }
};

/**
 * Middleware to check if the user is authorized to perform actions on a Medical Record.
 */
export const checkRecordOwnership = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = (req as any).user;
        console.log("🔍 checkRecordOwnership - user:", user);
        
        if (!user) return res.status(401).json({ message: "Unauthorized" });

        const userRole = normalizeRole(user.role);
        console.log("🔍 checkRecordOwnership - userRole:", userRole);

        // Global roles bypass ownership checks
        if (GLOBAL_ACCESS_ROLES.includes(userRole)) {
            return next();
        }

        const recordId = req.params.recordId || req.body.recordId;
        if (!recordId) return next();

        if (userRole === ROLE.DOCTOR || userRole === ROLE.NURSE) {
            const recordRepo = AppDataSource.getRepository(MedicalRecord);
            const record = await recordRepo.findOne({
                where: { id: recordId },
                relations: ["doctor", "patient", "patient.assignedDoctor"],
            });

            if (!record) return res.status(404).json({ message: "Record not found" });

            // Doctor/Nurse is allowed if they created it OR they are the currently assigned doctor
            const isCreator = record.doctor?.id === user.id;
            const isAssigned = record.patient?.assignedDoctor?.id === user.id;

            if (!isCreator && !isAssigned) {
                console.log(`❌ Record access denied: user=${user.id}, creator=${record.doctor?.id}, assigned=${record.patient?.assignedDoctor?.id}`);
                return res.status(403).json({ message: "Forbidden: You do not have access to this medical record" });
            }
        }

        next();
    } catch (error) {
        console.error("Record ownership guard error:", error);
        return res.status(500).json({ message: "Internal server error during authorization" });
    }
};
