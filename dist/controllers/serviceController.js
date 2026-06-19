"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ServiceController = void 0;
const data_source_1 = require("../config/data_source");
const Service_1 = require("../models/Service");
const User_1 = require("../models/User");
const Patient_1 = require("../models/Patient");
const serviceRepo_1 = require("../Repositories/serviceRepo");
const serviceRepo = data_source_1.AppDataSource.getRepository(Service_1.Service);
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
class ServiceController {
    async create(req, res) {
        try {
            const service = serviceRepo.create(req.body);
            const saved = await serviceRepo.save(service);
            return res.status(201).json(saved);
        }
        catch (error) {
            console.error("Error creating service:", error);
            return res.status(500).json({ message: "Error creating service" });
        }
    }
    async getAll(req, res) {
        try {
            const { serviceType } = req.query;
            const where = {};
            if (serviceType)
                where.serviceType = serviceType;
            const services = await serviceRepo.find({ where });
            return res.json(services);
        }
        catch (error) {
            console.error("Error fetching services:", error);
            return res.status(500).json({ message: "Error fetching services" });
        }
    }
    async getById(req, res) {
        try {
            const service = await serviceRepo.findOneBy({ id: Number(req.params.id) });
            if (!service)
                return res.status(404).json({ message: "Service not found" });
            return res.json(service);
        }
        catch (error) {
            console.error("Error fetching service:", error);
            return res.status(500).json({ message: "Error fetching service" });
        }
    }
    async update(req, res) {
        try {
            const id = Number(req.params.id);
            await serviceRepo.update(id, req.body);
            const updated = await serviceRepo.findOneBy({ id });
            return res.json(updated);
        }
        catch (error) {
            console.error("Error updating service:", error);
            return res.status(500).json({ message: "Error updating service" });
        }
    }
    async delete(req, res) {
        try {
            const result = await serviceRepo.delete(Number(req.params.id));
            if (result.affected === 0) {
                return res.status(404).json({ message: "Service not found" });
            }
            return res.json({ message: "Service deleted successfully" });
        }
        catch (error) {
            console.error("Error deleting service:", error);
            let errorMessage = "Failed to delete service";
            if (error.code === '23503') {
                errorMessage = "Service cannot be deleted because it is being used by existing records (appointments, requested services, etc.)";
            }
            else if (error.message) {
                errorMessage = `Failed to delete service: ${error.message}`;
            }
            return res.status(500).json({
                message: errorMessage,
                error: error.message || "Error deleting service"
            });
        }
    }
    static async request(req, res) {
        try {
            const { serviceId, patientId, doctorId, description } = req.body;
            const doctor = await userRepo.findOne({ where: { id: doctorId } });
            if (!doctor)
                return res.status(404).json({ message: "Doctor not found" });
            const patient = await serviceRepo_1.patientRepo.findOne({ where: { id: patientId } });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
            const existingService = await serviceRepo.findOne({ where: { id: serviceId } });
            if (!existingService)
                return res.status(404).json({ message: "Selected service not found" });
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
            await serviceRepo_1.patientRepo.save(patient);
            return res.status(201).json({ message: "Service requested successfully", service: serviceRequest });
        }
        catch (err) {
            console.error(err);
            return res.status(500).json({ message: "Server error", error: err });
        }
    }
    static async getServicesByPatient(req, res) {
        try {
            const { patientId } = req.params;
            const { doctorId } = req.query;
            const patient = await data_source_1.AppDataSource.getRepository(Patient_1.Patient).findOne({
                where: { id: patientId },
                relations: ["assignedDoctor"],
            });
            if (!patient)
                return res.status(404).json({ message: "Patient not found" });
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
        }
        catch (error) {
            console.error("Error fetching services:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}
exports.ServiceController = ServiceController;
//# sourceMappingURL=serviceController.js.map