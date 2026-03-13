"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getIntakeByPatient = exports.createOrUpdateIntake = void 0;
const data_source_1 = require("../config/data_source");
const PatientIntake_1 = require("../models/PatientIntake");
const Patient_1 = require("../models/Patient");
const normalizeContact = (c) => {
    if (!c)
        return undefined;
    const v = String(c).toLowerCase();
    if (v === "text")
        return "Text";
    if (v === "call")
        return "Call";
    if (v === "email")
        return "Email";
    return undefined;
};
const normalizeReason = (r) => {
    if (!r)
        return undefined;
    const v = String(r).toLowerCase();
    if (v === "check-up")
        return "Check-up";
    if (v === "cleaning")
        return "Cleaning";
    if (v === "toothache")
        return "Toothache";
    if (v === "other")
        return "Other";
    return undefined;
};
const createOrUpdateIntake = async (req, res) => {
    try {
        const { patientId, ...intakeData } = req.body;
        const intakeRepo = data_source_1.AppDataSource.getRepository(PatientIntake_1.PatientIntake);
        const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
        const patient = await patientRepo.findOne({ where: { id: patientId } });
        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }
        if (intakeData.lastDentalVisit === "")
            intakeData.lastDentalVisit = null;
        if (intakeData.hospitalizationYear === "")
            intakeData.hospitalizationYear = null;
        intakeData.preferredContact = normalizeContact(intakeData.preferredContact);
        intakeData.reasonForVisit = normalizeReason(intakeData.reasonForVisit);
        let intake = await intakeRepo.findOne({ where: { patient: { id: patientId } } });
        if (intake) {
            // Update existing
            intakeRepo.merge(intake, intakeData);
            await intakeRepo.save(intake);
        }
        else {
            // Create new
            const newIntake = intakeRepo.create({
                ...intakeData,
                patient: patient
            });
            intake = await intakeRepo.save(newIntake);
        }
        res.status(200).json(intake);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
exports.createOrUpdateIntake = createOrUpdateIntake;
const getIntakeByPatient = async (req, res) => {
    try {
        const { patientId } = req.params;
        const intakeRepo = data_source_1.AppDataSource.getRepository(PatientIntake_1.PatientIntake);
        const intake = await intakeRepo.findOne({
            where: { patient: { id: patientId } }
        });
        if (!intake) {
            return res.status(404).json({ message: "Intake not found" });
        }
        res.status(200).json(intake);
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
exports.getIntakeByPatient = getIntakeByPatient;
//# sourceMappingURL=patientIntakeController.js.map