import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { MedicalRecord } from "../models/MedicalRecord";
import { Patient } from "../models/Patient";
import { User } from "../models/User";
import { Service } from "../models/Service";
import { RequestedService } from "../models/RequestedService ";
import { In } from "typeorm";

const medicalRepo = AppDataSource.getRepository(MedicalRecord);
const patientRepo = AppDataSource.getRepository(Patient);
const userRepo = AppDataSource.getRepository(User);
const serviceRepo = AppDataSource.getRepository(Service);
const requestedServiceRepo = AppDataSource.getRepository(RequestedService);

export class MedicalController {
  // ✅ Create a new medical record
  static async createRecord(req: Request, res: Response) {
    const { patientId, doctorId, description, prescribedMedicine, dosage, serviceIds, documents, files } = req.body;

    try {
      const patient = await patientRepo.findOneBy({ id: patientId });
      const doctor = await userRepo.findOneBy({ id: doctorId });

      if (!patient) return res.status(404).json({ success: false, message: "Patient not found" });
      if (!doctor) return res.status(404).json({ success: false, message: "Doctor not found" });

      let requestedServices: RequestedService[] = [];
      if (Array.isArray(serviceIds) && serviceIds.length > 0) {
        const originalServices = await serviceRepo.findBy({ id: In(serviceIds) });

        requestedServices = originalServices.map(s =>
          requestedServiceRepo.create({
            baseService: s,
            status: "Pending",
            payment_status: "Pending",
            paid_balance: 0,
            due_balance: s.price,
            discount: 0,
          })
        );

        await requestedServiceRepo.save(requestedServices);
      }

      const record = medicalRepo.create({
        patient,
        doctor,
        services: requestedServices,
        description,
        prescribedMedicine,
        dosage,
        documents: documents || null,
        files: files || null
        
      });

      const savedRecord = await medicalRepo.save(record);

      return res.status(201).json({
        success: true,
        message: "Record created successfully with requested services",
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

  // ✅ Get a record by ID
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
    const { description, prescribedMedicine, dosage, serviceIds } = req.body;

    try {
      const record = await medicalRepo.findOne({
        where: { id: recordId },
        relations: ["services", "patient"],
      });

      if (!record) return res.status(404).json({ message: "Record not found" });

      if (description !== undefined) record.description = description;
      if (prescribedMedicine !== undefined) record.prescribedMedicine = prescribedMedicine;
      if (dosage !== undefined) record.dosage = dosage;

      if (Array.isArray(serviceIds)) {
        const originalServices = await serviceRepo.findBy({ id: In(serviceIds) });
        const requestedServices = originalServices.map(s =>
          requestedServiceRepo.create({
            baseService: s,
            status: "Pending",
            payment_status: "Pending",
            paid_balance: 0,
            due_balance: s.price,
            discount: 0
          })
        );
        await requestedServiceRepo.save(requestedServices);
        record.services = requestedServices;
      }

      const updatedRecord = await medicalRepo.save(record);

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

    try {
      const records = await medicalRepo.find({
        where: { patient: { id: patientId } },
        relations: ["doctor", "services", "services.baseService"],
        order: { createdAt: "DESC" },
      });

      if (!records.length) return res.status(404).json({ message: "No records found for this patient" });

      return res.status(200).json({ count: records.length, records });
    } catch (error) {
      console.error("Error fetching patient records:", error);
      return res.status(500).json({ message: "Failed to fetch patient records", error: (error as Error).message });
    }
  }
}
