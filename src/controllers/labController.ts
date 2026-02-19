import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { LabResult } from "../models/Labresult";
import { MedicalRecord } from "../models/MedicalRecord";
import { User } from "../models/User";
import { RequestedService } from "../models/RequestedService ";

const labResultRepo = AppDataSource.getRepository(LabResult);
const recordRepo = AppDataSource.getRepository(MedicalRecord);
const userRepo = AppDataSource.getRepository(User);
const requestedServiceRepo = AppDataSource.getRepository(RequestedService);

export class LabController {
  // ✅ Create lab result
  static async createLabResult(req: Request, res: Response) {
    try {
      const { recordId, testName, result, laboratoryName, serviceId, serviceDescription } = req.body;

      if (!recordId || !testName || !result || !laboratoryName) {
        return res.status(400).json({
          message: "recordId, testName, result, and laboratoryName are required",
        });
      }

      const user = (req as any).user;

      const record = await recordRepo.findOne({
        where: { id: recordId },
        relations: ["patient", "services", "services.baseService"],
      });

      if (!record) return res.status(404).json({ message: "Medical record not found" });

      let updatedService: RequestedService | undefined;

      if (serviceId) {
        updatedService = record.services?.find((s) => s.id === Number(serviceId));

        if (!updatedService) return res.status(404).json({ message: "Requested service not found in this record" });

        updatedService.status = "Completed";

        if (serviceDescription) updatedService.baseService.description = serviceDescription;

        await requestedServiceRepo.save(updatedService);
      }

      const labResult = labResultRepo.create({
        medicalRecord: record,
        patient: record.patient,
        testName,
        result,
        laboratoryName,
        labUser: user,
      });

      await labResultRepo.save(labResult);

      return res.status(201).json({
        message: "Lab result created successfully and requested service updated",
        labResult,
        serviceStatus: updatedService?.status,
        serviceDescription: updatedService?.baseService.description,
      });
    } catch (error) {
      console.error("Error creating lab result:", error);
      return res.status(500).json({
        message: "Failed to create lab result",
        error: (error as Error).message,
      });
    }
  }

  // ✅ Get lab results by patient
  static async getLabResultsByPatient(req: Request, res: Response) {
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
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch lab results" });
    }
  }

  // ✅ Get lab results by medical record
  static async getLabResultsByRecord(req: Request, res: Response) {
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
    } catch (error) {
      return res.status(500).json({ message: "Failed to fetch lab results" });
    }
  }

  // ✅ Update lab result
  static async updateLabResult(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { testName, result, laboratoryName } = req.body;

      const lab = await labResultRepo.findOne({
        where: { id: Number(id) },
        relations: ["medicalRecord", "patient", "labUser", "medicalRecord.services", "medicalRecord.services.baseService"],
      });

      if (!lab) return res.status(404).json({ message: "Lab result not found" });

      lab.testName = testName ?? lab.testName;
      lab.result = result ?? lab.result;
      lab.laboratoryName = laboratoryName ?? lab.laboratoryName;

      await labResultRepo.save(lab);

      return res.json(lab);
    } catch (error) {
      return res.status(500).json({ message: "Failed to update lab result" });
    }
  }

  // ✅ Delete lab result
  static async deleteLabResult(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const lab = await labResultRepo.findOne({
        where: { id: Number(id) },
        relations: ["medicalRecord", "patient", "labUser", "medicalRecord.services", "medicalRecord.services.baseService"],
      });

      if (!lab) return res.status(404).json({ message: "Lab result not found" });

      await labResultRepo.remove(lab);

      return res.json({ message: "Lab result deleted" });
    } catch (error) {
      return res.status(500).json({ message: "Failed to delete lab result" });
    }
  }
}
