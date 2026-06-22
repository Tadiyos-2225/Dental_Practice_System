import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { LabResult } from "../models/Labresult";
import { MedicalRecord } from "../models/MedicalRecord";
import { User } from "../models/User";
import { emitToUser } from "../sockets/notificationHandler";
import { RequestedService } from "../models/RequestedService";
import { Appointment } from "../models/Appointment";
import { Patient } from "../models/Patient";
import { Between } from "typeorm";

const labResultRepo = AppDataSource.getRepository(LabResult);
const recordRepo = AppDataSource.getRepository(MedicalRecord);
const userRepo = AppDataSource.getRepository(User);
const requestedServiceRepo = AppDataSource.getRepository(RequestedService);
const patientRepo = AppDataSource.getRepository(Patient);

export class LabController {
  // ✅ Create lab result
  // ✅ Get all pending lab requests (only Lab-type services)
  static async getPendingLabRequests(req: Request, res: Response) {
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
    } catch (error) {
      console.error("Error fetching lab requests:", error);
      return res.status(500).json({
        message: "Failed to fetch lab requests",
        error: (error as Error).message
      });
    }
  }

  // ✅ Get all completed lab requests (only Lab-type services)
  static async getCompletedResults(req: Request, res: Response) {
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
    } catch (error) {
      console.error("Error fetching completed results:", error);
      return res.status(500).json({
        message: "Failed to fetch completed results",
        error: (error as Error).message
      });
    }
  }

  // ✅ Get ALL lab requests — only Lab-type services (no status filter)
  static async getAllLabResults(req: Request, res: Response) {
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
    } catch (error) {
      console.error("Error fetching all lab requests:", error);
      return res.status(500).json({
        message: "Failed to fetch all lab requests",
        error: (error as Error).message
      });
    }
  }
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
        relations: ["patient", "doctor", "services", "services.baseService"],
      });

      if (!record) return res.status(404).json({ message: "Medical record not found" });

      const files = (req.files as any)?.files as Express.Multer.File[] || [];
      const singleFile = (req.files as any)?.file?.[0] as Express.Multer.File || (req.file as Express.Multer.File);
      const allFiles: Express.Multer.File[] = [];
      if (Array.isArray(files)) allFiles.push(...files);
      if (singleFile) allFiles.push(singleFile);
      const documents = allFiles.map(f => ({
        filename: f.originalname,
        url: `/uploads/lab-results/${f.filename}`
      }));
      const fileUrl = documents[0]?.url;

      let updatedService: RequestedService | undefined;

      if (serviceId) {
        updatedService = record.services?.find((s) => s.id === Number(serviceId));

        if (!updatedService) return res.status(404).json({ message: "Requested service not found in this record" });

        updatedService.status = "Completed";
        if (fileUrl) updatedService.fileUrl = fileUrl;
        if (testName) updatedService.testName = testName;
        if (result) updatedService.result = result;
        if (laboratoryName) updatedService.laboratoryName = laboratoryName;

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
        fileUrl,
        documents,
        request: updatedService,
      });

      await labResultRepo.save(labResult);

      // Emit real-time notification to the Doctor who ordered it
      if (record.doctor?.id) {
        emitToUser(record.doctor.id, "lab_completed", {
          message: `Lab results ready for ${record.patient?.firstName} ${record.patient?.lastName}`,
          labResultId: labResult.id,
        });
      }

      // ✅ Check if ALL lab services for this record are now completed
      try {
        const appointmentRepo = AppDataSource.getRepository(Appointment);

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
                appointmentDate: Between(todayStart, todayEnd)
              }
            });

            if (appointment) {
              appointment.status = "Completed";
              appointment.checkInStatus = "Seen";
              await appointmentRepo.save(appointment);
            }
          }
        }
      } catch (checkErr) {
        console.error("Failed to auto-complete appointment via lab:", checkErr);
      }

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

      const files = (req.files as any)?.files as Express.Multer.File[] || [];
      const singleFile = (req.files as any)?.file?.[0] as Express.Multer.File || (req.file as Express.Multer.File);
      const allFiles: Express.Multer.File[] = [];
      if (Array.isArray(files)) allFiles.push(...files);
      if (singleFile) allFiles.push(singleFile);
      const newDocs = allFiles.map(f => ({
        filename: f.originalname,
        url: `/uploads/lab-results/${f.filename}`
      }));
      const fileUrl = newDocs[0]?.url;

      lab.testName = testName ?? lab.testName;
      lab.result = result ?? lab.result;
      lab.laboratoryName = laboratoryName ?? lab.laboratoryName;
      if (fileUrl) lab.fileUrl = fileUrl;
      if (newDocs.length > 0) {
        lab.documents = [...(lab.documents || []), ...newDocs];
      }

      await labResultRepo.save(lab);

      // Also update the associated requested service if possible
      // (This assumes a 1:1 or logic that links them, though the relationship might be loose in current code)
      // For now, focusing on the lab result entity which the frontend fetches.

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
    } catch (error: any) {
      console.error("Error deleting lab result:", error);
      
      let errorMessage = "Failed to delete lab result";
      
      if (error.code === '23503') {
        errorMessage = "Lab result cannot be deleted because it has associated records";
      } else if (error.message) {
        errorMessage = `Failed to delete lab result: ${error.message}`;
      }
      
      return res.status(500).json({ 
        message: errorMessage,
        error: error.message || "Failed to delete lab result"
      });
    }
  }

  static async getUnviewedCount(req: Request, res: Response) {
    try {
      const { doctorId } = req.params;
      const count = await labResultRepo.count({
        where: {
          patient: { assignedDoctor: { id: doctorId } },
          isViewedByDoctor: false,
        },
      });
      return res.json({ count });
    } catch (error) {
      console.error("Error fetching unviewed lab count:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  static async markAsViewed(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const labResult = await labResultRepo.findOne({ 
        where: { id: Number(id) },
        relations: ["patient"]
      });
      if (!labResult) return res.status(404).json({ message: "Lab result not found" });

      labResult.isViewedByDoctor = true;
      await labResultRepo.save(labResult);
      
      // If lab result is seen by doctor, set patient status to "Completed"
      if (labResult.patient) {
        labResult.patient.status = "Completed";
        await patientRepo.save(labResult.patient);
      }

      return res.json({ message: "Acknowledged" });
    } catch (error) {
      console.error("Error marking lab as viewed:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
