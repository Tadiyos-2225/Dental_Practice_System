"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.patientRoutes = exports.PatientController = exports.bulkUpload = exports.upload = void 0;
const express_1 = require("express");
const data_source_1 = require("../config/data_source");
const Patient_1 = require("../models/Patient");
const User_1 = require("../models/User");
const Appointment_1 = require("../models/Appointment");
const MedicalRecord_1 = require("../models/MedicalRecord");
const Service_1 = require("../models/Service");
const typeorm_1 = require("typeorm");
const multer_1 = __importDefault(require("multer"));
const XLSX = __importStar(require("xlsx"));
const fs_1 = __importDefault(require("fs"));
const auditLogger_1 = require("../utils/auditLogger");
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
const appointmentRepo = data_source_1.AppDataSource.getRepository(Appointment_1.Appointment);
const medicalRepo = data_source_1.AppDataSource.getRepository(MedicalRecord_1.MedicalRecord);
const serviceRepo = data_source_1.AppDataSource.getRepository(Service_1.Service);
const getDateRange = (filter, startDate, endDate) => {
    const now = new Date();
    const start = new Date(now);
    const end = new Date(now);
    end.setHours(23, 59, 59, 999);
    switch (filter) {
        case "today":
            start.setHours(0, 0, 0, 0);
            return { start, end };
        case "weekly":
            start.setDate(now.getDate() - now.getDay());
            start.setHours(0, 0, 0, 0);
            return { start, end };
        case "monthly":
            start.setDate(1);
            start.setHours(0, 0, 0, 0);
            return { start, end };
        case "custom":
            if (startDate && endDate) {
                const s = new Date(startDate);
                s.setHours(0, 0, 0, 0);
                const e = new Date(endDate);
                e.setHours(23, 59, 59, 999);
                return { start: s, end: e };
            }
            return null;
        default:
            return null;
    }
};
const storage = multer_1.default.diskStorage({
    destination: (_req, file, cb) => {
        const dest = file.fieldname === "excel" ? "uploads/bulk" : "uploads/medical_records";
        if (!fs_1.default.existsSync(dest)) {
            fs_1.default.mkdirSync(dest, { recursive: true });
        }
        cb(null, dest);
    },
    filename: (_req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const fileFilter = (_req, file, cb) => {
    const allowedMimeTypes = [
        "image/jpeg",
        "image/png",
        "application/pdf",
    ];
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    const allowedExtensions = ["jpg", "jpeg", "png", "pdf"];
    if (allowedMimeTypes.includes(file.mimetype) || (ext && allowedExtensions.includes(ext))) {
        cb(null, true);
    }
    else {
        cb(new Error("Invalid file type. Only JPG, PNG, and PDF files are allowed"), false);
    }
};
const excelFileFilter = (_req, file, cb) => {
    const allowedMimeTypes = [
        "application/vnd.ms-excel",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "text/csv"
    ];
    const ext = file.originalname.split('.').pop()?.toLowerCase();
    const allowedExtensions = ["xls", "xlsx", "csv"];
    if (allowedMimeTypes.includes(file.mimetype) || (ext && allowedExtensions.includes(ext))) {
        cb(null, true);
    }
    else {
        cb(new Error("Invalid file type. Only Excel (XLS, XLSX) and CSV files are allowed"), false);
    }
};
exports.upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter,
}).array("files");
exports.bulkUpload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: excelFileFilter,
}).single("excel");
const normalizeGender = (gender) => {
    if (!gender)
        return undefined;
    const g = String(gender).trim().toLowerCase();
    if (g === "male" || g === "m")
        return "Male";
    if (g === "female" || g === "f")
        return "Female";
    return undefined;
};
// Parse Excel date (handles both serial numbers and date strings)
const parseExcelDate = (value) => {
    if (!value)
        return undefined;
    try {
        // If it's an Excel serial date number
        if (typeof value === 'number') {
            // Excel's epoch is 1900-01-01, but there's a leap year bug (it thinks 1900 was a leap year)
            // Adjust for that bug for dates >= 1900-03-01
            let excelDate = value;
            if (excelDate >= 60) {
                excelDate -= 1;
            }
            // Convert to JavaScript date (Excel epoch is 1900-01-01, JS is 1970-01-01)
            const utcMilliseconds = (excelDate - 25569) * 86400 * 1000;
            const date = new Date(utcMilliseconds);
            // Return the date as UTC to avoid timezone issues
            return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
        }
        // If it's a string, try parsing it directly
        if (typeof value === 'string') {
            // Try parsing as YYYY-MM-DD first
            if (value.match(/^\d{4}-\d{2}-\d{2}$/)) {
                const [year, month, day] = value.split('-').map(Number);
                return new Date(Date.UTC(year, month - 1, day));
            }
            // Try other string formats
            const parsed = new Date(value);
            if (!isNaN(parsed.getTime())) {
                return new Date(Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()));
            }
        }
    }
    catch (e) {
        console.error("Error parsing date:", e);
    }
    return undefined;
};
class PatientController {
    static async filterPatientsByPaymentStatus(req, res) {
        try {
            const { status } = req.query; // "Paid", "Pending", "Partial"
            if (!status)
                return res.status(400).json({ message: "Payment status filter is required" });
            const patients = await patientRepo
                .createQueryBuilder("patient")
                .innerJoin("patient.services", "rs")
                .where("rs.payment_status = :status", { status })
                .leftJoinAndSelect("patient.assignedDoctor", "doctor")
                .orderBy("patient.createdAt", "DESC")
                .getMany();
            const patientsWithStatus = patients.map((p) => ({
                ...p,
            }));
            return res.status(200).json(patientsWithStatus);
        }
        catch (error) {
            console.error("Error filtering by payment status:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async activatePatient(patient, repo) {
        // Set service end date to 15 days from now, in UTC
        const today = new Date();
        const fifteenDaysFromNowUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate() + 15));
        patient.serviceEndDate = fifteenDaysFromNowUTC;
        await repo.save(patient);
    }
    static getPatientActiveStatus(patient) {
        if (!patient.serviceEndDate)
            return "Inactive";
        // Compare using UTC dates to avoid timezone issues
        const today = new Date();
        const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
        const serviceEnd = new Date(patient.serviceEndDate);
        const serviceEndUTC = new Date(Date.UTC(serviceEnd.getFullYear(), serviceEnd.getMonth(), serviceEnd.getDate()));
        return serviceEndUTC > todayUTC ? "Active" : "Inactive";
    }
    static getPatientStatus(patient) {
        const activeStatus = this.getPatientActiveStatus(patient);
        if (activeStatus === "Inactive")
            return "Inactive";
        return patient.status || "New";
    }
    static async createPatient(req, res) {
        try {
            const { firstName, lastName, gender, phoneNumber, email, cardNumber, city, subcity, houseNumber, allergies, medicalHistory, dentalHistory, assignedDoctorId, age, documents } = req.body;
            if (!firstName || !lastName || !phoneNumber || !cardNumber)
                return res.status(400).json({ message: "First name, last name, phone number, and card number are required" });
            const existingPhone = await patientRepo.findOne({ where: { phoneNumber } });
            if (existingPhone)
                return res.status(400).json({ message: "A patient with this phone number already exists" });
            if (cardNumber) {
                const existingCard = await patientRepo.findOne({ where: { cardNumber } });
                if (existingCard)
                    return res.status(400).json({ message: "Card number already exists" });
            }
            let assignedDoctor;
            if (assignedDoctorId) {
                const doctorUser = await userRepo.findOne({ where: { id: assignedDoctorId } });
                if (!doctorUser)
                    return res.status(400).json({ message: "Assigned doctor not found" });
                assignedDoctor = doctorUser;
            }
            // Parse uploaded files + any documents field from body
            const uploadedFiles = req.files || [];
            const uploadedUrls = uploadedFiles.map(f => `/uploads/medical_records/${f.filename}`);
            const bodyDocs = Array.isArray(documents) ? documents : documents ? [documents] : [];
            const allDocuments = [...bodyDocs, ...uploadedUrls];
            const patient = patientRepo.create({
                firstName,
                lastName,
                gender: normalizeGender(gender),
                phoneNumber,
                email,
                cardNumber,
                city,
                subcity,
                houseNumber,
                allergies: Array.isArray(allergies)
                    ? allergies
                    : typeof allergies === "string" && allergies.trim()
                        ? allergies.split(",").map((s) => s.trim()).filter(Boolean)
                        : undefined,
                medicalHistory,
                dentalHistory,
                assignedDoctor,
                age: age ? parseInt(age) : undefined,
                documents: allDocuments.length > 0 ? allDocuments : undefined,
            });
            const newPatient = await patientRepo.save(patient);
            await PatientController.activatePatient(newPatient, patientRepo);
            return res.status(201).json({
                message: "Patient created and activated for 15 days",
                patient: newPatient,
            });
        }
        catch (error) {
            console.error("Error creating patient:", error);
            return res.status(500).json({ message: "Internal server error", error: error.message });
        }
    }
    static async getAllPatients(_req, res) {
        try {
            const patients = await patientRepo.find({ relations: ["assignedDoctor", "payments"], order: { createdAt: "DESC" } });
            const patientsWithData = patients.map((p) => {
                // Calculate total unpaid balance
                const totalUnpaidBalance = p.payments?.reduce((sum, payment) => sum + Number(payment.remainingBalance), 0) || 0;
                return {
                    ...p,
                    status: PatientController.getPatientStatus(p),
                    totalUnpaidBalance
                };
            });
            return res.status(200).json(patientsWithData);
        }
        catch (error) {
            console.error("Error fetching patients:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async getPatientById(req, res) {
        try {
            const { id } = req.params;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (!uuidRegex.test(id))
                return res.status(400).json({ message: "Invalid patient ID" });
            const patient = await patientRepo.findOne({
                where: { id },
                relations: [
                    "assignedDoctor",
                    "appointments",
                    "appointments.service",
                    "appointments.operatory",
                    "appointments.doctorUser",
                    "payments",
                    "payments.requestedService",
                    "payments.requestedService.baseService",
                    "medicalRecords",
                    "medicalRecords.doctor",
                    "medicalRecords.services",
                    "medicalRecords.services.baseService",
                    "services",
                    "services.baseService",
                ],
            });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            const totalUnpaidBalance = patient.payments?.reduce((sum, payment) => sum + Number(payment.remainingBalance), 0) || 0;
            return res.status(200).json({
                ...patient,
                status: PatientController.getPatientStatus(patient),
                totalUnpaidBalance
            });
        }
        catch (error) {
            console.error("Error fetching patient by ID:", error);
            return res.status(500).json({ message: "Failed to fetch patient data", error: error.message });
        }
    }
    static async updatePatient(req, res) {
        try {
            const { id } = req.params;
            const { firstName, lastName, gender, phoneNumber, email, cardNumber, city, subcity, houseNumber, allergies, assignedDoctorId, age, status, } = req.body;
            const patient = await patientRepo.findOne({ where: { id }, relations: ["assignedDoctor"] });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            if (phoneNumber && phoneNumber !== patient.phoneNumber) {
                const existingPhone = await patientRepo.findOne({ where: { phoneNumber } });
                if (existingPhone)
                    return res.status(400).json({ message: "This phone number is already assigned to another patient" });
            }
            if (cardNumber !== undefined) {
                if (!cardNumber)
                    return res.status(400).json({ message: "Card number cannot be empty" });
                if (cardNumber !== patient.cardNumber) {
                    const existingCard = await patientRepo.findOne({ where: { cardNumber } });
                    if (existingCard)
                        return res.status(400).json({ message: "Card number already in use" });
                }
            }
            let assignedDoctor = patient.assignedDoctor;
            if (assignedDoctorId) {
                const doctorUser = await userRepo.findOne({ where: { id: assignedDoctorId } });
                if (!doctorUser)
                    return res.status(400).json({ message: "Assigned doctor not found" });
                assignedDoctor = doctorUser;
            }
            const { medicalHistory, dentalHistory, } = req.body;
            // Parse allergies from FormData (arrives as comma-separated string)
            const parsedAllergies = Array.isArray(allergies)
                ? allergies
                : typeof allergies === "string" && allergies.trim()
                    ? allergies.split(",").map((s) => s.trim()).filter(Boolean)
                    : patient.allergies;
            // Validate status if provided
            const validStatuses = ["New", "Seen", "Completed", "In Treatment", "Follow-up Required"];
            let patientStatus = patient.status;
            if (status) {
                if (!validStatuses.includes(status)) {
                    return res.status(400).json({ message: `Invalid status. Must be one of: ${validStatuses.join(", ")}` });
                }
                patientStatus = status;
            }
            Object.assign(patient, {
                firstName,
                lastName,
                gender: normalizeGender(gender) || patient.gender,
                phoneNumber,
                email,
                cardNumber,
                city,
                subcity,
                houseNumber,
                allergies: parsedAllergies,
                medicalHistory: medicalHistory ?? patient.medicalHistory,
                dentalHistory: dentalHistory ?? patient.dentalHistory,
                assignedDoctor,
                age: age ? parseInt(age) : patient.age,
                status: patientStatus,
            });
            // Handle newly uploaded documents
            const uploadedFiles = req.files || [];
            if (uploadedFiles.length > 0) {
                const newUrls = uploadedFiles.map(f => `/uploads/medical_records/${f.filename}`);
                patient.documents = [...(patient.documents || []), ...newUrls];
            }
            const updated = await patientRepo.save(patient);
            return res.status(200).json({ message: "Patient updated successfully", patient: { ...updated, status: updated.status } });
        }
        catch (error) {
            console.error("Error updating patient:", error);
            return res.status(500).json({ message: "Internal server error", error: error.message });
        }
    }
    static async deletePatient(req, res) {
        try {
            const { id } = req.params;
            const patient = await patientRepo.findOne({ where: { id } });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            await patientRepo.remove(patient);
            await auditLogger_1.AuditLogger.log(req, "DELETE_PATIENT", "PATIENTS", { patientId: id, patientName: `${patient.firstName} ${patient.lastName}` });
            return res.status(200).json({ message: "Patient deleted successfully" });
        }
        catch (error) {
            console.error("Error deleting patient:", error);
            let errorMessage = "Failed to delete patient";
            if (error.code === '23503') {
                // Foreign key constraint violation
                errorMessage = "Patient cannot be deleted because they have associated records (appointments, payments, medical records, etc.)";
            }
            else if (error.message) {
                errorMessage = `Failed to delete patient: ${error.message}`;
            }
            return res.status(500).json({
                message: errorMessage,
                error: error.message || "Internal server error"
            });
        }
    }
    static async batchDeletePatients(req, res) {
        try {
            const { ids } = req.body;
            if (!ids || !Array.isArray(ids) || ids.length === 0) {
                return res.status(400).json({ message: "No patient IDs provided" });
            }
            const patients = await patientRepo.findByIds(ids);
            if (patients.length === 0) {
                return res.status(404).json({ message: "No patients found" });
            }
            await patientRepo.remove(patients);
            // Log audit for each deleted patient
            for (const patient of patients) {
                await auditLogger_1.AuditLogger.log(req, "BATCH_DELETE_PATIENT", "PATIENTS", {
                    patientId: patient.id,
                    patientName: `${patient.firstName} ${patient.lastName}`
                });
            }
            return res.status(200).json({
                message: `${patients.length} patients deleted successfully`,
                deletedCount: patients.length
            });
        }
        catch (error) {
            console.error("Error batch deleting patients:", error);
            let errorMessage = "Failed to delete selected patients";
            if (error.code === '23503') {
                errorMessage = "Some patients cannot be deleted because they have associated records (appointments, payments, medical records, etc.)";
            }
            else if (error.message) {
                errorMessage = `Failed to delete selected patients: ${error.message}`;
            }
            return res.status(500).json({
                message: errorMessage,
                error: error.message || "Internal server error"
            });
        }
    }
    static async bulkUploadPatients(req, res) {
        console.log("📥 Bulk upload request received");
        try {
            const excelFile = req.file;
            if (!excelFile) {
                console.warn("⚠️ No excel file uploaded. Ensure the frontend sends the file with the 'excel' key.");
                return res.status(400).json({
                    success: false,
                    message: "No Excel file uploaded. Please ensure the file is sent with the key 'excel'."
                });
            }
            console.log("📄 Processing file:", excelFile.path);
            const workbook = XLSX.readFile(excelFile.path);
            const sheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[sheetName];
            const data = XLSX.utils.sheet_to_json(worksheet);
            if (!data || data.length === 0) {
                return res.status(400).json({ success: false, message: "Excel file is empty" });
            }
            const validRecords = [];
            const invalidRecords = [];
            // Collect all card/phone numbers for duplicate checks
            const allCardNumbers = [];
            const allPhoneNumbers = [];
            // Step 1: Pre-validate each row and collect card/phone numbers
            data.forEach((row, index) => {
                const rowNumber = index + 2; // Excel rows start at 1, plus header
                const errors = [];
                const firstName = row["First Name"] || row["FirstName"];
                const lastName = row["Last Name"] || row["LastName"];
                const phone = (row["Phone"] || row["PhoneNumber"] || "").toString().trim();
                const card = (row["CardNumber"] || row["Card"] || "").toString().trim();
                if (!firstName)
                    errors.push("First Name is required");
                if (!lastName)
                    errors.push("Last Name is required");
                if (!phone)
                    errors.push("Phone is required");
                if (!card)
                    errors.push("Card Number is required");
                if (errors.length === 0) {
                    allCardNumbers.push(card);
                    allPhoneNumbers.push(phone);
                    validRecords.push({ rowNumber, data: row });
                }
                else {
                    invalidRecords.push({ row: rowNumber, data: row, errors });
                }
            });
            // Step 2: Check for internal duplicates
            const internalCardDuplicates = new Set();
            const internalPhoneDuplicates = new Set();
            const seenCards = new Set();
            const seenPhones = new Set();
            allCardNumbers.forEach(card => {
                if (seenCards.has(card)) {
                    internalCardDuplicates.add(card);
                }
                seenCards.add(card);
            });
            allPhoneNumbers.forEach(phone => {
                if (seenPhones.has(phone)) {
                    internalPhoneDuplicates.add(phone);
                }
                seenPhones.add(phone);
            });
            // Step 3: Check duplicates against database
            const existingCardNumbers = [];
            const existingPhoneNumbers = [];
            if (allCardNumbers.length > 0) {
                const existingCards = await patientRepo.find({
                    where: { cardNumber: (0, typeorm_1.In)(allCardNumbers) },
                    select: ["cardNumber"]
                });
                existingCardNumbers.push(...existingCards.map(p => p.cardNumber));
            }
            if (allPhoneNumbers.length > 0) {
                const uniquePhones = [...new Set(allPhoneNumbers)];
                const existingPhones = await patientRepo.find({
                    where: { phoneNumber: (0, typeorm_1.In)(uniquePhones) },
                    select: ["phoneNumber"]
                });
                existingPhoneNumbers.push(...existingPhones.map(p => p.phoneNumber));
            }
            // Step 4: Filter valid records to remove those with duplicates
            const finalValidRecords = [];
            validRecords.forEach(record => {
                const card = (record.data["CardNumber"] || record.data["Card"] || "").toString().trim();
                const phone = (record.data["Phone"] || record.data["PhoneNumber"] || "").toString().trim();
                const errors = [];
                if (internalCardDuplicates.has(card)) {
                    errors.push(`Duplicate card number "${card}" within the file`);
                }
                if (internalPhoneDuplicates.has(phone)) {
                    errors.push(`Duplicate phone number "${phone}" within the file`);
                }
                if (existingCardNumbers.includes(card)) {
                    errors.push(`Card number "${card}" already exists in the system`);
                }
                if (existingPhoneNumbers.includes(phone)) {
                    errors.push(`Phone number "${phone}" already exists in the system`);
                }
                if (errors.length === 0) {
                    finalValidRecords.push(record);
                }
                else {
                    invalidRecords.push({ row: record.rowNumber, data: record.data, errors });
                }
            });
            // Step 5: Save valid records
            let savedCount = 0;
            if (finalValidRecords.length > 0) {
                const patientsToCreate = finalValidRecords.map(record => {
                    const createdAt = parseExcelDate(record.data["Created Date"] || record.data["CreatedDate"]);
                    return patientRepo.create({
                        firstName: record.data["First Name"] || record.data["FirstName"],
                        lastName: record.data["Last Name"] || record.data["LastName"],
                        phoneNumber: (record.data["Phone"] || record.data["PhoneNumber"] || "").toString().trim(),
                        gender: normalizeGender(record.data["Gender"]),
                        age: (record.data["Age"] && !isNaN(Number(record.data["Age"]))) ? Number(record.data["Age"]) : undefined,
                        cardNumber: (record.data["CardNumber"] || record.data["Card"] || "").toString().trim(),
                        city: record.data["City"],
                        subcity: record.data["Subcity"],
                        houseNumber: record.data["HouseNumber"],
                        createdAt,
                    });
                });
                const savedPatients = await patientRepo.save(patientsToCreate);
                savedCount = savedPatients.length;
                // Activate all new patients for 15 days
                for (const p of savedPatients) {
                    await PatientController.activatePatient(p, patientRepo);
                }
            }
            return res.status(207).json({
                success: true,
                message: `${savedCount} patients uploaded successfully. ${invalidRecords.length} invalid records.`,
                validCount: savedCount,
                invalidCount: invalidRecords.length,
                invalidRecords: invalidRecords
            });
        }
        catch (error) {
            console.error("Error bulk uploading patients:", error);
            return res.status(500).json({
                success: false,
                message: `Bulk upload failed: ${error.message}`
            });
        }
    }
    static async getActiveCount(_req, res) {
        try {
            const count = await patientRepo.count();
            return res.json({ total: count });
        }
        catch (error) {
            console.error("Error counting patients:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async renewPatientService(req, res) {
        try {
            const { id } = req.params;
            const patient = await patientRepo.findOne({ where: { id } });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            await PatientController.activatePatient(patient, patientRepo);
            return res.status(200).json({ message: "Patient service renewed for 15 days", patient });
        }
        catch (error) {
            console.error("Error renewing patient service:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async getByPatientAttributes(req, res) {
        try {
            const { search } = req.query;
            if (!search || typeof search !== "string") {
                return res.status(400).json({ message: "Search term is required." });
            }
            const patients = await patientRepo.find({
                where: [
                    { firstName: (0, typeorm_1.ILike)(`%${search}%`) },
                    { lastName: (0, typeorm_1.ILike)(`%${search}%`) },
                    { phoneNumber: (0, typeorm_1.ILike)(`%${search}%`) },
                    { cardNumber: (0, typeorm_1.ILike)(`%${search}%`) },
                    { email: (0, typeorm_1.ILike)(`%${search}%`) },
                ],
            });
            if (patients.length === 0) {
                return res
                    .status(404)
                    .json({ message: "No matching patients found." });
            }
            const patientIds = patients.map((p) => p.id);
            const appointments = await appointmentRepo.find({
                where: { patient: { id: (0, typeorm_1.In)(patientIds) } },
                relations: ["patient", "service"],
                order: { appointmentDate: "DESC" },
            });
            return res.json(appointments);
        }
        catch (error) {
            console.error("Error searching appointments:", error);
            return res.status(500).json({ message: "Error searching appointments." });
        }
    }
    static async searchPatients(req, res) {
        try {
            const { query } = req.query;
            if (!query || typeof query !== "string") {
                return res.status(400).json({ message: "Search query is required" });
            }
            const patients = await patientRepo.find({
                where: [
                    { firstName: (0, typeorm_1.ILike)(`%${query}%`) },
                    { lastName: (0, typeorm_1.ILike)(`%${query}%`) },
                    { phoneNumber: (0, typeorm_1.ILike)(`%${query}%`) },
                    { cardNumber: (0, typeorm_1.ILike)(`%${query}%`) },
                ],
                relations: ["assignedDoctor", "payments"],
                order: { createdAt: "DESC" },
            });
            const patientsWithData = patients.map((p) => {
                const totalUnpaidBalance = p.payments?.reduce((sum, payment) => sum + Number(payment.remainingBalance), 0) || 0;
                return {
                    ...p,
                    status: PatientController.getPatientStatus(p),
                    totalUnpaidBalance
                };
            });
            return res.status(200).json(patientsWithData);
        }
        catch (error) {
            console.error("Error searching patients:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async filterPatientsByRegistrationDate(req, res) {
        try {
            const { filter, startDate, endDate } = req.query;
            const range = getDateRange(filter, startDate, endDate);
            if (!range)
                return res.status(400).json({ message: "Invalid filter or missing custom dates" });
            const patients = await patientRepo.find({
                where: { createdAt: (0, typeorm_1.Between)(range.start, range.end) },
                relations: ["assignedDoctor"],
                order: { createdAt: "DESC" },
            });
            const patientsWithStatus = patients.map((p) => ({ ...p, status: PatientController.getPatientStatus(p) }));
            return res.status(200).json(patientsWithStatus);
        }
        catch (error) {
            console.error("Error filtering patients by registration date:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async filterPatientsByAppointmentDate(req, res) {
        try {
            const { filter, startDate, endDate } = req.query;
            const range = getDateRange(filter, startDate, endDate);
            if (!range)
                return res.status(400).json({ message: "Invalid filter or missing custom dates" });
            const appointments = await appointmentRepo.find({
                where: { appointmentDate: (0, typeorm_1.Between)(range.start, range.end) },
                relations: ["patient"],
            });
            const patientIds = Array.from(new Set(appointments.map((a) => a.patient?.id).filter(Boolean)));
            if (!patientIds.length)
                return res.status(200).json([]);
            const patients = await patientRepo.find({
                where: { id: (0, typeorm_1.In)(patientIds) },
                relations: ["assignedDoctor"],
            });
            const patientsWithStatus = patients.map((p) => ({ ...p, status: PatientController.getPatientStatus(p) }));
            return res.status(200).json(patientsWithStatus);
        }
        catch (error) {
            console.error("Error filtering patients by appointment date:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async addMedicalHistory(req, res) {
        try {
            const { id } = req.params;
            const description = req.body.description?.trim() || null;
            const prescribedMedicine = req.body.prescribedMedicine?.trim() || null;
            const dosage = req.body.dosage?.trim() || null;
            const doctorId = req.body.doctorId;
            const { chiefComplaint, historyOfPresentIllness, pastMedicalHistory, pastDentalHistory, extraOralExamination, intraOralExamination, vitalSigns, procedures, treatmentPlan, toothData } = req.body;
            if (!doctorId) {
                return res.status(400).json({ message: "Doctor ID is required" });
            }
            let serviceIds = [];
            if (req.body.serviceIds) {
                try {
                    const rawServices = req.body.serviceIds;
                    serviceIds = Array.isArray(rawServices)
                        ? rawServices
                        : JSON.parse(rawServices);
                }
                catch (e) {
                    serviceIds = String(req.body.serviceIds)
                        .split(',')
                        .map(s => s.trim())
                        .filter(s => s !== "");
                }
            }
            const [patient, doctor] = await Promise.all([
                patientRepo.findOne({ where: { id } }),
                userRepo.findOne({ where: { id: doctorId } })
            ]);
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            if (!doctor)
                return res.status(404).json({ message: "Doctor not found" });
            let services = [];
            if (serviceIds.length > 0) {
                services = await serviceRepo.findBy({ id: (0, typeorm_1.In)(serviceIds) });
            }
            const files = req.files || [];
            const singleFile = req.file;
            const allFiles = [...files];
            if (singleFile)
                allFiles.push(singleFile);
            const documents = allFiles.map(file => ({
                filename: file.originalname,
                url: `/uploads/medical_records/${file.filename}`,
            }));
            const parseJson = (val) => {
                if (!val)
                    return undefined;
                if (typeof val === 'string') {
                    try {
                        return JSON.parse(val);
                    }
                    catch (e) {
                        return val;
                    }
                }
                return val;
            };
            const recordData = {
                patient,
                doctor,
                services,
                description,
                prescribedMedicine,
                dosage,
                chiefComplaint,
                historyOfPresentIllness,
                pastMedicalHistory,
                pastDentalHistory,
                extraOralExamination,
                intraOralExamination,
                vitalSigns: parseJson(vitalSigns),
                procedures: parseJson(procedures),
                treatmentPlan: parseJson(treatmentPlan),
                toothData: parseJson(toothData)
            };
            if (documents.length > 0) {
                recordData.documents = documents;
            }
            const record = medicalRepo.create(recordData);
            const savedRecord = await medicalRepo.save(record);
            // ✅ Automatically complete pending appointments for today
            try {
                const todayStart = new Date();
                todayStart.setHours(0, 0, 0, 0);
                const todayEnd = new Date();
                todayEnd.setHours(23, 59, 59, 999);
                const appointments = await appointmentRepo.find({
                    where: {
                        patient: { id: patient.id },
                        status: (0, typeorm_1.In)(["Pending", "InProgress"]),
                        appointmentDate: (0, typeorm_1.Between)(todayStart, todayEnd)
                    }
                });
                if (appointments.length > 0) {
                    for (const appt of appointments) {
                        appt.status = "Completed";
                        appt.checkInStatus = "Seen";
                        await appointmentRepo.save(appt);
                    }
                }
            }
            catch (apptErr) {
                console.error("Failed to auto-complete appointments:", apptErr);
            }
            // ✅ Create Follow-up Appointment if requested
            try {
                const { followUpDate, followUpServiceId } = req.body;
                if (followUpDate && followUpServiceId) {
                    const followUpService = await serviceRepo.findOneBy({ id: Number(followUpServiceId) });
                    if (followUpService) {
                        const followUpAppt = appointmentRepo.create({
                            patient,
                            service: followUpService,
                            appointmentDate: new Date(followUpDate),
                            status: "Pending",
                            checkInStatus: "Scheduled",
                            doctorUser: doctor
                        });
                        await appointmentRepo.save(followUpAppt);
                    }
                }
            }
            catch (followUpErr) {
                console.error("Failed to create follow-up appointment:", followUpErr);
            }
            return res.status(201).json({
                message: "Medical history added successfully",
                record: savedRecord,
            });
        }
        catch (error) {
            console.error("Medical History Error:", error);
            return res.status(500).json({
                message: "Server error",
                error: error.message,
            });
        }
    }
    static async getMedicalHistories(req, res) {
        try {
            const { patientId } = req.params;
            if (!patientId)
                return res.status(400).json({ message: "Patient ID is required" });
            const histories = await medicalRepo.find({
                where: { patient: { id: patientId } },
                relations: ["doctor", "services", "services.baseService", "notes", "files"],
                order: { createdAt: "DESC" },
            });
            if (!histories.length)
                return res.status(404).json({ message: "No medical histories found" });
            return res.status(200).json({ count: histories.length, histories });
        }
        catch (error) {
            console.error("Error fetching medical histories:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async getMedicalHistoryByPatientId(req, res) {
        try {
            const { id } = req.params;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (!uuidRegex.test(id)) {
                return res.status(400).json({ message: "Invalid patient ID" });
            }
            const patient = await patientRepo.findOne({ where: { id } });
            if (!patient) {
                return res.status(404).json({ message: "Patient not found" });
            }
            const medicalHistories = await medicalRepo.find({
                where: { patient: { id } },
                relations: ["doctor", "services", "services.baseService"],
                order: { createdAt: "DESC" },
            });
            return res.status(200).json({
                count: medicalHistories.length,
                histories: medicalHistories,
            });
        }
        catch (error) {
            console.error("Error fetching medical history:", error);
            return res.status(500).json({
                message: "Internal server error",
                error: error.message,
            });
        }
    }
    static async getAssignedPatients(req, res) {
        try {
            const { doctorId } = req.params;
            const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            if (!uuidRegex.test(doctorId)) {
                return res.status(400).json({ message: "Invalid doctor ID" });
            }
            const assignedPatients = await patientRepo.find({
                where: { assignedDoctor: { id: doctorId } },
                relations: ["assignedDoctor", "medicalRecords", "medicalRecords.doctor", "medicalRecords.services", "medicalRecords.services.baseService", "appointments", "appointments.service", "appointments.operatory", "appointments.doctorUser", "payments", "payments.requestedService", "payments.requestedService.baseService", "services", "services.baseService"],
                order: { createdAt: "DESC" },
            });
            if (!assignedPatients || assignedPatients.length === 0) {
                return res.status(200).json([]);
            }
            const patientsWithData = assignedPatients.map((patient) => {
                const totalUnpaidBalance = patient.payments?.reduce((sum, payment) => sum + Number(payment.remainingBalance), 0) || 0;
                return {
                    ...patient,
                    status: PatientController.getPatientStatus(patient),
                    totalUnpaidBalance
                };
            });
            return res.status(200).json(patientsWithData);
        }
        catch (error) {
            console.error("Error fetching assigned patients:", error);
            return res.status(500).json({
                message: "Failed to fetch assigned patients",
                error: error.message,
            });
        }
    }
    static async uploadMedicalRecordDocument(req, res) {
        try {
            const recordId = req.params.id;
            const record = await medicalRepo.findOne({ where: { id: recordId } });
            if (!record)
                return res.status(404).json({ message: "Medical record not found" });
            if (!req.file)
                return res.status(400).json({ message: "No file uploaded" });
            const newDocument = {
                filename: req.file.originalname,
                url: `/uploads/${req.file.filename}`,
            };
            // Initialize documents array if not exists
            if (!record.documents)
                record.documents = [];
            record.documents.push(newDocument);
            await medicalRepo.save(record);
            return res.status(201).json({
                message: "File uploaded successfully",
                file: newDocument,
            });
        }
        catch (err) {
            console.error("Upload document error:", err);
            return res.status(500).json({ message: "Server error", error: err.message });
        }
    }
    static getRecord = async (req, res) => {
        const { recordId } = req.params;
        try {
            const record = await medicalRepo
                .createQueryBuilder("record")
                .leftJoinAndSelect("record.doctor", "doctor")
                .leftJoinAndSelect("record.services", "services")
                .where("record.id = :id", { id: recordId })
                .getOne();
            if (!record) {
                return res.status(404).json({ message: "Record not found" });
            }
            return res.status(200).json(record);
        }
        catch (error) {
            console.error("Error fetching record:", error);
            return res.status(500).json({ message: "Failed to fetch record", error: error.message });
        }
    };
    static async transferPatient(req, res) {
        try {
            const { id } = req.params;
            const { assignedDoctorId } = req.body;
            if (!assignedDoctorId)
                return res.status(400).json({ message: "New Doctor ID is required" });
            const [patient, doctor] = await Promise.all([
                patientRepo.findOne({ where: { id } }),
                userRepo.findOne({ where: { id: assignedDoctorId } })
            ]);
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            if (!doctor)
                return res.status(404).json({ message: "Doctor not found" });
            patient.assignedDoctor = doctor;
            await patientRepo.save(patient);
            await auditLogger_1.AuditLogger.log(req, "TRANSFER_PATIENT", "PATIENTS", { patientId: id, doctorId: assignedDoctorId });
            return res.status(200).json({ message: "Patient transferred successfully", doctor });
        }
        catch (error) {
            console.error("Error transferring patient:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}
exports.PatientController = PatientController;
exports.patientRoutes = (0, express_1.Router)();
//# sourceMappingURL=patientController.js.map