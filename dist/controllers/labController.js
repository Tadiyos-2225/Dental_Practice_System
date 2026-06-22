"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.LabController = void 0;
const data_source_1 = require("../config/data_source");
const Labresult_1 = require("../models/Labresult");
const MedicalRecord_1 = require("../models/MedicalRecord");
const User_1 = require("../models/User");
const notificationHandler_1 = require("../sockets/notificationHandler");
const RequestedService_1 = require("../models/RequestedService");
const Appointment_1 = require("../models/Appointment");
const Patient_1 = require("../models/Patient");
const typeorm_1 = require("typeorm");
const labResultRepo = data_source_1.AppDataSource.getRepository(Labresult_1.LabResult);
const recordRepo = data_source_1.AppDataSource.getRepository(MedicalRecord_1.MedicalRecord);
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
const requestedServiceRepo = data_source_1.AppDataSource.getRepository(RequestedService_1.RequestedService);
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
class LabController {
    // ✅ Create lab result
    // ✅ Get all pending lab requests (only Lab-type services)
    static async getPendingLabRequests(req, res) {
        try {
            const requests = await requestedServiceRepo
                .createQueryBuilder("rs")
                .innerJoinAndSelect("rs.medicalRecord", "medicalRecord")
                .leftJoinAndSelect("medicalRecord.patient", "patient")
                .leftJoinAndSelect("rs.baseService", "baseService")
                .where("rs.status = :status", { status: "Pending" })
                .andWhere("baseService.serviceType = :type", { type: "Lab" })
                .orderBy("rs.createdAt", "DESC")
                .getMany();
            return res.json(requests);
        }
        catch (error) {
            console.error("Error fetching lab requests:", error);
            return res.status(500).json({
                message: "Failed to fetch lab requests",
                error: error.message
            });
        }
    }
    // ✅ Get all completed lab requests (only Lab-type services)
    static async getCompletedResults(req, res) {
        try {
            const requests = await requestedServiceRepo
                .createQueryBuilder("rs")
                .innerJoinAndSelect("rs.medicalRecord", "medicalRecord")
                .leftJoinAndSelect("medicalRecord.patient", "patient")
                .leftJoinAndSelect("rs.baseService", "baseService")
                .where("rs.status = :status", { status: "Completed" })
                .andWhere("baseService.serviceType = :type", { type: "Lab" })
                .orderBy("rs.createdAt", "DESC")
                .getMany();
            return res.json(requests);
        }
        catch (error) {
            console.error("Error fetching completed results:", error);
            return res.status(500).json({
                message: "Failed to fetch completed results",
                error: error.message
            });
        }
    }
    // ✅ Get ALL lab requests — only Lab-type services (no status filter)
    static async getAllLabResults(req, res) {
        try {
            const requests = await requestedServiceRepo
                .createQueryBuilder("rs")
                .innerJoinAndSelect("rs.medicalRecord", "medicalRecord")
                .leftJoinAndSelect("medicalRecord.patient", "patient")
                .leftJoinAndSelect("rs.baseService", "baseService")
                .andWhere("baseService.serviceType = :type", { type: "Lab" })
                .orderBy("rs.createdAt", "DESC")
                .getMany();
            return res.json(requests);
        }
        catch (error) {
            console.error("Error fetching all lab requests:", error);
            return res.status(500).json({
                message: "Failed to fetch all lab requests",
                error: error.message
            });
        }
    }
    static async createLabResult(req, res) {
        try {
            const { recordId, testName, result, laboratoryName, serviceId, serviceDescription } = req.body;
            if (!recordId || !testName || !result || !laboratoryName) {
                return res.status(400).json({
                    message: "recordId, testName, result, and laboratoryName are required",
                });
            }
            const user = req.user;
            const record = await recordRepo.findOne({
                where: { id: recordId },
                relations: ["patient", "doctor", "services", "services.baseService"],
            });
            if (!record)
                return res.status(404).json({ message: "Medical record not found" });
            const files = req.files?.files || [];
            const singleFile = req.files?.file?.[0] || req.file;
            const allFiles = [];
            if (Array.isArray(files))
                allFiles.push(...files);
            if (singleFile)
                allFiles.push(singleFile);
            const documents = allFiles.map(f => ({
                filename: f.originalname,
                url: `/uploads/lab-results/${f.filename}`
            }));
            const fileUrl = documents[0]?.url;
            let updatedService;
            if (serviceId) {
                updatedService = record.services?.find((s) => s.id === Number(serviceId));
                if (!updatedService)
                    return res.status(404).json({ message: "Requested service not found in this record" });
                updatedService.status = "Completed";
                if (fileUrl)
                    updatedService.fileUrl = fileUrl;
                if (testName)
                    updatedService.testName = testName;
                if (result)
                    updatedService.result = result;
                if (laboratoryName)
                    updatedService.laboratoryName = laboratoryName;
                if (serviceDescription)
                    updatedService.baseService.description = serviceDescription;
                await requestedServiceRepo.save(updatedService);
            }
            const labResult = labResultRepo.create({
                medicalRecord: record,
                patient: record.patient,
                testName,
                result,
                laboratoryName,
                labUser: user,
                fileUrl,
                documents,
                request: updatedService,
            });
            await labResultRepo.save(labResult);
            // Emit real-time notification to the Doctor who ordered it
            if (record.doctor?.id) {
                (0, notificationHandler_1.emitToUser)(record.doctor.id, "lab_completed", {
                    message: `Lab results ready for ${record.patient?.firstName} ${record.patient?.lastName}`,
                    labResultId: labResult.id,
                });
            }
            // ✅ Check if ALL lab services for this record are now completed
            try {
                const appointmentRepo = data_source_1.AppDataSource.getRepository(Appointment_1.Appointment);
                const fullRecord = await recordRepo.findOne({
                    where: { id: recordId },
                    relations: ["services", "patient"]
                });
                if (fullRecord && fullRecord.services && fullRecord.services.length > 0) {
                    const allServicesDone = fullRecord.services.every(s => s.status === "Completed");
                    if (allServicesDone) {
                        const todayStart = new Date();
                        todayStart.setHours(0, 0, 0, 0);
                        const todayEnd = new Date();
                        todayEnd.setHours(23, 59, 59, 999);
                        const appointment = await appointmentRepo.findOne({
                            where: {
                                patient: { id: fullRecord.patient.id },
                                status: "InProgress",
                                appointmentDate: (0, typeorm_1.Between)(todayStart, todayEnd)
                            }
                        });
                        if (appointment) {
                            appointment.status = "Completed";
                            appointment.checkInStatus = "Seen";
                            await appointmentRepo.save(appointment);
                        }
                    }
                }
            }
            catch (checkErr) {
                console.error("Failed to auto-complete appointment via lab:", checkErr);
            }
            return res.status(201).json({
                message: "Lab result created successfully and requested service updated",
                labResult,
                serviceStatus: updatedService?.status,
                serviceDescription: updatedService?.baseService.description,
            });
        }
        catch (error) {
            console.error("Error creating lab result:", error);
            return res.status(500).json({
                message: "Failed to create lab result",
                error: error.message,
            });
        }
    }
    // ✅ Get lab results by patient
    static async getLabResultsByPatient(req, res) {
        try {
            const { patientId } = req.params;
            const results = await labResultRepo
                .createQueryBuilder("labResult")
                .leftJoinAndSelect("labResult.medicalRecord", "medicalRecord")
                .leftJoinAndSelect("labResult.patient", "patient")
                .leftJoinAndSelect("labResult.labUser", "labUser")
                .leftJoinAndSelect("medicalRecord.services", "requestedService")
                .leftJoinAndSelect("requestedService.baseService", "baseService")
                .where("patient.id = :patientId", { patientId })
                .orderBy("labResult.createdAt", "DESC")
                .getMany();
            return res.json(results);
        }
        catch (error) {
            return res.status(500).json({ message: "Failed to fetch lab results" });
        }
    }
    // ✅ Get lab results by medical record
    static async getLabResultsByRecord(req, res) {
        try {
            const { recordId } = req.params;
            const results = await labResultRepo
                .createQueryBuilder("labResult")
                .leftJoinAndSelect("labResult.medicalRecord", "medicalRecord")
                .leftJoinAndSelect("labResult.patient", "patient")
                .leftJoinAndSelect("labResult.labUser", "labUser")
                .leftJoinAndSelect("medicalRecord.services", "requestedService")
                .leftJoinAndSelect("requestedService.baseService", "baseService")
                .where("medicalRecord.id = :recordId", { recordId })
                .orderBy("labResult.createdAt", "DESC")
                .getMany();
            return res.json(results);
        }
        catch (error) {
            return res.status(500).json({ message: "Failed to fetch lab results" });
        }
    }
    // ✅ Update lab result
    static async updateLabResult(req, res) {
        try {
            const { id } = req.params;
            const { testName, result, laboratoryName } = req.body;
            const lab = await labResultRepo.findOne({
                where: { id: Number(id) },
                relations: ["medicalRecord", "patient", "labUser", "medicalRecord.services", "medicalRecord.services.baseService"],
            });
            if (!lab)
                return res.status(404).json({ message: "Lab result not found" });
            const files = req.files?.files || [];
            const singleFile = req.files?.file?.[0] || req.file;
            const allFiles = [];
            if (Array.isArray(files))
                allFiles.push(...files);
            if (singleFile)
                allFiles.push(singleFile);
            const newDocs = allFiles.map(f => ({
                filename: f.originalname,
                url: `/uploads/lab-results/${f.filename}`
            }));
            const fileUrl = newDocs[0]?.url;
            lab.testName = testName ?? lab.testName;
            lab.result = result ?? lab.result;
            lab.laboratoryName = laboratoryName ?? lab.laboratoryName;
            if (fileUrl)
                lab.fileUrl = fileUrl;
            if (newDocs.length > 0) {
                lab.documents = [...(lab.documents || []), ...newDocs];
            }
            await labResultRepo.save(lab);
            // Also update the associated requested service if possible
            // (This assumes a 1:1 or logic that links them, though the relationship might be loose in current code)
            // For now, focusing on the lab result entity which the frontend fetches.
            return res.json(lab);
        }
        catch (error) {
            return res.status(500).json({ message: "Failed to update lab result" });
        }
    }
    // ✅ Delete lab result
    static async deleteLabResult(req, res) {
        try {
            const { id } = req.params;
            const lab = await labResultRepo.findOne({
                where: { id: Number(id) },
                relations: ["medicalRecord", "patient", "labUser", "medicalRecord.services", "medicalRecord.services.baseService"],
            });
            if (!lab)
                return res.status(404).json({ message: "Lab result not found" });
            await labResultRepo.remove(lab);
            return res.json({ message: "Lab result deleted" });
        }
        catch (error) {
            console.error("Error deleting lab result:", error);
            let errorMessage = "Failed to delete lab result";
            if (error.code === '23503') {
                errorMessage = "Lab result cannot be deleted because it has associated records";
            }
            else if (error.message) {
                errorMessage = `Failed to delete lab result: ${error.message}`;
            }
            return res.status(500).json({
                message: errorMessage,
                error: error.message || "Failed to delete lab result"
            });
        }
    }
    static async getUnviewedCount(req, res) {
        try {
            const { doctorId } = req.params;
            const count = await labResultRepo.count({
                where: {
                    patient: { assignedDoctor: { id: doctorId } },
                    isViewedByDoctor: false,
                },
            });
            return res.json({ count });
        }
        catch (error) {
            console.error("Error fetching unviewed lab count:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async markAsViewed(req, res) {
        try {
            const { id } = req.params;
            const labResult = await labResultRepo.findOne({
                where: { id: Number(id) },
                relations: ["patient"]
            });
            if (!labResult)
                return res.status(404).json({ message: "Lab result not found" });
            labResult.isViewedByDoctor = true;
            await labResultRepo.save(labResult);
            // If lab result is seen by doctor, set patient status to "Completed"
            if (labResult.patient) {
                labResult.patient.status = "Completed";
                await patientRepo.save(labResult.patient);
            }
            return res.json({ message: "Acknowledged" });
        }
        catch (error) {
            console.error("Error marking lab as viewed:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}
exports.LabController = LabController;
//# sourceMappingURL=labController.js.map