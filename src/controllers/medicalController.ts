import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { MedicalRecord } from "../models/MedicalRecord";
import { MedicalNote } from "../models/MedicalNote";
import { MedicalFile } from "../models/MedicalFile";
import { Patient } from "../models/Patient";
import { User } from "../models/User";
import { Service } from "../models/Service";

const medicalRepo = AppDataSource.getRepository(MedicalRecord);
const noteRepo = AppDataSource.getRepository(MedicalNote);
const fileRepo = AppDataSource.getRepository(MedicalFile);
const patientRepo = AppDataSource.getRepository(Patient);
const userRepo = AppDataSource.getRepository(User);
const serviceRepo = AppDataSource.getRepository(Service);



export class MedicalController {
  // Create new medical record
  static createRecord = async (req: Request, res: Response) => {
    const { patientId, doctorId, description, prescribedMedicine, dosage, serviceId } = req.body;

    try {
      const patient = await patientRepo.findOneBy({ id: patientId });
      const doctor = await userRepo.findOneBy({ id: doctorId });
      const service = serviceId ? await serviceRepo.findOneBy({ id: serviceId }) : null;

      if (!patient) return res.status(404).json({ message: "Patient not found" });
      if (!doctor) return res.status(404).json({ message: "Doctor not found" });

     const record = medicalRepo.create({
    patient,
    doctor,
    services: service ? [service] : [],
    description,
    prescribedMedicine,
    dosage,
});


      await medicalRepo.save(record);

      const savedRecord = await medicalRepo.findOne({
        where: { id: record.id },
        relations: ["doctor", "service", "notes", "files"],
      });

      return res.status(201).json(savedRecord);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Failed to create medical record" });
    }
  };

  // Get all records for a patient
  static getPatientRecords = async (req: Request, res: Response) => {
    const { patientId } = req.params;

    try {
      const patient = await patientRepo.findOneBy({ id: patientId });
      if (!patient) return res.status(404).json({ message: "Patient not found" });

      const records = await medicalRepo.find({
        where: { patient: { id: patientId } },
        relations: ["doctor", "service", "notes", "files"],
        order: { createdAt: "DESC" },
      });

      return res.status(200).json(records);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Failed to fetch patient records" });
    }
  };

  // Add a note to a medical record
  static addNote = async (req: Request, res: Response) => {
    const { recordId } = req.params;
    const { authorId, content } = req.body;

    try {
      const record = await medicalRepo.findOne({ where: { id: recordId } });
      const author = await userRepo.findOneBy({ id: authorId });

      if (!record) return res.status(404).json({ message: "Medical record not found" });
      if (!author) return res.status(404).json({ message: "Author not found" });
      if (!content || !content.trim()) return res.status(400).json({ message: "Note content cannot be empty" });

      const note = noteRepo.create({
        content: content.trim(),
        medicalRecord: record,
        author,
      });

      await noteRepo.save(note);

      // Optionally return updated record with notes
      const updatedRecord = await medicalRepo.findOne({
        where: { id: recordId },
        relations: ["notes", "doctor", "service", "files"],
      });

      return res.status(201).json(updatedRecord);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Failed to add note" });
    }
  };

  // Upload a file to a medical record
  static uploadFile = async (req: Request, res: Response) => {
    const { recordId } = req.params;
    const file = req.file; // multer middleware

    if (!file) return res.status(400).json({ message: "No file uploaded" });

    try {
      const record = await medicalRepo.findOne({ where: { id: recordId } });
      if (!record) return res.status(404).json({ message: "Medical record not found" });

      const newFile = fileRepo.create({
        filename: file.originalname,
        url: `/uploads/${file.filename}`,
        medicalRecord: record,
      });

      await fileRepo.save(newFile);

      // Optionally return updated record with files
      const updatedRecord = await medicalRepo.findOne({
        where: { id: recordId },
        relations: ["notes", "doctor", "service", "files"],
      });

      return res.status(201).json(updatedRecord);
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "File upload failed" });
    }
  };

  // Optional: Delete a medical record
  static deleteRecord = async (req: Request, res: Response) => {
    const { recordId } = req.params;

    try {
      const record = await medicalRepo.findOne({ where: { id: recordId } });
      if (!record) return res.status(404).json({ message: "Medical record not found" });

      await medicalRepo.remove(record);
      return res.status(200).json({ message: "Medical record deleted successfully" });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Failed to delete medical record" });
    }
  };
}
