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
      const { patientId, serviceId, appointmentDate, duration, operatoryId, doctorId, status, checkInStatus, notes } = req.body;

      const patient = await patientRepo.findOne({
        where: { id: patientId },
        relations: ["assignedDoctor"],
      });

      if (!patient) return res.status(400).json({ message: "Invalid patient ID." });

      let service: Service | null = null;
      if (serviceId) {
        service = await serviceRepo.findOneBy({ id: serviceId });
        if (!service) return res.status(400).json({ message: "Invalid service ID." });
      }

      const start = new Date(appointmentDate);
      const dur = Number(duration) || 30;
      const end = new Date(start.getTime() + dur * 60000);

      // Conflict Detection Logic (Chair and Doctor)
      if (operatoryId) {
        const conflict = await appointmentRepo.createQueryBuilder("app")
          .where("app.operatoryId = :opId", { opId: operatoryId })
          .andWhere("(:start < app.endTime AND :end > app.appointmentDate)", { start, end })
          .getOne();
        if (conflict) return res.status(409).json({ message: "Chair is already booked for this time slot." });
      }

      if (doctorId) {
        const conflict = await appointmentRepo.createQueryBuilder("app")
          .where("app.doctorUserId = :drId", { drId: doctorId })
          .andWhere("(:start < app.endTime AND :end > app.appointmentDate)", { start, end })
          .getOne();
        if (conflict) return res.status(409).json({ message: "Doctor is already booked for this time slot." });
      }

      const appointment = appointmentRepo.create({
        patient,
        service: service || undefined,
        appointmentDate: start,
        duration: dur,
        endTime: end,
        operatory: operatoryId ? { id: operatoryId } as any : undefined,
        doctorUser: doctorId ? { id: doctorId } as any : (patient.assignedDoctor || undefined),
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
          operatory: true,
          doctorUser: true,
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
          operatory: true,
          doctorUser: true,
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

      // Parse dates and adjust for local timezone
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      const appointments = await appointmentRepo.createQueryBuilder("appointment")
        .leftJoinAndSelect("appointment.patient", "patient")
        .leftJoinAndSelect("patient.assignedDoctor", "assignedDoctor")
        .leftJoinAndSelect("appointment.service", "service")
        .leftJoinAndSelect("appointment.operatory", "operatory")
        .leftJoinAndSelect("appointment.doctorUser", "doctorUser")
        .where("DATE(appointment.appointmentDate) BETWEEN DATE(:start) AND DATE(:end)", {
          start: startDate,
          end: endDate
        })
        .orderBy("appointment.appointmentDate", "DESC")
        .getMany();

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

      const existing = await appointmentRepo.findOne({
        where: { id: idToUpdate },
        relations: ["patient", "doctorUser", "operatory"],
      });

      if (!existing) {
        return res.status(404).json({ message: "Appointment not found." });
      }

      // Update patient
      if (updateData.patientId) {
        const patient = await patientRepo.findOne({
          where: { id: updateData.patientId },
          relations: ["assignedDoctor"],
        });

        if (!patient) return res.status(400).json({ message: "Invalid patient ID." });

        existing.patient = patient;
      }

      // Update service
      if (updateData.serviceId) {
        const service = await serviceRepo.findOneBy({ id: updateData.serviceId });
        if (!service) return res.status(400).json({ message: "Invalid service ID." });
        existing.service = service;
      }

      // Logic for date/duration/chair conflicts
      const start = updateData.appointmentDate ? new Date(updateData.appointmentDate) : existing.appointmentDate;
      const dur = updateData.duration ? Number(updateData.duration) : existing.duration;
      const end = new Date(start.getTime() + dur * 60000);

      const opId = updateData.operatoryId || existing.operatory?.id;
      const drId = updateData.doctorId || existing.doctorUser?.id;

      if (opId) {
        const conflict = await appointmentRepo.createQueryBuilder("app")
          .where("app.id != :id", { id: idToUpdate })
          .andWhere("app.operatoryId = :opId", { opId })
          .andWhere("(:start < app.endTime AND :end > app.appointmentDate)", { start, end })
          .getOne();
        if (conflict) return res.status(409).json({ message: "Chair is already booked for this time slot." });
      }

      if (drId) {
        const conflict = await appointmentRepo.createQueryBuilder("app")
          .where("app.id != :id", { id: idToUpdate })
          .andWhere("app.doctorUserId = :drId", { drId })
          .andWhere("(:start < app.endTime AND :end > app.appointmentDate)", { start, end })
          .getOne();
        if (conflict) return res.status(409).json({ message: "Doctor is already booked for this time slot." });
      }

      // Apply updates
      if (updateData.appointmentDate) existing.appointmentDate = start;
      if (updateData.duration) existing.duration = dur;
      existing.endTime = end;
      if (updateData.operatoryId) existing.operatory = { id: updateData.operatoryId } as any;
      if (updateData.doctorId) existing.doctorUser = { id: updateData.doctorId } as any;
      if (updateData.status) existing.status = updateData.status;
      if (updateData.checkInStatus) existing.checkInStatus = updateData.checkInStatus;
      if (updateData.notes !== undefined) existing.notes = updateData.notes;

      const updated = await appointmentRepo.save(existing);
      
      // Update patient status if appointment is completed
      if ((updateData.status === "Completed" || updateData.checkInStatus === "Seen") && existing.patient) {
        const patientToUpdate = await patientRepo.findOneBy({ id: existing.patient.id });
        if (patientToUpdate) {
          patientToUpdate.status = "Completed";
          await patientRepo.save(patientToUpdate);
        }
      }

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
    } catch (error: any) {
      console.error("Error deleting appointment:", error);
      
      let errorMessage = "Failed to delete appointment";
      
      if (error.code === '23503') {
        errorMessage = "Appointment cannot be deleted because it has associated records";
      } else if (error.message) {
        errorMessage = `Failed to delete appointment: ${error.message}`;
      }
      
      return res.status(500).json({
        message: errorMessage,
        error: error.message || "Internal server error during deletion."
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
        relations: ["service", "assignedDoctor", "operatory", "doctorUser"],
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
          operatory: true,
          doctorUser: true,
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
      
      // Update patient status if checked in as Seen
      if (status === "Seen") {
        const apptWithPatient = await appointmentRepo.findOne({
          where: { id: Number(id) },
          relations: ["patient"]
        });
        if (apptWithPatient?.patient) {
          const patientToUpdate = await patientRepo.findOneBy({ id: apptWithPatient.patient.id });
          if (patientToUpdate) {
            patientToUpdate.status = "Completed";
            await patientRepo.save(patientToUpdate);
          }
        }
      }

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
