"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.quickRegisterPatient = exports.searchPatients = exports.getAvailability = void 0;
const typeorm_1 = require("typeorm");
const Appointment_1 = require("../models/Appointment");
const Patient_1 = require("../models/Patient");
// GET /appointments/availability?date=YYYY-MM-DD
const getAvailability = async (req, res) => {
    try {
        const { date } = req.query;
        if (!date)
            return res.status(400).json({ error: "Missing date parameter" });
        // Assume slots every 30 min from 9:00 to 17:00
        const slots = [];
        for (let hour = 9; hour < 17; hour++) {
            for (let min = 0; min < 60; min += 30) {
                const time = `${hour.toString().padStart(2, "0")}:${min.toString().padStart(2, "0")}`;
                slots.push({ time, available: true });
            }
        }
        // Find booked slots for the given date
        const dayStart = new Date(`${date}T00:00:00`);
        const dayEnd = new Date(`${date}T23:59:59`);
        const appointments = await (0, typeorm_1.getRepository)(Appointment_1.Appointment).find({
            where: { appointmentDate: (0, typeorm_1.Between)(dayStart, dayEnd) }
        });
        const bookedTimes = appointments.map(a => {
            const d = new Date(a.appointmentDate);
            return `${d.getHours().toString().padStart(2, "0")}:${d.getMinutes().toString().padStart(2, "0")}`;
        });
        const slotList = slots.map(slot => ({ ...slot, available: !bookedTimes.includes(slot.time) }));
        res.json({ slots: slotList });
    }
    catch (err) {
        res.status(500).json({ error: "Failed to fetch availability", details: err.message });
    }
};
exports.getAvailability = getAvailability;
// GET /patients/search?q=John
const searchPatients = async (req, res) => {
    try {
        const { q } = req.query;
        if (!q)
            return res.json([]);
        const searchTerm = String(q);
        const patients = await (0, typeorm_1.getRepository)(Patient_1.Patient).find({
            where: [
                { firstName: (0, typeorm_1.Like)(`%${searchTerm}%`) },
                { lastName: (0, typeorm_1.Like)(`%${searchTerm}%`) },
                { phoneNumber: (0, typeorm_1.Like)(`%${searchTerm}%`) },
            ],
            take: 10
        });
        res.json(patients.map(p => ({
            id: p.id,
            firstName: p.firstName,
            lastName: p.lastName,
            phoneNumber: p.phoneNumber,
        })));
    }
    catch (err) {
        res.status(500).json({ error: "Failed to search patients", details: err.message });
    }
};
exports.searchPatients = searchPatients;
// POST /patients (quick registration)
const quickRegisterPatient = async (req, res) => {
    try {
        const { firstName, lastName, phoneNumber } = req.body;
        if (!firstName || !lastName)
            return res.status(400).json({ error: "First name and last name are required" });
        const patientRepo = (0, typeorm_1.getRepository)(Patient_1.Patient);
        const newPatient = patientRepo.create({ firstName, lastName, phoneNumber });
        await patientRepo.save(newPatient);
        res.status(201).json(newPatient);
    }
    catch (err) {
        res.status(500).json({ error: "Failed to register patient", details: err.message });
    }
};
exports.quickRegisterPatient = quickRegisterPatient;
//# sourceMappingURL=appointmentUtilsController.js.map