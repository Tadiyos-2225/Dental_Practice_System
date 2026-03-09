import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { MedicalRecord } from "../models/MedicalRecord";
import { Patient } from "../models/Patient";
import { User } from "../models/User";
import { Service } from "../models/Service";
import { RequestedService } from "../models/RequestedService";
import { LabResult } from "../models/Labresult";
import { In, Between } from "typeorm";
import { Appointment } from "../models/Appointment";

const medicalRepo = AppDataSource.getRepository(MedicalRecord);
const patientRepo = AppDataSource.getRepository(Patient);
const userRepo = AppDataSource.getRepository(User);
const serviceRepo = AppDataSource.getRepository(Service);
const requestedServiceRepo = AppDataSource.getRepository(RequestedService);
const labResultRepo = AppDataSource.getRepository(LabResult);

export class MedicalController {

  static async createRecord(req: Request, res: Response) {
    try {

      const {
        patientId, doctorId, description, prescribedMedicine, dosage, serviceIds, discounts, urgency, toothData,
        chiefComplaint, historyOfPresentIllness, pastMedicalHistory, pastDentalHistory, extraOralExamination, intraOralExamination,
        medications, treatmentPlan
      } = req.body;

      const uploadedFiles = req.files as Express.Multer.File[];
      const filePaths = uploadedFiles?.map(file => ({
        filename: file.originalname,
        url: `/uploads/medical_records/${file.filename}`
      })) || [];

      const patient = await patientRepo.findOneBy({ id: patientId });
      const doctor = await userRepo.findOneBy({ id: doctorId });

      if (!patient) return res.status(404).json({ success: false, message: "Patient not found" });
      if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

      let requestedServices: RequestedService[] = [];

      const parsedServiceIds = typeof serviceIds === 'string' ? JSON.parse(serviceIds) : serviceIds;

      if (Array.isArray(parsedServiceIds) && parsedServiceIds.length > 0) {
        const originalServices = await serviceRepo.findBy({ id: In(parsedServiceIds) });

        const parsedDiscounts = typeof discounts === 'string' ? JSON.parse(discounts) : (discounts || {});

        requestedServices = originalServices.map(s => {
          const serviceDiscount = Number(parsedDiscounts[s.id] || 0);
          return requestedServiceRepo.create({
            patient,
            baseService: s,
            status: "Pending",
            payment_status: "Pending",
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
        const plannedServiceIds = parsedTreatmentPlan.map((item: any) => item.serviceId).filter(Boolean);
        if (plannedServiceIds.length > 0) {
          const plannedServices = await serviceRepo.findBy({ id: In(plannedServiceIds) });
          const plannedRequestedServices = plannedServices.map(s => {
            const planItem = parsedTreatmentPlan.find((item: any) => item.serviceId === s.id);
            return requestedServiceRepo.create({
              patient,
              baseService: s,
              status: "Pending",
              payment_status: "Pending",
              paid_balance: 0,
              due_balance: Number(s.price),
              discount: 0,
              urgency: "Routine",
            });
          });
          requestedServices = [...requestedServices, ...plannedRequestedServices];
        }
      }

      if (requestedServices.length > 0) {
        await requestedServiceRepo.save(requestedServices);
      }

      const record = medicalRepo.create({
        patient,
        doctor,
        services: requestedServices,
        description,
        chiefComplaint,
        historyOfPresentIllness,
        pastMedicalHistory,
        pastDentalHistory,
        extraOralExamination,
        intraOralExamination,
        prescribedMedicine,
        dosage,
        medications: typeof medications === 'string' ? JSON.parse(medications) : medications,
        treatmentPlan: parsedTreatmentPlan,
        toothData: typeof toothData === 'string' ? JSON.parse(toothData) : toothData,
        documents: filePaths
      });

      const savedRecord = await medicalRepo.save(record);

      // ✅ Automatically complete today's In-Progress appointment if no labs are requested
      try {
        const appointmentRepo = AppDataSource.getRepository(Appointment);
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);
        const todayEnd = new Date();
        todayEnd.setHours(23, 59, 59, 999);

        const appointment = await appointmentRepo.findOne({
          where: {
            patient: { id: patient.id },
            status: "InProgress",
            appointmentDate: Between(todayStart, todayEnd)
          }
        });

        if (appointment) {
          // If no labs requested, the visit is done
          if (requestedServices.length === 0) {
            appointment.status = "Completed";
            appointment.checkInStatus = "Seen";
            await appointmentRepo.save(appointment);
          }
        }
      } catch (apptErr) {
        console.error("Failed to sync appointment status:", apptErr);
      }

      if (requestedServices.length > 0) {
        const labRequests = requestedServices
          .filter(rs => !["Card Renewal", "Patient Card"].includes(rs.baseService.name || ""))
          .map(rs =>
            labResultRepo.create({
              medicalRecord: savedRecord,
              patient: patient,
              testName: rs.baseService.name,
              result: "Pending",
              laboratoryName: "Pending"
            })
          );
        if (labRequests.length > 0) {
          await labResultRepo.save(labRequests);
        }
      }

      return res.status(201).json({
        success: true,
        message: "Record created successfully",
        record: savedRecord,
      });
    } catch (error) {
      console.error("Error creating record:", error);
      return res.status(500).json({
        success: false,
        message: "Failed to create record",
        error: (error as Error).message,
      });
    }
  }

  static async getRecordById(req: Request, res: Response) {
    const { recordId } = req.params;

    try {
      const record = await medicalRepo.findOne({
        where: { id: recordId },
        relations: ["doctor", "patient", "services", "services.baseService"],
      });

      if (!record) return res.status(404).json({ message: "Record not found" });

      return res.status(200).json({ message: "Record fetched successfully", record });
    } catch (error) {
      console.error("Error fetching record:", error);
      return res.status(500).json({ message: "Failed to fetch record", error: (error as Error).message });
    }
  }

  // ✅ Update a record
  static async updateRecord(req: Request, res: Response) {
    const { recordId } = req.params;
    const {
      description, prescribedMedicine, dosage, serviceIds, discounts, toothData,
      chiefComplaint, historyOfPresentIllness, pastMedicalHistory, pastDentalHistory, extraOralExamination, intraOralExamination,
      medications, treatmentPlan
    } = req.body;

    try {
      const record = await medicalRepo.findOne({
        where: { id: recordId },
        relations: ["services", "patient", "services.baseService"],
      });
      if (!record) return res.status(404).json({ message: "Record not found" });

      if (description !== undefined) record.description = description;
      if (chiefComplaint !== undefined) record.chiefComplaint = chiefComplaint;
      if (historyOfPresentIllness !== undefined) record.historyOfPresentIllness = historyOfPresentIllness;
      if (pastMedicalHistory !== undefined) record.pastMedicalHistory = pastMedicalHistory;
      if (pastDentalHistory !== undefined) record.pastDentalHistory = pastDentalHistory;
      if (extraOralExamination !== undefined) record.extraOralExamination = extraOralExamination;
      if (intraOralExamination !== undefined) record.intraOralExamination = intraOralExamination;
      if (prescribedMedicine !== undefined) record.prescribedMedicine = prescribedMedicine;
      if (dosage !== undefined) record.dosage = dosage;
      if (medications !== undefined) record.medications = typeof medications === 'string' ? JSON.parse(medications) : medications;

      if (treatmentPlan !== undefined) {
        const parsedTreatmentPlan = typeof treatmentPlan === 'string' ? JSON.parse(treatmentPlan) : treatmentPlan;

        // Identify new planned services that aren't already requested for this record
        const newPlannedItems = Array.isArray(parsedTreatmentPlan) ? parsedTreatmentPlan.filter((item: any) =>
          item.serviceId &&
          !record.services?.some(rs => rs.baseService?.id === item.serviceId)
        ) : [];

        if (newPlannedItems.length > 0) {
          const newPlannedServiceIds = newPlannedItems.map((i: any) => i.serviceId);
          const plannedServicesData = await serviceRepo.findBy({ id: In(newPlannedServiceIds) });

          const newRequestedServices = plannedServicesData.map(s => requestedServiceRepo.create({
            patient: record.patient,
            baseService: s,
            status: "Pending",
            payment_status: "Pending",
            paid_balance: 0,
            due_balance: Number(s.price),
            discount: 0,
            urgency: "Routine",
          }));

          await requestedServiceRepo.save(newRequestedServices);
          record.services = [...(record.services || []), ...newRequestedServices];

          // Also create lab requests for these new services
          const labRequests = newRequestedServices
            .filter(rs => !["Card Renewal", "Patient Card"].includes(rs.baseService.name || ""))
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

        record.treatmentPlan = parsedTreatmentPlan;
      }

      if (toothData !== undefined) record.toothData = typeof toothData === 'string' ? JSON.parse(toothData) : toothData;

      const uploadedFiles = req.files as Express.Multer.File[];
      if (uploadedFiles && uploadedFiles.length > 0) {
        record.documents = uploadedFiles.map(file => ({
          filename: file.originalname,
          url: `/uploads/medical_records/${file.filename}`
        }));
      }

      if (serviceIds) {
        const parsedServiceIds = typeof serviceIds === 'string' ? JSON.parse(serviceIds) : serviceIds;
        const parsedDiscounts = typeof discounts === 'string' ? JSON.parse(discounts) : (discounts || {});
        const originalServices = await serviceRepo.findBy({ id: In(parsedServiceIds) });
        const requestedServices = originalServices.map(s => {
          const serviceDiscount = Number(parsedDiscounts[s.id] || 0);
          return requestedServiceRepo.create({
            patient: record.patient, // Ensure patient is linked
            baseService: s,
            status: "Pending",
            payment_status: "Pending",
            paid_balance: 0,
            due_balance: Math.max(Number(s.price) - serviceDiscount, 0),
            discount: serviceDiscount
          });
        });
        await requestedServiceRepo.save(requestedServices);
        record.services = requestedServices;
      }

      const updatedRecord = await medicalRepo.save(record);

      if (serviceIds) {
        const parsedServiceIds = typeof serviceIds === 'string' ? JSON.parse(serviceIds) : serviceIds;
        // Create lab requests for the newly added services, excluding admin ones
        const labRequests = updatedRecord.services?.filter(s =>
          s.status === "Pending" &&
          parsedServiceIds.includes(s.baseService.id) &&
          !["Card Renewal", "Patient Card"].includes(s.baseService.name || "")
        ).map(rs =>
          labResultRepo.create({
            medicalRecord: updatedRecord,
            patient: record.patient,
            testName: rs.baseService.name,
            result: "Pending",
            laboratoryName: "Pending"
          })
        ) || [];

        if (labRequests.length > 0) {
          await labResultRepo.save(labRequests);
        }
      }

      return res.status(200).json({ message: "Record updated successfully", record: updatedRecord });
    } catch (error) {
      console.error("Error updating record:", error);
      return res.status(500).json({ message: "Failed to update record", error: (error as Error).message });
    }
  }

  // ✅ Delete a record
  static async deleteRecord(req: Request, res: Response) {
    const { recordId } = req.params;

    try {
      const record = await medicalRepo.findOne({ where: { id: recordId } });
      if (!record) return res.status(404).json({ message: "Medical record not found" });

      await medicalRepo.remove(record);
      return res.status(200).json({ message: "Medical record deleted successfully" });
    } catch (error) {
      console.error("Error deleting record:", error);
      return res.status(500).json({ message: "Failed to delete record", error: (error as Error).message });
    }
  }

  // ✅ Get all records for a patient
  static async getPatientRecords(req: Request, res: Response) {
    const { patientId } = req.params;

    // UUID validation
    const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
    if (!uuidRegex.test(patientId)) {
      return res.status(400).json({ message: "Invalid patient ID format. Must be a valid UUID." });
    }

    try {
      const records = await medicalRepo.find({
        where: { patient: { id: patientId } },
        relations: ["doctor", "services", "services.baseService"],
        order: { createdAt: "DESC" },
      });

      return res.status(200).json({ count: records.length, records });
    } catch (error) {
      console.error("Error fetching patient records:", error);
      return res.status(500).json({ message: "Failed to fetch patient records", error: (error as Error).message });
    }
  }
}
