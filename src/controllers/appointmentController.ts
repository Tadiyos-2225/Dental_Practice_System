import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Appointment } from "../models/Appointment";
import { Patient } from "../models/Patient";
import { Service } from "../models/Service";
import { ILike, In, Between } from "typeorm";

const appointmentRepo = AppDataSource.getRepository(Appointment);
const patientRepo = AppDataSource.getRepository(Patient);
const serviceRepo = AppDataSource.getRepository(Service);

export class AppointmentController {
  // ----------------------------------------------------------------------------------------
  // 1. CREATE APPOINTMENT
  // ----------------------------------------------------------------------------------------
  static async create(req: Request, res: Response) {
    try {
      const { patientId, serviceId, appointmentDate, status, checkInStatus, notes } = req.body;

      const patient = await patientRepo.findOne({
        where: { id: patientId },
        relations: ["assignedDoctor"],
      });

      let service: Service | null = null;
      if (serviceId) {
        service = await serviceRepo.findOneBy({ id: serviceId });
        if (!service) {
          return res.status(400).json({ message: "Invalid service ID provided." });
        }
      }
      if (!patient) {
        return res.status(400).json({ message: "Invalid patient ID provided." });
      }

      const appointment = appointmentRepo.create({
        patient,
        service: service || undefined,
        appointmentDate: new Date(appointmentDate),
        status: status || "Pending",
        checkInStatus: checkInStatus || "Scheduled",
        checkInTime: checkInStatus === "Waiting" ? new Date() : undefined,
        notes: notes || undefined,
      });

      const saved = await appointmentRepo.save(appointment);

      return res.status(201).json({
        message: "Appointment created successfully.",
        appointment: saved,
      });
    } catch (error) {
      console.error("Error creating appointment:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 2. GET ALL APPOINTMENTS
  // ----------------------------------------------------------------------------------------
  static async getAll(req: Request, res: Response) {
    try {
      const appointments = await appointmentRepo.find({
        relations: {
          patient: {
            assignedDoctor: true,
          },
          service: true,
        },
        order: { appointmentDate: "DESC" },
      });

      return res.json(appointments);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      return res.status(500).json({ message: "Failed to fetch appointments." });
    }
  }


  // ----------------------------------------------------------------------------------------
  // 3. GET APPOINTMENTS BY PATIENT ATTRIBUTES
  // ----------------------------------------------------------------------------------------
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
          { cardNumber: ILike(`%${search}%`) },
          { email: ILike(`%${search}%`) },
        ],
        relations: ["assignedDoctor"],
      });

      if (patients.length === 0) {
        return res.status(404).json({ message: "No matching patients found." });
      }

      const patientIds = patients.map((p) => p.id);

      const appointments = await appointmentRepo.find({
        where: { patient: { id: In(patientIds) } },
        relations: {
          patient: {
            assignedDoctor: true,
          },
          service: true,
        },
        order: { appointmentDate: "DESC" },
      });

      return res.json(appointments);
    } catch (error) {
      console.error("Error searching appointments:", error);
      return res.status(500).json({ message: "Error searching appointments." });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 4. FILTER APPOINTMENTS BY DATE RANGE
  // ----------------------------------------------------------------------------------------
  static async filterByDate(req: Request, res: Response) {
    try {
      const { startDate, endDate } = req.query;

      if (!startDate || !endDate) {
        return res.status(400).json({
          message: "Both startDate and endDate are required.",
        });
      }

      const appointments = await appointmentRepo.find({
        where: {
          appointmentDate: Between(
            new Date(startDate as string),
            new Date(endDate as string)
          ),
        },
        relations: {
          patient: {
            assignedDoctor: true,
          },
          service: true,
        },
        order: { appointmentDate: "DESC" },
      });

      return res.json(appointments);
    } catch (error) {
      console.error("Error filtering appointments by date:", error);
      return res.status(500).json({ message: "Error filtering appointments." });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 5. GET APPOINTMENT COUNT
  // ----------------------------------------------------------------------------------------
  static async getCount(req: Request, res: Response) {
    try {
      const count = await appointmentRepo.count();
      return res.json({ total: count });
    } catch (error) {
      console.error("Error counting appointments:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 6. UPDATE APPOINTMENT
  // ----------------------------------------------------------------------------------------
  static async update(req: Request, res: Response) {
    try {
      const idToUpdate = Number(req.params.id);
      if (isNaN(idToUpdate)) {
        return res
          .status(400)
          .json({ message: "Invalid Appointment ID format." });
      }

      const updateData = req.body;

      // Update patient
      if (updateData.patientId) {
        const patient = await patientRepo.findOne({
          where: { id: updateData.patientId },
          relations: ["assignedDoctor"],
        });

        if (!patient) {
          return res.status(400).json({ message: "Invalid patient ID." });
        }

        updateData.patient = patient;
        delete updateData.patientId;
      }

      // Update service
      if (updateData.serviceId) {
        const service = await serviceRepo.findOneBy({
          id: updateData.serviceId,
        });

        if (!service) {
          return res.status(400).json({ message: "Invalid service ID." });
        }

        updateData.service = service;
        delete updateData.serviceId;
      }

      const result = await appointmentRepo.update(idToUpdate, updateData);

      if (result.affected === 0) {
        return res.status(404).json({ message: "Appointment not found." });
      }

      const updated = await appointmentRepo.findOne({
        where: { id: idToUpdate },
        relations: {
          patient: {
            assignedDoctor: true,
          },
          service: true,
        },
      });

      return res.json({
        message: "Appointment updated successfully.",
        appointment: updated,
      });
    } catch (error) {
      console.error("Error updating appointment:", error);
      return res.status(500).json({
        message: "Internal server error during update.",
      });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 7. DELETE APPOINTMENT
  // ----------------------------------------------------------------------------------------
  static async delete(req: Request, res: Response) {
    try {
      const idToDelete = Number(req.params.id);
      if (isNaN(idToDelete)) {
        return res
          .status(400)
          .json({ message: "Invalid Appointment ID format." });
      }

      const result = await appointmentRepo.delete(idToDelete);

      if (result.affected === 0) {
        return res.status(404).json({ message: "Appointment not found." });
      }

      return res.json({
        message: "Appointment deleted successfully.",
      });
    } catch (error) {
      console.error("Error deleting appointment:", error);
      return res.status(500).json({
        message: "Internal server error during deletion.",
      });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 8. GET TODAY'S APPOINTMENTS COUNT
  // ----------------------------------------------------------------------------------------
  static async getToday(req: Request, res: Response) {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const count = await appointmentRepo.count({
        where: { appointmentDate: Between(today, tomorrow) },
      });

      return res.json({ total: count });
    } catch (error) {
      console.error(error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 9. GET APPOINTMENTS BY PATIENT
  // ----------------------------------------------------------------------------------------
  static async getAppointmentsByPatient(req: Request, res: Response) {
    try {
      const { patientId } = req.params;
      const { doctorId } = req.query;

      const patient = await patientRepo.findOne({
        where: { id: patientId },
        relations: ["assignedDoctor"],
      });

      if (!patient) {
        return res.status(404).json({ message: "Patient not found" });
      }

      // Optional security filter:
      if (doctorId && patient.assignedDoctor?.id !== doctorId) {
        return res.status(403).json({ message: "Access denied" });
      }

      const appointments = await appointmentRepo.find({
        where: { patient: { id: patientId } },
        relations: ["service", "assignedDoctor"],
        order: { appointmentDate: "DESC" },
      });

      return res.json(appointments);
    } catch (error) {
      console.error("Error fetching patient appointments:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 10. GET DOCTOR'S APPOINTMENTS (FOR DASHBOARD)
  // ----------------------------------------------------------------------------------------
  static async getMyAppointments(req: Request, res: Response) {
    try {
      const { doctorId } = req.params;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today);
      tomorrow.setDate(today.getDate() + 1);

      const appointments = await appointmentRepo.find({
        where: {
          patient: {
            assignedDoctor: { id: doctorId }
          },
          appointmentDate: Between(today, tomorrow)
        },
        relations: {
          patient: true,
          service: true,
        },
        order: { appointmentDate: "ASC" },
      });

      return res.json(appointments);
    } catch (error) {
      console.error("Error fetching doctor appointments:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ----------------------------------------------------------------------------------------
  // 11. CHECK-IN PATIENT
  // ----------------------------------------------------------------------------------------
  static async checkIn(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { status } = req.body; // Waiting | In-Progress | Seen

      const validStatuses = ["Scheduled", "Waiting", "In-Progress", "Seen"];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid check-in status" });
      }

      const appointment = await appointmentRepo.findOne({
        where: { id: Number(id) },
      });

      if (!appointment) {
        return res.status(404).json({ message: "Appointment not found" });
      }

      appointment.checkInStatus = status;

      // Update main status for synchronization
      if (status === "In-Progress") {
        appointment.status = "InProgress";
      } else if (status === "Seen") {
        appointment.status = "Completed";
      }

      if (status === "Waiting" && !appointment.checkInTime) {
        appointment.checkInTime = new Date();
      }

      await appointmentRepo.save(appointment);

      return res.json({
        message: `Patient checked in as ${status}`,
        appointment,
      });
    } catch (error) {
      console.error("Error during check-in:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }
}
