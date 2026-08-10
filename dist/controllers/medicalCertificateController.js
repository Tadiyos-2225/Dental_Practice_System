"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MedicalCertificateController = void 0;
const data_source_1 = require("../config/data_source");
const MedicalCertificate_1 = require("../models/MedicalCertificate");
const Patient_1 = require("../models/Patient");
const User_1 = require("../models/User");
const MedicalRecord_1 = require("../models/MedicalRecord");
const certificateRepo = data_source_1.AppDataSource.getRepository(MedicalCertificate_1.MedicalCertificate);
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
const recordRepo = data_source_1.AppDataSource.getRepository(MedicalRecord_1.MedicalRecord);
class MedicalCertificateController {
    /** 📄 Create a new medical certificate */
    static async create(req, res) {
        try {
            const { patientId, doctorId, recordId, type, startDate, endDate, diagnosis, recommendations, referralTo, restDays, medications } = req.body;
            const patient = await patientRepo.findOneBy({ id: patientId });
            const doctor = await userRepo.findOneBy({ id: doctorId });
            const record = recordId ? await recordRepo.findOneBy({ id: recordId }) : null;
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            if (!doctor)
                return res.status(404).json({ message: "Doctor not found" });
            const certificate = certificateRepo.create({
                patient: patient,
                doctor: doctor,
                medicalRecord: record || undefined,
                type,
                startDate,
                endDate,
                diagnosis,
                recommendations,
                referralTo,
                restDays: restDays || null,
                medications: medications || null
            });
            await certificateRepo.save(certificate);
            return res.status(201).json({
                message: "Certificate generated successfully",
                certificate
            });
        }
        catch (error) {
            console.error("Create certificate error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 🔍 Get certificates for a patient */
    static async getByPatient(req, res) {
        try {
            const { patientId } = req.params;
            const certificates = await certificateRepo.find({
                where: { patient: { id: patientId } },
                relations: ["doctor", "medicalRecord"],
                order: { createdAt: "DESC" }
            });
            return res.status(200).json(certificates);
        }
        catch (error) {
            console.error("Fetch certificates error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 📄 Get single certificate by ID */
    static async getById(req, res) {
        try {
            const { id } = req.params;
            const certificate = await certificateRepo.findOne({
                where: { id },
                relations: ["patient", "doctor", "medicalRecord"]
            });
            if (!certificate)
                return res.status(404).json({ message: "Certificate not found" });
            return res.status(200).json(certificate);
        }
        catch (error) {
            console.error("Get certificate error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** ✏️ Update a certificate */
    static async update(req, res) {
        try {
            const { id } = req.params;
            const { type, startDate, endDate, diagnosis, recommendations, referralTo, restDays, medications } = req.body;
            const certificate = await certificateRepo.findOneBy({ id });
            if (!certificate)
                return res.status(404).json({ message: "Certificate not found" });
            // Update fields
            if (type !== undefined)
                certificate.type = type;
            if (startDate !== undefined)
                certificate.startDate = startDate;
            if (endDate !== undefined)
                certificate.endDate = endDate;
            if (diagnosis !== undefined)
                certificate.diagnosis = diagnosis;
            if (recommendations !== undefined)
                certificate.recommendations = recommendations;
            if (referralTo !== undefined)
                certificate.referralTo = referralTo;
            if (restDays !== undefined)
                certificate.restDays = restDays;
            if (medications !== undefined)
                certificate.medications = medications;
            await certificateRepo.save(certificate);
            return res.status(200).json({
                message: "Certificate updated successfully",
                certificate
            });
        }
        catch (error) {
            console.error("Update certificate error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** ❌ Delete a certificate */
    static async delete(req, res) {
        try {
            const { id } = req.params;
            const certificate = await certificateRepo.findOneBy({ id });
            if (!certificate)
                return res.status(404).json({ message: "Certificate not found" });
            await certificateRepo.remove(certificate);
            return res.status(200).json({ message: "Certificate deleted successfully" });
        }
        catch (error) {
            console.error("Delete certificate error:", error);
            let errorMessage = "Server error";
            if (error.code === '23503') {
                errorMessage = "Certificate cannot be deleted because it has associated records";
            }
            else if (error.message) {
                errorMessage = error.message;
            }
            return res.status(500).json({
                message: errorMessage,
                error: error.message
            });
        }
    }
}
exports.MedicalCertificateController = MedicalCertificateController;
//# sourceMappingURL=medicalCertificateController.js.map