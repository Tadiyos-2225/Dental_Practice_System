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
const crypto_1 = require("crypto");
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
            const { patientId, doctorId, description, prescribedMedicine, dosage, serviceIds, discounts, urgency, toothData, chiefComplaint, historyOfPresentIllness, pastMedicalHistory, pastDentalHistory, extraOralExamination, intraOralExamination, medications, treatmentPlan, procedures, vitalSigns, serviceQuantities } = req.body;
            const missingFields = [];
            if (!patientId || String(patientId).trim() === "")
                missingFields.push("patientId");
            if (!doctorId || String(doctorId).trim() === "")
                missingFields.push("doctorId");
            const patient = await patientRepo.findOne({
                where: { id: patientId },
                relations: ["medicalRecords"]
            });
            if (!patient)
                return res.status(404).json({ success: false, message: "Patient not found" });
            const isFirstVisit = !patient.medicalRecords || patient.medicalRecords.length === 0;
            if (isFirstVisit && (!chiefComplaint || String(chiefComplaint).trim() === "")) {
                missingFields.push("chiefComplaint");
            }
            if (missingFields.length > 0) {
                return res.status(400).json({
                    success: false,
                    message: "Missing required fields",
                    missingFields,
                });
            }
            const safeParse = (value, fallback = null) => {
                if (value === undefined || value === null || value === "")
                    return fallback;
                if (typeof value === "string") {
                    try {
                        return JSON.parse(value);
                    }
                    catch {
                        return fallback;
                    }
                }
                return value;
            };
            const parseDecimal = (value) => {
                if (value === undefined || value === null)
                    return null;
                const trimmed = String(value).trim();
                if (!trimmed)
                    return null;
                const numeric = Number(trimmed);
                return Number.isNaN(numeric) ? null : numeric;
            };
            const parseBloodPressure = (value) => {
                if (value === undefined || value === null)
                    return null;
                const match = String(value).trim().match(/^(\d+)\s*\/\s*(\d+)$/);
                if (!match)
                    return null;
                return {
                    bp_systolic: Number(match[1]),
                    bp_diastolic: Number(match[2]),
                };
            };
            const buildVitalPayload = (vitals) => {
                if (!vitals || typeof vitals !== "object")
                    return null;
                const payload = {};
                const bloodPressure = parseBloodPressure(vitals.bp);
                if (bloodPressure) {
                    payload.bp_systolic = bloodPressure.bp_systolic;
                    payload.bp_diastolic = bloodPressure.bp_diastolic;
                }
                const mappings = [
                    ["pulse", "pulse"],
                    ["temp", "temp"],
                    ["rr", "rr"],
                    ["spo2", "spo2"],
                    ["weight", "weight"],
                    ["height", "height"],
                    ["bmi", "bmi"],
                ];
                for (const [sourceKey, targetKey] of mappings) {
                    const numeric = parseDecimal(vitals[sourceKey]);
                    if (numeric !== null) {
                        payload[targetKey] = numeric;
                    }
                }
                return Object.keys(payload).length > 0 ? payload : null;
            };
            const parsedDiscounts = safeParse(discounts, {}) || {};
            const parsedTreatmentPlan = safeParse(treatmentPlan, []);
            const parsedMedications = safeParse(medications, null);
            const parsedToothData = safeParse(toothData, null);
            const parsedProcedures = safeParse(procedures, []);
            const uploadedFiles = req.files;
            const filePaths = uploadedFiles?.map(file => ({
                filename: file.originalname,
                url: `/uploads/medical_records/${file.filename}`
            })) || [];
            const doctor = await userRepo.findOneBy({ id: doctorId });
            if (!doctor)
                return res.status(404).json({ success: false, message: "Doctor not found" });
            let requestedServices = [];
            const parsedServiceIds = safeParse(serviceIds, []);
            const cleanedServiceIds = Array.isArray(parsedServiceIds)
                ? parsedServiceIds
                    .filter((id) => id !== '' && id !== null && id !== undefined && String(id).trim() !== '')
                    .map((id) => Number(id))
                    .filter((n) => !isNaN(n))
                : [];
            const parsedServiceQuantities = safeParse(serviceQuantities, {});
            const serviceQuantitiesMap = {};
            if (typeof parsedServiceQuantities === 'object' && parsedServiceQuantities !== null) {
                for (const [key, value] of Object.entries(parsedServiceQuantities)) {
                    const numKey = Number(key);
                    if (!Number.isNaN(numKey)) {
                        serviceQuantitiesMap[numKey] = Math.max(Number(value) || 1, 1);
                    }
                }
            }
            // ✅ PREVENT EMPTY RECORDS: Ensure at least one meaningful field has content
            const hasTextContent = [
                description, chiefComplaint, historyOfPresentIllness,
                pastMedicalHistory, pastDentalHistory, extraOralExamination,
                intraOralExamination, prescribedMedicine, dosage
            ].some(val => typeof val === "string" && val.trim().length > 0);
            const hasToothData = parsedToothData && typeof parsedToothData === "object" && Object.keys(parsedToothData).length > 0;
            const hasServices = cleanedServiceIds.length > 0;
            const hasMedications = Array.isArray(parsedMedications) && parsedMedications.some((m) => m && typeof m.drug === "string" && m.drug.trim().length > 0);
            const hasProcedures = Array.isArray(parsedProcedures) && parsedProcedures.length > 0;
            const hasTreatmentPlan = Array.isArray(parsedTreatmentPlan) && parsedTreatmentPlan.length > 0;
            const hasFiles = (uploadedFiles || []).length > 0;
            const parsedVitalsForCheck = safeParse(vitalSigns, null);
            const sanitizedVitalsForCheck = buildVitalPayload(parsedVitalsForCheck);
            const hasVitalSigns = sanitizedVitalsForCheck && Object.keys(sanitizedVitalsForCheck).length > 0;
            const hasAnyContent = hasTextContent || hasToothData || hasServices || hasMedications ||
                hasProcedures || hasTreatmentPlan || hasFiles || hasVitalSigns;
            if (!hasAnyContent) {
                return res.status(400).json({
                    success: false,
                    message: "Cannot create empty medical record. Please provide at least one piece of clinical information (diagnosis, notes, services, chart data, etc.).",
                });
            }
            if (cleanedServiceIds.length > 0) {
                const originalServices = await serviceRepo.findBy({ id: (0, typeorm_1.In)(cleanedServiceIds) });
                const serviceMap = new Map(originalServices.map(s => [s.id, s]));
                requestedServices = cleanedServiceIds.map(id => {
                    const s = serviceMap.get(id);
                    if (!s)
                        return null;
                    const serviceDiscount = Number(parsedDiscounts[s.id] || 0);
                    const qty = s.isPerUnit ? (serviceQuantitiesMap[s.id] || 1) : 1;
                    const unitCost = Number(s.price) * qty;
                    return requestedServiceRepo.create({
                        patient: { id: patient.id },
                        baseService: s,
                        status: "Pending",
                        payment_status: "Unpaid",
                        paid_balance: 0,
                        due_balance: Math.max(unitCost - serviceDiscount, 0),
                        discount: serviceDiscount,
                        urgency: urgency || "Routine",
                        quantity: qty,
                    });
                }).filter((rs) => rs !== null);
            }
            // Handle services from Treatment Plan
            if (Array.isArray(parsedTreatmentPlan) && parsedTreatmentPlan.length > 0) {
                const plannedServiceIds = parsedTreatmentPlan
                    .map((item) => item.serviceId)
                    .filter((id) => id !== '' && id !== null && id !== undefined && String(id).trim() !== '')
                    .map((id) => Number(id))
                    .filter((n) => !isNaN(n));
                if (plannedServiceIds.length > 0) {
                    const plannedServices = await serviceRepo.findBy({ id: (0, typeorm_1.In)(plannedServiceIds) });
                    const plannedRequestedServices = plannedServices.map(s => {
                        const planItem = parsedTreatmentPlan.find((item) => item.serviceId === s.id);
                        const qty = s.isPerUnit ? (planItem?.quantity || 1) : 1;
                        return requestedServiceRepo.create({
                            patient: { id: patient.id },
                            baseService: s,
                            status: "Pending",
                            payment_status: "Unpaid",
                            paid_balance: 0,
                            due_balance: Number(s.price) * qty,
                            discount: 0,
                            urgency: "Routine",
                            quantity: qty,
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
            const resolveProcedureCode = async (name, cost) => {
                const trimmedName = String(name || "").trim();
                if (!trimmedName)
                    return null;
                let procCode = await procedureCodeRepo.findOneBy({ description: trimmedName });
                if (!procCode) {
                    procCode = await procedureCodeRepo.save(procedureCodeRepo.create({
                        code: `CUSTOM-${(0, crypto_1.randomUUID)().slice(0, 8).toUpperCase()}`,
                        description: trimmedName,
                        defaultPrice: cost ?? undefined,
                        category: "Custom",
                    }));
                }
                if (!procCode?.id) {
                    throw new Error(`Failed to resolve procedure code for "${trimmedName}"`);
                }
                return procCode;
            };
            const normalizedProcedures = Array.isArray(parsedProcedures)
                ? parsedProcedures
                    .filter((procedure) => procedure?.name)
                    .map((procedure) => ({
                    name: String(procedure.name).trim(),
                    notes: normalize(procedure.notes),
                    cost: parseDecimal(procedure.cost) ?? undefined,
                    date: procedure.date ? new Date(procedure.date) : new Date(),
                }))
                : undefined;
            const parsedVitals = safeParse(vitalSigns, null);
            const sanitizedVitals = buildVitalPayload(parsedVitals);
            // Format vital signs for the JSON field (friendly format for frontend)
            const formattedVitals = parsedVitals && typeof parsedVitals === 'object' ? {
                bp: parsedVitals.bp,
                pulse: parsedVitals.pulse,
                temp: parsedVitals.temp,
                rr: parsedVitals.rr,
                spo2: parsedVitals.spo2,
                weight: parsedVitals.weight,
                height: parsedVitals.height,
                bmi: parsedVitals.bmi
            } : undefined;
            const record = medicalRepo.create({
                patient: { id: patient.id },
                doctor: { id: doctor.id },
                services: [],
                description: normalize(description),
                chiefComplaint: normalize(chiefComplaint),
                historyOfPresentIllness: normalize(historyOfPresentIllness),
                pastMedicalHistory: normalize(pastMedicalHistory),
                pastDentalHistory: normalize(pastDentalHistory),
                extraOralExamination: normalize(extraOralExamination),
                intraOralExamination: normalize(intraOralExamination),
                prescribedMedicine: normalize(prescribedMedicine),
                dosage: normalize(dosage),
                medications: parsedMedications,
                procedures: normalizedProcedures,
                treatmentPlan: parsedTreatmentPlan,
                toothData: parsedToothData,
                documents: filePaths,
                vitalSigns: formattedVitals,
                mobilityGrading: req.body.mobilityGrading || null
            });
            const tempRecord = await medicalRepo.save(record);
            const savedRecord = await medicalRepo.findOne({
                where: { id: tempRecord.id },
                relations: ["doctor", "patient", "services", "services.baseService", "vitals", "treatmentSteps", "treatmentSteps.procedure"]
            });
            if (!savedRecord) {
                throw new Error("Failed to retrieve saved record");
            }
            // ✅ Save Structured Vital Signs
            if (sanitizedVitals) {
                const vital = vitalRepo.create({
                    ...sanitizedVitals,
                    medicalRecord: { id: savedRecord.id },
                    patient: { id: patient.id }
                });
                await vitalRepo.save(vital);
            }
            // ✅ Save Structured Treatment Steps (from procedures)
            const procList = normalizedProcedures || [];
            if (Array.isArray(procList) && procList.length > 0) {
                for (const p of procList) {
                    if (!p?.name)
                        continue;
                    const procCode = await resolveProcedureCode(String(p.name), parseDecimal(p.cost));
                    const step = treatmentStepRepo.create({
                        procedure: procCode ? { id: procCode.id } : undefined,
                        notes: normalize(p.notes),
                        cost: Number(p.cost || 0),
                        status: "Completed",
                        completedAt: p.date ? new Date(p.date) : new Date(),
                        medicalRecord: { id: savedRecord.id }
                    });
                    await treatmentStepRepo.save(step);
                }
            }
            // Link requested services to this record and persist
            if (requestedServices.length > 0) {
                for (const rs of requestedServices) {
                    rs.medicalRecord = { id: savedRecord.id };
                    rs.patient = { id: patient.id };
                }
                await requestedServiceRepo.save(requestedServices);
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
                        // Update patient status only if they are not Inactive (card-expired patients
                        // keep Inactive status until Card Renewal payment is made which sets Active).
                        if (patient.status !== "Inactive") {
                            patient.status = "Completed";
                            await patientRepo.save(patient);
                        }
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
                        patient: { id: patient.id },
                        appointmentDate: new Date(followUpDate),
                        status: "Pending",
                        checkInStatus: "Scheduled",
                        doctorUser: { id: doctor.id }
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
                    medicalRecord: { id: savedRecord.id },
                    patient: { id: patient.id },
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
                        const qty = base.isPerUnit ? (Number(p.quantity) || 1) : 1;
                        const desiredCost = base.isPerUnit ? Number(base.price) * qty : Number(p.cost ?? base.price);
                        const discount = base.isPerUnit ? Math.max(Number(base.price) * qty - desiredCost, 0) : Math.max(Number(base.price) - desiredCost, 0);
                        const rs = requestedServiceRepo.create({
                            patient: { id: patient.id },
                            baseService: base,
                            medicalRecord: { id: savedRecord.id },
                            status: "Completed",
                            payment_status: "Unpaid",
                            paid_balance: 0,
                            due_balance: Math.max(desiredCost, 0),
                            discount,
                            urgency: "Routine",
                            quantity: qty,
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
        const { description, prescribedMedicine, dosage, serviceIds, discounts, toothData, chiefComplaint, historyOfPresentIllness, pastMedicalHistory, pastDentalHistory, extraOralExamination, intraOralExamination, medications, treatmentPlan, procedures, vitalSigns, serviceQuantities } = req.body;
        try {
            const record = await medicalRepo.findOne({
                where: { id: recordId },
                relations: ["services", "patient", "services.baseService", "vitals"],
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
            const safeParse = (value, fallback = null) => {
                if (value === undefined || value === null || value === "")
                    return fallback;
                if (typeof value === "string") {
                    try {
                        return JSON.parse(value);
                    }
                    catch {
                        return fallback;
                    }
                }
                return value;
            };
            const parseDecimal = (value) => {
                if (value === undefined || value === null)
                    return null;
                const trimmed = String(value).trim();
                if (!trimmed)
                    return null;
                const numeric = Number(trimmed);
                return Number.isNaN(numeric) ? null : numeric;
            };
            const parseBloodPressure = (value) => {
                if (value === undefined || value === null)
                    return null;
                const match = String(value).trim().match(/^(\d+)\s*\/\s*(\d+)$/);
                if (!match)
                    return null;
                return {
                    bp_systolic: Number(match[1]),
                    bp_diastolic: Number(match[2]),
                };
            };
            const buildVitalPayload = (vitals) => {
                if (!vitals || typeof vitals !== "object")
                    return null;
                const payload = {};
                const bloodPressure = parseBloodPressure(vitals.bp);
                if (bloodPressure) {
                    payload.bp_systolic = bloodPressure.bp_systolic;
                    payload.bp_diastolic = bloodPressure.bp_diastolic;
                }
                const mappings = [
                    ["pulse", "pulse"],
                    ["temp", "temp"],
                    ["rr", "rr"],
                    ["spo2", "spo2"],
                    ["weight", "weight"],
                    ["height", "height"],
                    ["bmi", "bmi"],
                ];
                for (const [sourceKey, targetKey] of mappings) {
                    const numeric = parseDecimal(vitals[sourceKey]);
                    if (numeric !== null) {
                        payload[targetKey] = numeric;
                    }
                }
                return Object.keys(payload).length > 0 ? payload : null;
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
            // Handle Vital Signs
            if (vitalSigns !== undefined) {
                const parsedVitals = safeParse(vitalSigns, null);
                // Update JSON field
                record.vitalSigns = parsedVitals && typeof parsedVitals === 'object' ? {
                    bp: parsedVitals.bp,
                    pulse: parsedVitals.pulse,
                    temp: parsedVitals.temp,
                    rr: parsedVitals.rr,
                    spo2: parsedVitals.spo2,
                    weight: parsedVitals.weight,
                    height: parsedVitals.height,
                    bmi: parsedVitals.bmi
                } : undefined;
                // Update or create VitalSign entity
                const sanitizedVitals = buildVitalPayload(parsedVitals);
                if (sanitizedVitals && record.patient) {
                    // Remove old vitals first
                    if (record.vitals && record.vitals.length > 0) {
                        await vitalRepo.remove(record.vitals);
                    }
                    const vital = vitalRepo.create({
                        ...sanitizedVitals,
                        medicalRecord: { id: record.id },
                        patient: { id: record.patient.id }
                    });
                    await vitalRepo.save(vital);
                }
            }
            if (req.body.mobilityGrading !== undefined)
                record.mobilityGrading = req.body.mobilityGrading;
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
                            patient: { id: record.patient.id },
                            baseService: s,
                            medicalRecord: { id: record.id },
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
                        medicalRecord: { id: updatedRecord.id },
                        patient: { id: record.patient.id },
                        testName: rs.baseService.name,
                        result: "Pending",
                        laboratoryName: "Pending"
                    }));
                    if (labRequests.length > 0) {
                        await labResultRepo.save(labRequests);
                        // If lab is requested, set patient status to "Seen" (unless card expired/Inactive —
                        // Inactive patients must pay Card Renewal first to become Active again).
                        if (record.patient.status !== "Inactive") {
                            record.patient.status = "Seen";
                            await patientRepo.save(record.patient);
                        }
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
                const cleanedServiceIds = Array.isArray(parsedServiceIds)
                    ? parsedServiceIds
                        .filter((id) => id !== '' && id !== null && id !== undefined && String(id).trim() !== '')
                        .map((id) => Number(id))
                        .filter((n) => !isNaN(n))
                    : [];
                const parsedDiscounts = typeof discounts === 'string' ? JSON.parse(discounts) : (discounts || {});
                const parsedServiceQuantities = safeParse(serviceQuantities, {});
                const serviceQuantitiesMap = {};
                if (typeof parsedServiceQuantities === 'object' && parsedServiceQuantities !== null) {
                    for (const [key, value] of Object.entries(parsedServiceQuantities)) {
                        const numKey = Number(key);
                        if (!Number.isNaN(numKey)) {
                            serviceQuantitiesMap[numKey] = Math.max(Number(value) || 1, 1);
                        }
                    }
                }
                const originalServices = await serviceRepo.findBy({ id: (0, typeorm_1.In)(cleanedServiceIds) });
                const requestedServices = originalServices.map(s => {
                    const serviceDiscount = Number(parsedDiscounts[s.id] || 0);
                    const qty = s.isPerUnit ? (serviceQuantitiesMap[s.id] || 1) : 1;
                    return requestedServiceRepo.create({
                        patient: { id: record.patient.id },
                        baseService: s,
                        medicalRecord: { id: record.id },
                        status: "Pending",
                        payment_status: "Unpaid",
                        paid_balance: 0,
                        due_balance: Math.max(Number(s.price) * qty - serviceDiscount, 0),
                        discount: serviceDiscount,
                        quantity: qty,
                    });
                });
                await requestedServiceRepo.save(requestedServices);
                record.services = [...(record.services || []), ...requestedServices];
                // Check if any of the added services are lab services
                const hasLabServices = originalServices.some(s => s.serviceType === "Lab");
                if (hasLabServices) {
                    record.patient.status = "Seen";
                    await patientRepo.save(record.patient);
                }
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
                        const qty = base.isPerUnit ? (Number(p.quantity) || 1) : 1;
                        const desiredCost = base.isPerUnit ? Number(base.price) * qty : Number(p.cost ?? base.price);
                        const discount = base.isPerUnit ? Math.max(Number(base.price) * qty - desiredCost, 0) : Math.max(Number(base.price) - desiredCost, 0);
                        toCreate.push(requestedServiceRepo.create({
                            patient: { id: record.patient.id },
                            baseService: base,
                            medicalRecord: { id: record.id },
                            status: "Completed",
                            payment_status: "Unpaid",
                            paid_balance: 0,
                            due_balance: Math.max(desiredCost, 0),
                            discount,
                            urgency: "Routine",
                            quantity: qty,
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
                const cleanedServiceIds = Array.isArray(parsedServiceIds)
                    ? parsedServiceIds.map((id) => Number(id)).filter((n) => !isNaN(n))
                    : [];
                // Only create LabResult entries for Lab-type services
                const labRequests = updatedRecord.services?.filter(s => s.status === "Pending" &&
                    cleanedServiceIds.includes(s.baseService.id) &&
                    s.baseService.serviceType === "Lab").map(rs => labResultRepo.create({
                    medicalRecord: { id: updatedRecord.id },
                    patient: { id: record.patient.id },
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
            let errorMessage = "Failed to delete medical record";
            if (error.code === '23503') {
                errorMessage = "Medical record cannot be deleted because it has associated records (requested services, lab results, etc.)";
            }
            else if (error.message) {
                errorMessage = `Failed to delete medical record: ${error.message}`;
            }
            return res.status(500).json({
                message: errorMessage,
                error: error.message || "Failed to delete record"
            });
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