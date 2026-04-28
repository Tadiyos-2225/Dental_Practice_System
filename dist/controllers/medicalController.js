"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MedicalController = void 0;
const data_source_1 = require("../config/data_source");
const MedicalRecord_1 = require("../models/MedicalRecord");
const Patient_1 = require("../models/Patient");
const User_1 = require("../models/User");
const Service_1 = require("../models/Service");
const RequestedService_1 = require("../models/RequestedService");
const Labresult_1 = require("../models/Labresult");
const typeorm_1 = require("typeorm");
const Appointment_1 = require("../models/Appointment");
const VitalSign_1 = require("../models/VitalSign");
const TreatmentStep_1 = require("../models/TreatmentStep");
const ProcedureCode_1 = require("../models/ProcedureCode");
const medicalRepo = data_source_1.AppDataSource.getRepository(MedicalRecord_1.MedicalRecord);
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
const serviceRepo = data_source_1.AppDataSource.getRepository(Service_1.Service);
const requestedServiceRepo = data_source_1.AppDataSource.getRepository(RequestedService_1.RequestedService);
const labResultRepo = data_source_1.AppDataSource.getRepository(Labresult_1.LabResult);
const vitalRepo = data_source_1.AppDataSource.getRepository(VitalSign_1.VitalSign);
const treatmentStepRepo = data_source_1.AppDataSource.getRepository(TreatmentStep_1.TreatmentStep);
const procedureCodeRepo = data_source_1.AppDataSource.getRepository(ProcedureCode_1.ProcedureCode);
class MedicalController {
    static async createRecord(req, res) {
        try {
            const { patientId, doctorId, description, prescribedMedicine, dosage, serviceIds, discounts, urgency, toothData, chiefComplaint, historyOfPresentIllness, pastMedicalHistory, pastDentalHistory, extraOralExamination, intraOralExamination, medications, treatmentPlan, procedures, vitalSigns } = req.body;
            const uploadedFiles = req.files;
            const filePaths = uploadedFiles?.map(file => ({
                filename: file.originalname,
                url: `/uploads/medical_records/${file.filename}`
            })) || [];
            const patient = await patientRepo.findOneBy({ id: patientId });
            const doctor = await userRepo.findOneBy({ id: doctorId });
            if (!patient)
                return res.status(404).json({ success: false, message: "Patient not found" });
            if (!doctor)
                return res.status(404).json({ success: false, message: "Doctor not found" });
            let requestedServices = [];
            const parsedServiceIds = typeof serviceIds === 'string' ? JSON.parse(serviceIds) : serviceIds;
            if (Array.isArray(parsedServiceIds) && parsedServiceIds.length > 0) {
                const originalServices = await serviceRepo.findBy({ id: (0, typeorm_1.In)(parsedServiceIds) });
                const parsedDiscounts = typeof discounts === 'string' ? JSON.parse(discounts) : (discounts || {});
                requestedServices = originalServices.map(s => {
                    const serviceDiscount = Number(parsedDiscounts[s.id] || 0);
                    return requestedServiceRepo.create({
                        patient,
                        baseService: s,
                        status: "Pending",
                        payment_status: "Unpaid",
                        paid_balance: 0,
                        due_balance: Math.max(Number(s.price) - serviceDiscount, 0),
                        discount: serviceDiscount,
                        urgency: urgency || "Routine",
                    });
                });
            }
            // Handle services from Treatment Plan
            const parsedTreatmentPlan = typeof treatmentPlan === 'string' ? JSON.parse(treatmentPlan) : (treatmentPlan || []);
            if (Array.isArray(parsedTreatmentPlan) && parsedTreatmentPlan.length > 0) {
                const plannedServiceIds = parsedTreatmentPlan.map((item) => item.serviceId).filter(Boolean);
                if (plannedServiceIds.length > 0) {
                    const plannedServices = await serviceRepo.findBy({ id: (0, typeorm_1.In)(plannedServiceIds) });
                    const plannedRequestedServices = plannedServices.map(s => {
                        const planItem = parsedTreatmentPlan.find((item) => item.serviceId === s.id);
                        return requestedServiceRepo.create({
                            patient,
                            baseService: s,
                            status: "Pending",
                            payment_status: "Unpaid",
                            paid_balance: 0,
                            due_balance: Number(s.price),
                            discount: 0,
                            urgency: "Routine",
                        });
                    });
                    requestedServices = [...requestedServices, ...plannedRequestedServices];
                }
            }
            const normalize = (v) => {
                if (typeof v === 'string') {
                    const trimmed = v.trim();
                    return trimmed.length ? trimmed : null;
                }
                return v ?? null;
            };
            const record = medicalRepo.create({
                patient,
                doctor,
                services: [],
                description: normalize(description),
                chiefComplaint: normalize(chiefComplaint),
                historyOfPresentIllness: normalize(historyOfPresentIllness),
                pastMedicalHistory: normalize(pastMedicalHistory),
                pastDentalHistory: normalize(pastDentalHistory),
                extraOralExamination: normalize(extraOralExamination),
                intraOralExamination: normalize(intraOralExamination),
                prescribedMedicine,
                dosage,
                medications: typeof medications === 'string' ? JSON.parse(medications) : medications,
                treatmentPlan: parsedTreatmentPlan,
                toothData: typeof toothData === 'string' ? JSON.parse(toothData) : toothData,
                documents: filePaths
            });
            const savedRecord = await medicalRepo.save(record);
            // ✅ Save Structured Vital Signs
            const parsedVitals = typeof vitalSigns === 'string' ? JSON.parse(vitalSigns) : vitalSigns;
            if (parsedVitals) {
                const vital = vitalRepo.create({
                    ...parsedVitals,
                    medicalRecord: savedRecord,
                    patient: patient
                });
                await vitalRepo.save(vital);
            }
            // ✅ Save Structured Treatment Steps (from procedures)
            const procList = typeof procedures === 'string' ? JSON.parse(procedures) : (procedures || []);
            if (Array.isArray(procList) && procList.length > 0) {
                for (const p of procList) {
                    if (!p?.name)
                        continue;
                    const procCode = await procedureCodeRepo.findOneBy({ description: p.name });
                    const step = treatmentStepRepo.create({
                        procedure: procCode || { description: p.name },
                        notes: p.notes,
                        cost: Number(p.cost || 0),
                        status: "Completed",
                        completedAt: new Date(),
                        medicalRecord: savedRecord
                    });
                    await treatmentStepRepo.save(step);
                }
            }
            // Link requested services to this record and persist
            if (requestedServices.length > 0) {
                for (const rs of requestedServices) {
                    rs.medicalRecord = savedRecord;
                    rs.patient = patient;
                }
                await requestedServiceRepo.save(requestedServices);
                savedRecord.services = requestedServices;
                await medicalRepo.save(savedRecord);
            }
            // ✅ Automatically complete today's In-Progress appointment if no labs are requested
            try {
                const appointmentRepo = data_source_1.AppDataSource.getRepository(Appointment_1.Appointment);
                const todayStart = new Date();
                todayStart.setHours(0, 0, 0, 0);
                const todayEnd = new Date();
                todayEnd.setHours(23, 59, 59, 999);
                const appointment = await appointmentRepo.findOne({
                    where: {
                        patient: { id: patient.id },
                        status: "InProgress",
                        appointmentDate: (0, typeorm_1.Between)(todayStart, todayEnd)
                    }
                });
                if (appointment) {
                    // If no Lab-type services are requested, the visit is done immediately
                    const hasLabServices = requestedServices.some(rs => rs.baseService.serviceType === "Lab");
                    if (!hasLabServices) {
                        appointment.status = "Completed";
                        appointment.checkInStatus = "Seen";
                        await appointmentRepo.save(appointment);
                    }
                }
            }
            catch (apptErr) {
                console.error("Failed to sync appointment status:", apptErr);
            }
            // ✅ Create Follow-up Appointment if requested (no service required)
            try {
                const { followUpDate } = req.body;
                if (followUpDate) {
                    const appointmentRepo = data_source_1.AppDataSource.getRepository(Appointment_1.Appointment);
                    const followUpAppt = appointmentRepo.create({
                        patient,
                        appointmentDate: new Date(followUpDate),
                        status: "Pending",
                        checkInStatus: "Scheduled",
                        doctorUser: doctor
                    });
                    await appointmentRepo.save(followUpAppt);
                }
            }
            catch (followUpErr) {
                console.error("Failed to create follow-up appointment:", followUpErr);
            }
            if (requestedServices.length > 0) {
                // Only create LabResult entries for Lab-type services
                const labRequests = requestedServices
                    .filter(rs => rs.baseService.serviceType === "Lab")
                    .map(rs => labResultRepo.create({
                    medicalRecord: savedRecord,
                    patient: patient,
                    testName: rs.baseService.name,
                    result: "Pending",
                    laboratoryName: "Pending"
                }));
                if (labRequests.length > 0) {
                    await labResultRepo.save(labRequests);
                }
            }
            // ✅ Create Requested Services from Procedures (Performed Today)
            try {
                const procList = typeof procedures === 'string' ? JSON.parse(procedures) : (procedures || []);
                if (Array.isArray(procList) && procList.length > 0) {
                    for (const p of procList) {
                        if (!p?.name)
                            continue;
                        const base = await serviceRepo.findOne({ where: { name: p.name, serviceType: "Treatment" } });
                        if (!base)
                            continue;
                        const exists = await requestedServiceRepo.findOne({
                            where: { patient: { id: patient.id }, baseService: { id: base.id }, medicalRecord: { id: savedRecord.id } },
                            relations: ["baseService", "medicalRecord", "patient"]
                        });
                        if (exists)
                            continue;
                        const desiredCost = Number(p.cost ?? base.price);
                        const discount = Math.max(Number(base.price) - desiredCost, 0);
                        const rs = requestedServiceRepo.create({
                            patient,
                            baseService: base,
                            medicalRecord: savedRecord,
                            status: "Completed",
                            payment_status: "Unpaid",
                            paid_balance: 0,
                            due_balance: Math.max(desiredCost, 0),
                            discount,
                            urgency: "Routine",
                        });
                        await requestedServiceRepo.save(rs);
                    }
                }
            }
            catch (procErr) {
                console.error("Failed to create requested services from procedures:", procErr);
            }
            return res.status(201).json({
                success: true,
                message: "Record created successfully",
                record: savedRecord,
            });
        }
        catch (error) {
            console.error("Error creating record:", error);
            return res.status(500).json({
                success: false,
                message: "Failed to create record",
                error: error.message,
            });
        }
    }
    static async getRecordById(req, res) {
        const { recordId } = req.params;
        try {
            const record = await medicalRepo.findOne({
                where: { id: recordId },
                relations: ["doctor", "patient", "services", "services.baseService", "vitals", "treatmentSteps", "treatmentSteps.procedure"],
            });
            if (!record)
                return res.status(404).json({ message: "Record not found" });
            return res.status(200).json({ message: "Record fetched successfully", record });
        }
        catch (error) {
            console.error("Error fetching record:", error);
            return res.status(500).json({ message: "Failed to fetch record", error: error.message });
        }
    }
    // ✅ Update a record
    static async updateRecord(req, res) {
        const { recordId } = req.params;
        const { description, prescribedMedicine, dosage, serviceIds, discounts, toothData, chiefComplaint, historyOfPresentIllness, pastMedicalHistory, pastDentalHistory, extraOralExamination, intraOralExamination, medications, treatmentPlan, procedures } = req.body;
        try {
            const record = await medicalRepo.findOne({
                where: { id: recordId },
                relations: ["services", "patient", "services.baseService"],
            });
            if (!record)
                return res.status(404).json({ message: "Record not found" });
            const normalize = (v) => {
                if (typeof v === 'string') {
                    const trimmed = v.trim();
                    return trimmed.length ? trimmed : null;
                }
                return v ?? null;
            };
            if (description !== undefined)
                record.description = normalize(description);
            if (chiefComplaint !== undefined)
                record.chiefComplaint = normalize(chiefComplaint);
            if (historyOfPresentIllness !== undefined)
                record.historyOfPresentIllness = normalize(historyOfPresentIllness);
            if (pastMedicalHistory !== undefined)
                record.pastMedicalHistory = normalize(pastMedicalHistory);
            if (pastDentalHistory !== undefined)
                record.pastDentalHistory = normalize(pastDentalHistory);
            if (extraOralExamination !== undefined)
                record.extraOralExamination = normalize(extraOralExamination);
            if (intraOralExamination !== undefined)
                record.intraOralExamination = normalize(intraOralExamination);
            if (prescribedMedicine !== undefined)
                record.prescribedMedicine = prescribedMedicine;
            if (dosage !== undefined)
                record.dosage = dosage;
            if (medications !== undefined)
                record.medications = typeof medications === 'string' ? JSON.parse(medications) : medications;
            if (procedures !== undefined)
                record.procedures = typeof procedures === 'string' ? JSON.parse(procedures) : procedures;
            if (treatmentPlan !== undefined) {
                const parsedTreatmentPlan = typeof treatmentPlan === 'string' ? JSON.parse(treatmentPlan) : treatmentPlan;
                // Identify new planned services that aren't already requested for this record
                const newPlannedItems = Array.isArray(parsedTreatmentPlan) ? parsedTreatmentPlan.filter((item) => item.serviceId &&
                    !record.services?.some(rs => rs.baseService?.id === item.serviceId)) : [];
                if (newPlannedItems.length > 0) {
                    const newPlannedServiceIds = newPlannedItems.map((i) => i.serviceId);
                    const plannedServicesData = await serviceRepo.findBy({ id: (0, typeorm_1.In)(newPlannedServiceIds) });
                    const newRequestedServices = plannedServicesData.map(s => {
                        const itm = newPlannedItems.find((i) => i.serviceId === s.id) || {};
                        const planDiscount = Number(itm.discount || 0);
                        const taken = Boolean(itm.taken);
                        return requestedServiceRepo.create({
                            patient: record.patient,
                            baseService: s,
                            medicalRecord: record,
                            status: taken ? "Completed" : "Pending",
                            payment_status: "Unpaid",
                            paid_balance: 0,
                            due_balance: Math.max(Number(s.price) - planDiscount, 0),
                            discount: planDiscount,
                            urgency: "Routine",
                        });
                    });
                    await requestedServiceRepo.save(newRequestedServices);
                    record.services = [...(record.services || []), ...newRequestedServices];
                    // Only create LabResult entries for Lab-type services
                    const labRequests = newRequestedServices
                        .filter(rs => rs.baseService.serviceType === "Lab")
                        .map(rs => labResultRepo.create({
                        medicalRecord: record,
                        patient: record.patient,
                        testName: rs.baseService.name,
                        result: "Pending",
                        laboratoryName: "Pending"
                    }));
                    if (labRequests.length > 0) {
                        await labResultRepo.save(labRequests);
                    }
                }
                // Sync discounts/status to already-requested services from plan
                if (Array.isArray(parsedTreatmentPlan) && record.services?.length) {
                    let changed = false;
                    for (const item of parsedTreatmentPlan) {
                        if (!item?.serviceId)
                            continue;
                        const rs = record.services.find(s => s.baseService?.id === item.serviceId);
                        if (!rs)
                            continue;
                        const planDiscount = Number(item.discount || 0);
                        const taken = Boolean(item.taken);
                        const newDue = Math.max(Number(rs.baseService?.price || rs.due_balance) - planDiscount, 0);
                        if (rs.discount !== planDiscount || rs.status !== (taken ? "Completed" : rs.status) || rs.due_balance !== newDue) {
                            rs.discount = planDiscount;
                            rs.due_balance = newDue;
                            if (taken)
                                rs.status = "Completed";
                            changed = true;
                        }
                    }
                    if (changed) {
                        await requestedServiceRepo.save(record.services);
                    }
                }
                record.treatmentPlan = parsedTreatmentPlan;
            }
            if (toothData !== undefined)
                record.toothData = typeof toothData === 'string' ? JSON.parse(toothData) : toothData;
            const uploadedFiles = req.files;
            if (uploadedFiles && uploadedFiles.length > 0) {
                record.documents = uploadedFiles.map(file => ({
                    filename: file.originalname,
                    url: `/uploads/medical_records/${file.filename}`
                }));
            }
            if (serviceIds) {
                const parsedServiceIds = typeof serviceIds === 'string' ? JSON.parse(serviceIds) : serviceIds;
                const parsedDiscounts = typeof discounts === 'string' ? JSON.parse(discounts) : (discounts || {});
                const originalServices = await serviceRepo.findBy({ id: (0, typeorm_1.In)(parsedServiceIds) });
                const requestedServices = originalServices.map(s => {
                    const serviceDiscount = Number(parsedDiscounts[s.id] || 0);
                    return requestedServiceRepo.create({
                        patient: record.patient,
                        baseService: s,
                        medicalRecord: record,
                        status: "Pending",
                        payment_status: "Unpaid",
                        paid_balance: 0,
                        due_balance: Math.max(Number(s.price) - serviceDiscount, 0),
                        discount: serviceDiscount
                    });
                });
                await requestedServiceRepo.save(requestedServices);
                record.services = [...(record.services || []), ...requestedServices];
            }
            // ✅ Create Requested Services from Procedures (Performed Today)
            try {
                const procList = typeof record.procedures === 'string' ? JSON.parse(record.procedures) : (record.procedures || []);
                if (Array.isArray(procList) && procList.length > 0) {
                    const toCreate = [];
                    for (const p of procList) {
                        if (!p?.name)
                            continue;
                        const base = await serviceRepo.findOne({ where: { name: p.name, serviceType: "Treatment" } });
                        if (!base)
                            continue;
                        const exists = (record.services || []).some(s => s.baseService?.id === base.id);
                        if (exists)
                            continue;
                        const desiredCost = Number(p.cost ?? base.price);
                        const discount = Math.max(Number(base.price) - desiredCost, 0);
                        toCreate.push(requestedServiceRepo.create({
                            patient: record.patient,
                            baseService: base,
                            medicalRecord: record,
                            status: "Completed",
                            payment_status: "Unpaid",
                            paid_balance: 0,
                            due_balance: Math.max(desiredCost, 0),
                            discount,
                            urgency: "Routine",
                        }));
                    }
                    if (toCreate.length > 0) {
                        await requestedServiceRepo.save(toCreate);
                        record.services = [...(record.services || []), ...toCreate];
                    }
                }
            }
            catch (procErr) {
                console.error("Failed to create requested services from procedures:", procErr);
            }
            const updatedRecord = await medicalRepo.save(record);
            if (serviceIds) {
                const parsedServiceIds = typeof serviceIds === 'string' ? JSON.parse(serviceIds) : serviceIds;
                // Only create LabResult entries for Lab-type services
                const labRequests = updatedRecord.services?.filter(s => s.status === "Pending" &&
                    parsedServiceIds.includes(s.baseService.id) &&
                    s.baseService.serviceType === "Lab").map(rs => labResultRepo.create({
                    medicalRecord: updatedRecord,
                    patient: record.patient,
                    testName: rs.baseService.name,
                    result: "Pending",
                    laboratoryName: "Pending"
                })) || [];
                if (labRequests.length > 0) {
                    await labResultRepo.save(labRequests);
                }
            }
            return res.status(200).json({ message: "Record updated successfully", record: updatedRecord });
        }
        catch (error) {
            console.error("Error updating record:", error);
            return res.status(500).json({ message: "Failed to update record", error: error.message });
        }
    }
    // ✅ Delete a record
    static async deleteRecord(req, res) {
        const { recordId } = req.params;
        try {
            const record = await medicalRepo.findOne({ where: { id: recordId } });
            if (!record)
                return res.status(404).json({ message: "Medical record not found" });
            await medicalRepo.remove(record);
            return res.status(200).json({ message: "Medical record deleted successfully" });
        }
        catch (error) {
            console.error("Error deleting record:", error);
            return res.status(500).json({ message: "Failed to delete record", error: error.message });
        }
    }
    // ✅ Get all records for a patient
    static async getPatientRecords(req, res) {
        const { patientId } = req.params;
        // UUID validation
        const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
        if (!uuidRegex.test(patientId)) {
            return res.status(400).json({ message: "Invalid patient ID format. Must be a valid UUID." });
        }
        try {
            const records = await medicalRepo.find({
                where: { patient: { id: patientId } },
                relations: ["doctor", "services", "services.baseService", "vitals", "treatmentSteps", "treatmentSteps.procedure"],
                order: { createdAt: "DESC" },
            });
            return res.status(200).json({ count: records.length, records });
        }
        catch (error) {
            console.error("Error fetching patient records:", error);
            return res.status(500).json({ message: "Failed to fetch patient records", error: error.message });
        }
    }
}
exports.MedicalController = MedicalController;
//# sourceMappingURL=medicalController.js.map