"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.checkRecordOwnership = exports.checkPatientOwnership = void 0;
const data_source_1 = require("../config/data_source");
const Patient_1 = require("../models/Patient");
const MedicalRecord_1 = require("../models/MedicalRecord");
/**
 * Middleware to check if the user is authorized to perform actions on a Patient.
 * Admins, Super_Admins, and Receptionists have global access.
 * Doctors only have access if they are assigned to the patient.
 */
const checkPatientOwnership = async (req, res, next) => {
    try {
        const user = req.user;
        if (!user)
            return res.status(401).json({ message: "Unauthorized" });
        // Global roles bypass ownership checks
        if (["Admin", "Super_Admin", "Reception"].includes(user.role)) {
            return next();
        }
        const patientId = req.params.patientId || req.body.patientId;
        if (!patientId) {
            // If no target patient is specified, let the controller handle it
            return next();
        }
        if (user.role === "Doctor") {
            const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
            const patient = await patientRepo.findOne({
                where: { id: patientId },
                relations: ["assignedDoctor"],
            });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            if (patient.assignedDoctor?.id !== user.id) {
                return res.status(403).json({ message: "Forbidden: You are not assigned to this patient" });
            }
        }
        next();
    }
    catch (error) {
        console.error("Ownership guard error:", error);
        return res.status(500).json({ message: "Internal server error during authorization" });
    }
};
exports.checkPatientOwnership = checkPatientOwnership;
/**
 * Middleware to check if the user is authorized to perform actions on a Medical Record.
 */
const checkRecordOwnership = async (req, res, next) => {
    try {
        const user = req.user;
        if (!user)
            return res.status(401).json({ message: "Unauthorized" });
        if (["Admin", "Super_Admin", "Reception"].includes(user.role)) {
            return next();
        }
        const recordId = req.params.recordId || req.body.recordId;
        if (!recordId)
            return next();
        if (user.role === "Doctor") {
            const recordRepo = data_source_1.AppDataSource.getRepository(MedicalRecord_1.MedicalRecord);
            const record = await recordRepo.findOne({
                where: { id: recordId },
                relations: ["doctor", "patient", "patient.assignedDoctor"],
            });
            if (!record)
                return res.status(404).json({ message: "Record not found" });
            // Doctor is allowed if they created it OR they are the currently assigned doctor
            const isCreator = record.doctor?.id === user.id;
            const isAssigned = record.patient?.assignedDoctor?.id === user.id;
            if (!isCreator && !isAssigned) {
                return res.status(403).json({ message: "Forbidden: You do not have access to this medical record" });
            }
        }
        next();
    }
    catch (error) {
        console.error("Record ownership guard error:", error);
        return res.status(500).json({ message: "Internal server error during authorization" });
    }
};
exports.checkRecordOwnership = checkRecordOwnership;
//# sourceMappingURL=ownershipGuard.js.map