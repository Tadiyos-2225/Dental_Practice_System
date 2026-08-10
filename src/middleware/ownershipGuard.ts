import { Request, Response, NextFunction } from "express";
import { AppDataSource } from "../config/data_source";
import { Patient } from "../models/Patient";
import { MedicalRecord } from "../models/MedicalRecord";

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

        // Handle both cases: role as string OR role as object with name property
        const userRole = typeof user.role === "object" && user.role !== null 
            ? user.role.name 
            : user.role;
        
        console.log("🔍 checkPatientOwnership - userRole:", userRole);

        // Global roles bypass ownership checks
        const allowedRoles = ["Admin", "Super_Admin", "Reception", "Pharmacist", "Cashier", "Lab Technician", "Nurse"];
        
        if (allowedRoles.includes(userRole)) {
            return next();
        }

        const patientId = req.params.patientId || req.body.patientId;
        if (!patientId) {
            // If no target patient is specified, let the controller handle it
            return next();
        }

        if (userRole === "Doctor") {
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

        // Handle both cases: role as string OR role as object with name property
        const userRole = typeof user.role === "object" && user.role !== null 
            ? user.role.name 
            : user.role;
        
        console.log("🔍 checkRecordOwnership - userRole:", userRole);

        const allowedRoles = ["Admin", "Super_Admin", "Reception", "Pharmacist", "Cashier", "Lab Technician"];
        
        if (allowedRoles.includes(userRole)) {
            return next();
        }

        const recordId = req.params.recordId || req.body.recordId;
        if (!recordId) return next();

        if (userRole === "Doctor") {
            const recordRepo = AppDataSource.getRepository(MedicalRecord);
            const record = await recordRepo.findOne({
                where: { id: recordId },
                relations: ["doctor", "patient", "patient.assignedDoctor"],
            });

            if (!record) return res.status(404).json({ message: "Record not found" });

            // Doctor is allowed if they created it OR they are the currently assigned doctor
            const isCreator = record.doctor?.id === user.id;
            const isAssigned = record.patient?.assignedDoctor?.id === user.id;

            if (!isCreator && !isAssigned) {
                return res.status(403).json({ message: "Forbidden: You do not have access to this medical record" });
            }
        }

        next();
    } catch (error) {
        console.error("Record ownership guard error:", error);
        return res.status(500).json({ message: "Internal server error during authorization" });
    }
};
