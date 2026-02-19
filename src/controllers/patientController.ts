import { Request, Response, Router } from "express";
import { AppDataSource } from "../config/data_source";
import { Patient } from "../models/Patient";
import { User } from "../models/User";
import { Appointment } from "../models/Appointment";
import { Payment } from "../models/Payment";
import { MedicalRecord } from "../models/MedicalRecord";
import { Service } from "../models/Service";
import { ILike, Between, In, Repository } from "typeorm";
import multer from "multer";
 
const patientRepo = AppDataSource.getRepository(Patient);
const userRepo = AppDataSource.getRepository(User);
const appointmentRepo = AppDataSource.getRepository(Appointment);
const paymentRepo = AppDataSource.getRepository(Payment);
const medicalRepo = AppDataSource.getRepository(MedicalRecord);
const serviceRepo = AppDataSource.getRepository(Service);

const getDateRange = (
  filter: "today" | "weekly" | "monthly" | "custom",
  startDate?: string,
  endDate?: string
) => {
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

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, "uploads/medical_records"),
  filename: (req, file, cb) => cb(null, Date.now() + "-" + file.originalname),
});

const fileFilter = (req: Request, file: Express.Multer.File, cb: any) => {
  const allowedTypes = ["image/jpeg", "image/png", "application/pdf"];
  if (allowedTypes.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Only JPG, PNG, and PDF files are allowed"), false);
};

export const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
}).array("files");

export class PatientController {
static filterPatientsByPaymentStatus(arg0: string, filterPatientsByPaymentStatus: any) {
      throw new Error("Method not implemented.");
  }
static async activatePatient(patient: Patient, repo: Repository<Patient>) {
    const fifteenDaysFromNow = new Date();
    fifteenDaysFromNow.setDate(fifteenDaysFromNow.getDate() + 15);
    patient.serviceEndDate = fifteenDaysFromNow;
    await repo.save(patient);
  }
static getPatientStatus(patient: Patient): "Active" | "Inactive" {
    if (!patient.serviceEndDate) return "Inactive";
    return new Date(patient.serviceEndDate) > new Date() ? "Active" : "Inactive";
  }
static async createPatient(req: Request, res: Response) {
    try {
      const {
        firstName,
        lastName,
        gender,
        dateOfBirth,
        phoneNumber,
        email,
        cardNumber,
        city,
        subcity,
        houseNumber,
        allergies,
        assignedDoctorId,
      } = req.body;

      if (!firstName || !lastName || !phoneNumber)
        return res.status(400).json({ message: "First name, last name, and phone number are required" });

      const existingPhone = await patientRepo.findOne({ where: { phoneNumber } });
      if (existingPhone) return res.status(400).json({ message: "Phone number already exists" });

      if (cardNumber) {
        const existingCard = await patientRepo.findOne({ where: { cardNumber } });
        if (existingCard) return res.status(400).json({ message: "Card number already exists" });
      }

      let assignedDoctor: User | undefined;
      if (assignedDoctorId) {
        const doctorUser = await userRepo.findOne({ where: { id: assignedDoctorId } });
        if (!doctorUser) return res.status(400).json({ message: "Assigned doctor not found" });
        assignedDoctor = doctorUser;
      }

      const patient = patientRepo.create({
        firstName,
        lastName,
        gender,
        dateOfBirth,
        phoneNumber,
        email,
        cardNumber,
        city,
        subcity,
        houseNumber,
        allergies: Array.isArray(allergies) ? allergies : allergies ? [allergies] : undefined,
        assignedDoctor,
      });

      const newPatient = await patientRepo.save(patient);
      await PatientController.activatePatient(newPatient, patientRepo);

      return res.status(201).json({
        message: "Patient created and activated for 15 days",
        patient: { ...newPatient, status: PatientController.getPatientStatus(newPatient) },
      });
    } catch (error) {
      console.error("Error creating patient:", error);
      return res.status(500).json({ message: "Internal server error", error: (error as any).message });
    }
  }
static async getAllPatients(req: Request, res: Response) {
    try {
      const patients = await patientRepo.find({ relations: ["assignedDoctor"], order: { createdAt: "DESC" } });
      const patientsWithStatus = patients.map((p) => ({ ...p, status: PatientController.getPatientStatus(p) }));
      return res.status(200).json(patientsWithStatus);
    } catch (error) {
      console.error("Error fetching patients:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
static async getPatientById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(id)) return res.status(400).json({ message: "Invalid patient ID" });

      const patient = await patientRepo.findOne({
        where: { id },
        relations: ["assignedDoctor", "appointments", "payments", "medicalRecords"],
      });

      if (!patient) return res.status(404).json({ message: "Patient not found" });
      return res.status(200).json({ ...patient, status: PatientController.getPatientStatus(patient) });
    } catch (error) {
      console.error("Error fetching patient by ID:", error);
      return res.status(500).json({ message: "Failed to fetch patient data", error: (error as any).message });
    }
  }
  static async updatePatient(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const {
        firstName,
        lastName,
        gender,
        dateOfBirth,
        phoneNumber,
        email,
        cardNumber,
        city,
        subcity,
        houseNumber,
        allergies,
        assignedDoctorId,
      } = req.body;

      const patient = await patientRepo.findOne({ where: { id }, relations: ["assignedDoctor"] });
      if (!patient) return res.status(404).json({ message: "Patient not found" });

      if (phoneNumber && phoneNumber !== patient.phoneNumber) {
        const existingPhone = await patientRepo.findOne({ where: { phoneNumber } });
        if (existingPhone) return res.status(400).json({ message: "Phone number already in use" });
      }

      if (cardNumber && cardNumber !== patient.cardNumber) {
        const existingCard = await patientRepo.findOne({ where: { cardNumber } });
        if (existingCard) return res.status(400).json({ message: "Card number already in use" });
      }

      let assignedDoctor = patient.assignedDoctor;
      if (assignedDoctorId) {
        const doctorUser = await userRepo.findOne({ where: { id: assignedDoctorId } });
        if (!doctorUser) return res.status(400).json({ message: "Assigned doctor not found" });
        assignedDoctor = doctorUser;
      }

      Object.assign(patient, {
        firstName,
        lastName,
        gender,
        dateOfBirth,
        phoneNumber,
        email,
        cardNumber,
        city,
        subcity,
        houseNumber,
        allergies: Array.isArray(allergies) ? allergies : patient.allergies,
        assignedDoctor,
      });

      const updated = await patientRepo.save(patient);
      return res.status(200).json({ message: "Patient updated successfully", patient: { ...updated, status: PatientController.getPatientStatus(updated) } });
    } catch (error) {
      console.error("Error updating patient:", error);
      return res.status(500).json({ message: "Internal server error", error: (error as any).message });
    }
  }
  static async deletePatient(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const patient = await patientRepo.findOne({ where: { id } });
      if (!patient) return res.status(404).json({ message: "Patient not found" });
      await patientRepo.remove(patient);
      return res.status(200).json({ message: "Patient deleted successfully" });
    } catch (error) {
      console.error("Error deleting patient:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  static async getCount(req: Request, res: Response) {
    try {
      const count = await patientRepo.count();
      return res.json({ total: count });
    } catch (error) {
      console.error("Error counting patients:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  static async renewPatientService(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const patient = await patientRepo.findOne({ where: { id } });
      if (!patient) return res.status(404).json({ message: "Patient not found" });
      await PatientController.activatePatient(patient, patientRepo);
      return res.status(200).json({ message: "Patient service renewed for 15 days", patient });
    } catch (error) {
      console.error("Error renewing patient service:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  static async getByPatientAttributes(req: Request, res: Response) {
    try {
      const { search } = req.query;

      if (!search || typeof search !== "string") {
        return res.status(400).json({ message: "Search term is required." });
      }

      const patients = await patientRepo.find({
        where: [
          { firstName: ILike(`%${search}%`) },
          { lastName: ILike(`%${search}%`) },
          { phoneNumber: ILike(`%${search}%`) },
          {cardNumber: ILike(`%${search}%`)},
          { email: ILike(`%${search}%`) },
        ],
      });

      if (patients.length === 0) {
        return res
          .status(404)
          .json({ message: "No matching patients found." });
      }

      const patientIds = patients.map((p) => p.id);

      const appointments = await appointmentRepo.find({
        where: { patient: { id: In(patientIds) } },
        relations: ["patient", "service"],
        order: { appointmentDate: "DESC" },
      });

      return res.json(appointments);
    } catch (error) {
      console.error("Error searching appointments:", error);
      return res.status(500).json({ message: "Error searching appointments." });
    }
  }
  static async searchPatients(req: Request, res: Response) {
  try {
    const { query } = req.query;
    if (!query || typeof query !== "string") {
      return res.status(400).json({ message: "Search query is required" });
    }

    const patients = await patientRepo.find({
      where: [
        { firstName: ILike(`%${query}%`) },
        { lastName: ILike(`%${query}%`) },
        { phoneNumber: ILike(`%${query}%`) },
        { cardNumber: ILike(`%${query}%`) },
      ],
      relations: ["assignedDoctor"], // include doctor info
      order: { createdAt: "DESC" },
    });

    return res.status(200).json(patients);
  } catch (error) {
    console.error("Error searching patients:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}
  static async filterPatientsByRegistrationDate(req: Request, res: Response) {
    try {
      const { filter, startDate, endDate } = req.query;
      const range = getDateRange(filter as any, startDate as string, endDate as string);
      if (!range) return res.status(400).json({ message: "Invalid filter or missing custom dates" });

      const patients = await patientRepo.find({
        where: { createdAt: Between(range.start, range.end) },
        relations: ["assignedDoctor"],
        order: { createdAt: "DESC" },
      });

      const patientsWithStatus = patients.map((p) => ({ ...p, status: PatientController.getPatientStatus(p) }));
      return res.status(200).json(patientsWithStatus);
    } catch (error) {
      console.error("Error filtering patients by registration date:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  static async filterPatientsByAppointmentDate(req: Request, res: Response) {
    try {
      const { filter, startDate, endDate } = req.query;
      const range = getDateRange(filter as any, startDate as string, endDate as string);
      if (!range) return res.status(400).json({ message: "Invalid filter or missing custom dates" });

      const appointments = await appointmentRepo.find({
        where: { appointmentDate: Between(range.start, range.end) },
        relations: ["patient"],
      });

      const patientIds = Array.from(new Set(appointments.map((a) => a.patient?.id).filter(Boolean)));
      if (!patientIds.length) return res.status(200).json([]);

      const patients = await patientRepo.find({
        where: { id: In(patientIds) },
        relations: ["assignedDoctor"],
      });

      const patientsWithStatus = patients.map((p) => ({ ...p, status: PatientController.getPatientStatus(p) }));
      return res.status(200).json(patientsWithStatus);
    } catch (error) {
      console.error("Error filtering patients by appointment date:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  static async addMedicalHistory(req: Request, res: Response) {
    try {
      const { id } = req.params; 

      const description = req.body.description?.trim() || null;
      const prescribedMedicine = req.body.prescribedMedicine?.trim() || null;
      const dosage = req.body.dosage?.trim() || null;
      const doctorId = req.body.doctorId;

      if (!doctorId) {
        return res.status(400).json({ message: "Doctor ID is required" });
      }

      let serviceIds: any[] = [];
      if (req.body.serviceIds) {
        try {

          const rawServices = req.body.serviceIds;
          serviceIds = Array.isArray(rawServices) 
            ? rawServices 
            : JSON.parse(rawServices);
        } catch (e) {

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

      if (!patient) return res.status(404).json({ message: "Patient not found" });
      if (!doctor) return res.status(404).json({ message: "Doctor not found" });

      let services: Service[] = [];
      if (serviceIds.length > 0) {
        services = await serviceRepo.findBy({ id: In(serviceIds) });
      }

      const files = req.files as Express.Multer.File[] || [];
      const singleFile = req.file as Express.Multer.File;
      
      const allFiles = [...files];
      if (singleFile) allFiles.push(singleFile);

      const documents = allFiles.map(file => ({
        filename: file.originalname,
        url: `/uploads/medical_records${file.filename}`,
      }));

      const recordData: any = {
        patient,
        doctor,
        services,
        description,
        prescribedMedicine,
        dosage,
      };

      if (documents.length > 0) {
        recordData.documents = documents;
      }

      const record = medicalRepo.create(recordData as MedicalRecord);
      const savedRecord = await medicalRepo.save(record);

      return res.status(201).json({
        message: "Medical history added successfully",
        record: savedRecord,
      });

    } catch (error) {
      console.error("Medical History Error:", error);
      return res.status(500).json({
        message: "Server error",
        error: (error as Error).message,
      });
    }
  }

  static async getMedicalHistories(req: Request, res: Response) {
    try {
      const { patientId } = req.params;

      if (!patientId) return res.status(400).json({ message: "Patient ID is required" });

      const histories = await medicalRepo.find({
        where: { patient: { id: patientId } },
        relations: ["doctor", "services", "notes", "files"],
        order: { createdAt: "DESC" },
      });

      if (!histories.length) return res.status(404).json({ message: "No medical histories found" });
      
      return res.status(200).json({ count: histories.length, histories });
    } catch (error) {
      console.error("Error fetching medical histories:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
  static async getMedicalHistoryByPatientId(req: Request, res: Response) {
    try {
      const { id } = req.params;

      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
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
    } catch (error) {
      console.error("Error fetching medical history:", error);
      return res.status(500).json({
        message: "Internal server error",
        error: (error as any).message,
      });
    }
  }
  static async getAssignedPatients(req: Request, res: Response) {
    try {
      const { doctorId } = req.params;

      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(doctorId)) {
        return res.status(400).json({ message: "Invalid doctor ID" });
      }

  
      const assignedPatients = await patientRepo.find({
        where: { assignedDoctor: { id: doctorId } },
        relations: ["assignedDoctor", "medicalRecords", "appointments", "payments"],
        order: { createdAt: "DESC" },
      });

      if (!assignedPatients || assignedPatients.length === 0) {
        return res.status(404).json({ message: "No patients found for this doctor" });
      }


      const patientsWithStatus = assignedPatients.map((patient) => ({
        ...patient,
        status: PatientController.getPatientStatus(patient),
      }));

      return res.status(200).json(patientsWithStatus);
    } catch (error) {
      console.error("Error fetching assigned patients:", error);
      return res.status(500).json({
        message: "Failed to fetch assigned patients",
        error: (error as any).message,
      });
    }
  }
  static async uploadMedicalRecordDocument(req: Request, res: Response) {
    try {
      const recordId = req.params.id;

      const record = await medicalRepo.findOne({ where: { id: recordId } });

      if (!record) return res.status(404).json({ message: "Medical record not found" });
      if (!req.file) return res.status(400).json({ message: "No file uploaded" });

      const newDocument = {
        filename: req.file.originalname,
        url: `/uploads/${req.file.filename}`,
      };

      // Initialize documents array if not exists
      if (!record.documents) record.documents = [];
      record.documents.push(newDocument);

      await medicalRepo.save(record);

      return res.status(201).json({
        message: "File uploaded successfully",
        file: newDocument,
      });
    } catch (err) {
      console.error("Upload document error:", err);
      return res.status(500).json({ message: "Server error", error: (err as Error).message });
    }
  }
static getRecord = async (req: Request, res: Response) => {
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
  } catch (error) {
    console.error("Error fetching record:", error);
    return res.status(500).json({ message: "Failed to fetch record", error: (error as Error).message });
  }
};


}

export const patientRoutes = Router();

