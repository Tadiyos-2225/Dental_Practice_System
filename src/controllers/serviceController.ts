import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Service } from "../models/Service";
import { User } from "../models/User";
import { Patient } from "../models/Patient";
import { patientRepo } from "../Repositories/serviceRepo";

const serviceRepo = AppDataSource.getRepository(Service);
const userRepo=AppDataSource.getRepository(User);

export class ServiceController {
  async create(req: Request, res: Response) {
    try {
      const service = serviceRepo.create(req.body);
      const saved = await serviceRepo.save(service);
      return res.status(201).json(saved);
    } catch (error) {
      console.error("Error creating service:", error);
      return res.status(500).json({ message: "Error creating service" });
    }
  }

  async getAll(req: Request, res: Response) {
    try {
      const { serviceType } = req.query;
      const where: any = {};
      if (serviceType) where.serviceType = serviceType;
      const services = await serviceRepo.find({ where });
      return res.json(services);
    } catch (error) {
      console.error("Error fetching services:", error);
      return res.status(500).json({ message: "Error fetching services" });
    }
  }

  async getById(req: Request, res: Response) {
    try {
      const service = await serviceRepo.findOneBy({ id: Number(req.params.id) });
      if (!service) return res.status(404).json({ message: "Service not found" });
      return res.json(service);
    } catch (error) {
      console.error("Error fetching service:", error);
      return res.status(500).json({ message: "Error fetching service" });
    }
  }

  async update(req: Request, res: Response) {
    try {
      const id = Number(req.params.id);
      await serviceRepo.update(id, req.body);
      const updated = await serviceRepo.findOneBy({ id });
      return res.json(updated);
    } catch (error) {
      console.error("Error updating service:", error);
      return res.status(500).json({ message: "Error updating service" });
    }
  }

  async delete(req: Request, res: Response) {
    try {
      const result = await serviceRepo.delete(Number(req.params.id));
      if (result.affected === 0) {
        return res.status(404).json({ message: "Service not found" });
      }
      return res.json({ message: "Service deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting service:", error);
      
      let errorMessage = "Failed to delete service";
      
      if (error.code === '23503') {
        errorMessage = "Service cannot be deleted because it is being used by existing records (appointments, requested services, etc.)";
      } else if (error.message) {
        errorMessage = `Failed to delete service: ${error.message}`;
      }
      
      return res.status(500).json({ 
        message: errorMessage,
        error: error.message || "Error deleting service"
      });
    }
  }
  static async request(req: Request, res: Response) {
    try {
      const { serviceId, patientId, doctorId, description } = req.body;

      
      const doctor = await userRepo.findOne({ where: { id: doctorId } });
      if (!doctor ) return res.status(404).json({ message: "Doctor not found" });

      
      const patient = await patientRepo.findOne({ where: { id: patientId } });
      if (!patient) return res.status(404).json({ message: "Patient not found" });

      
      const existingService = await serviceRepo.findOne({ where: { id: serviceId } });
      if (!existingService) return res.status(404).json({ message: "Selected service not found" });

      const serviceRequest = serviceRepo.create({
        name: existingService.name,
        price: existingService.price,
        doctor,
        description: description || existingService.description,
        appointments: [], // optional if using appointment later
      });

      // Save the service request
      await serviceRepo.save(serviceRequest);

      // Optional: attach to patient (if you have a relation)
      patient.medicalHistory = patient.medicalHistory
        ? patient.medicalHistory + `\nRequested service: ${existingService.name}`
        : `Requested service: ${existingService.name}`;
      await patientRepo.save(patient);

      return res.status(201).json({ message: "Service requested successfully", service: serviceRequest });
    } catch (err) {
      console.error(err);
      return res.status(500).json({ message: "Server error", error: err });
    }
  }
 static async getServicesByPatient(req: Request, res: Response) {
  try {
    const { patientId } = req.params;
    const { doctorId } = req.query;

    const patient = await AppDataSource.getRepository(Patient).findOne({
      where: { id: patientId },
      relations: ["assignedDoctor"],
    });

    if (!patient) return res.status(404).json({ message: "Patient not found" });

    if (doctorId && patient.assignedDoctor?.id.toString() !== doctorId.toString()) {
      return res.status(403).json({ message: "Access denied" });
    }

    const services = await serviceRepo
      .createQueryBuilder("service")
      .leftJoinAndSelect("service.appointments", "appointment")
      .leftJoinAndSelect("appointment.patient", "appointmentPatient")
      .leftJoinAndSelect("service.doctor", "doctor")
      .where("appointmentPatient.id = :patientId", { patientId })
      .andWhere("doctor.id = :doctorId", { doctorId: patient.assignedDoctor?.id })
      .orderBy("service.id", "DESC")
      .getMany();

    return res.status(200).json(services);
  } catch (error) {
    console.error("Error fetching services:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
}

}
