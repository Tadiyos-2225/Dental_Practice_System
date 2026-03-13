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
const Payment_1 = require("../models/Payment");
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
const paymentRepo = data_source_1.AppDataSource.getRepository(Payment_1.Payment);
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
    destination: (req, file, cb) => {
        const dest = file.fieldname === "excel" ? "uploads/bulk" : "uploads/medical_records";
        if (!fs_1.default.existsSync(dest)) {
            fs_1.default.mkdirSync(dest, { recursive: true });
        }
        cb(null, dest);
    },
    filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});
const fileFilter = (req, file, cb) => {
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
const excelFileFilter = (req, file, cb) => {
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
                status: PatientController.getPatientStatus(p),
            }));
            return res.status(200).json(patientsWithStatus);
        }
        catch (error) {
            console.error("Error filtering by payment status:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async activatePatient(patient, repo) {
        const fifteenDaysFromNow = new Date();
        fifteenDaysFromNow.setDate(fifteenDaysFromNow.getDate() + 15);
        patient.serviceEndDate = fifteenDaysFromNow;
        await repo.save(patient);
    }
    static getPatientStatus(patient) {
        if (!patient.serviceEndDate)
            return "Inactive";
        return new Date(patient.serviceEndDate) > new Date() ? "Active" : "Inactive";
    }
    static async createPatient(req, res) {
        try {
            const { firstName, lastName, gender, phoneNumber, email, cardNumber, city, subcity, houseNumber, allergies, medicalHistory, dentalHistory, assignedDoctorId, age, documents } = req.body;
            if (!firstName || !lastName || !phoneNumber)
                return res.status(400).json({ message: "First name, last name, and phone number are required" });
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
                patient: { ...newPatient, status: PatientController.getPatientStatus(newPatient) },
            });
        }
        catch (error) {
            console.error("Error creating patient:", error);
            return res.status(500).json({ message: "Internal server error", error: error.message });
        }
    }
    static async getAllPatients(req, res) {
        try {
            const patients = await patientRepo.find({ relations: ["assignedDoctor"], order: { createdAt: "DESC" } });
            const patientsWithStatus = patients.map((p) => ({ ...p, status: PatientController.getPatientStatus(p) }));
            return res.status(200).json(patientsWithStatus);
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
                    "payments",
                    "payments.requestedService",
                    "payments.requestedService.baseService",
                    "medicalRecords",
                ],
            });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            return res.status(200).json({ ...patient, status: PatientController.getPatientStatus(patient) });
        }
        catch (error) {
            console.error("Error fetching patient by ID:", error);
            return res.status(500).json({ message: "Failed to fetch patient data", error: error.message });
        }
    }
    static async updatePatient(req, res) {
        try {
            const { id } = req.params;
            const { firstName, lastName, gender, phoneNumber, email, cardNumber, city, subcity, houseNumber, allergies, assignedDoctorId, age, } = req.body;
            const patient = await patientRepo.findOne({ where: { id }, relations: ["assignedDoctor"] });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            if (phoneNumber && phoneNumber !== patient.phoneNumber) {
                const existingPhone = await patientRepo.findOne({ where: { phoneNumber } });
                if (existingPhone)
                    return res.status(400).json({ message: "This phone number is already assigned to another patient" });
            }
            if (cardNumber && cardNumber !== patient.cardNumber) {
                const existingCard = await patientRepo.findOne({ where: { cardNumber } });
                if (existingCard)
                    return res.status(400).json({ message: "Card number already in use" });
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
            });
            // Handle newly uploaded documents
            const uploadedFiles = req.files || [];
            if (uploadedFiles.length > 0) {
                const newUrls = uploadedFiles.map(f => `/uploads/medical_records/${f.filename}`);
                patient.documents = [...(patient.documents || []), ...newUrls];
            }
            const updated = await patientRepo.save(patient);
            return res.status(200).json({ message: "Patient updated successfully", patient: { ...updated, status: PatientController.getPatientStatus(updated) } });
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
            return res.status(500).json({ message: "Internal server error" });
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
            // 1. Check for internal duplicates in the Excel file
            const cardNumbersInFile = data
                .map(row => (row["CardNumber"] || row["Card"] || "").toString().trim())
                .filter(Boolean);
            const internalDuplicates = cardNumbersInFile.filter((item, index) => cardNumbersInFile.indexOf(item) !== index);
            if (internalDuplicates.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Duplicate card numbers found within the file: ${[...new Set(internalDuplicates)].join(", ")}`
                });
            }
            const phoneNumbersInFile = data
                .map(row => (row["Phone"] || row["PhoneNumber"] || "").toString().trim())
                .filter(Boolean);
            const phoneDuplicates = phoneNumbersInFile.filter((item, index) => phoneNumbersInFile.indexOf(item) !== index);
            if (phoneDuplicates.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Duplicate phone numbers found within the file: ${[...new Set(phoneDuplicates)].join(", ")}`
                });
            }
            // 2. Check for duplicates against the database
            if (cardNumbersInFile.length > 0) {
                const existingPatients = await patientRepo.find({
                    where: { cardNumber: (0, typeorm_1.In)(cardNumbersInFile) },
                    select: ["cardNumber"]
                });
                if (existingPatients.length > 0) {
                    const existingCards = existingPatients.map(p => p.cardNumber);
                    return res.status(400).json({
                        success: false,
                        message: `The following card numbers already exist in the system: ${existingCards.join(", ")}`
                    });
                }
            }
            if (phoneNumbersInFile.length > 0) {
                const uniquePhonesInFile = [...new Set(phoneNumbersInFile)];
                const existingPhones = await patientRepo.find({
                    where: { phoneNumber: (0, typeorm_1.In)(uniquePhonesInFile) },
                    select: ["phoneNumber"]
                });
                if (existingPhones.length > 0) {
                    const phones = existingPhones.map(p => p.phoneNumber);
                    return res.status(400).json({
                        success: false,
                        message: `The following phone numbers already exist in the system: ${phones.join(", ")}`
                    });
                }
            }
            // 3. Validate required fields in each row
            const invalidRows = data.filter(row => {
                const first = row["First Name"] || row["FirstName"];
                const last = row["Last Name"] || row["LastName"];
                const phone = row["Phone"] || row["PhoneNumber"];
                return !first || !last || !phone;
            });
            if (invalidRows.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: `Some rows are missing required fields (First Name, Last Name, Phone Number). Total invalid rows: ${invalidRows.length}`
                });
            }
            const patientsToCreate = data.map(row => {
                return patientRepo.create({
                    firstName: row["First Name"] || row["FirstName"],
                    lastName: row["Last Name"] || row["LastName"],
                    phoneNumber: String(row["Phone"] || row["PhoneNumber"] || ""),
                    gender: normalizeGender(row["Gender"]),
                    age: (row["Age"] && !isNaN(Number(row["Age"]))) ? Number(row["Age"]) : undefined,
                    cardNumber: row["CardNumber"] || row["Card"] ? String(row["CardNumber"] || row["Card"]).trim() : undefined,
                    city: row["City"],
                    subcity: row["Subcity"],
                    houseNumber: row["HouseNumber"],
                });
            });
            const savedPatients = await patientRepo.save(patientsToCreate);
            // Activate all new patients
            for (const p of savedPatients) {
                await PatientController.activatePatient(p, patientRepo);
            }
            return res.status(201).json({
                message: `${savedPatients.length} patients uploaded successfully`,
                count: savedPatients.length
            });
        }
        catch (error) {
            console.error("Error bulk uploading patients:", error);
            let message = "Bulk upload failed";
            if (error.code === "23505") {
                message = "Duplicate record found in database. One or more card numbers or phone numbers already exist.";
            }
            else if (error.message) {
                message = `Bulk upload failed: ${error.message}`;
            }
            return res.status(500).json({
                success: false,
                message,
                error: error.message || "Internal server error"
            });
        }
    }
    static async getActiveCount(req, res) {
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
                relations: ["assignedDoctor"], // include doctor info
                order: { createdAt: "DESC" },
            });
            return res.status(200).json(patients);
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
                relations: ["doctor", "services", "notes", "files"],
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
                relations: ["doctor", "services"],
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
                relations: ["assignedDoctor", "medicalRecords", "medicalRecords.services", "medicalRecords.services.baseService", "appointments", "payments"],
                order: { createdAt: "DESC" },
            });
            if (!assignedPatients || assignedPatients.length === 0) {
                return res.status(200).json([]);
            }
            const patientsWithStatus = assignedPatients.map((patient) => ({
                ...patient,
                status: PatientController.getPatientStatus(patient),
            }));
            return res.status(200).json(patientsWithStatus);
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