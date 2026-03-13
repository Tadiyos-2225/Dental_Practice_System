import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { PatientIntake } from "../models/PatientIntake";
import { Patient } from "../models/Patient";

const normalizeContact = (c: any): "Text" | "Call" | "Email" | undefined => {
    if (!c) return undefined;
    const v = String(c).toLowerCase();
    if (v === "text") return "Text";
    if (v === "call") return "Call";
    if (v === "email") return "Email";
    return undefined;
};

const normalizeReason = (r: any): "Check-up" | "Cleaning" | "Toothache" | "Other" | undefined => {
    if (!r) return undefined;
    const v = String(r).toLowerCase();
    if (v === "check-up") return "Check-up";
    if (v === "cleaning") return "Cleaning";
    if (v === "toothache") return "Toothache";
    if (v === "other") return "Other";
    return undefined;
};

export const createOrUpdateIntake = async (req: Request, res: Response) => {
    try {
        const { patientId, ...intakeData } = req.body;
        const intakeRepo = AppDataSource.getRepository(PatientIntake);
        const patientRepo = AppDataSource.getRepository(Patient);

        const patient = await patientRepo.findOne({ where: { id: patientId } });
        if (!patient) {
            return res.status(404).json({ message: "Patient not found" });
        }

        if (intakeData.lastDentalVisit === "") intakeData.lastDentalVisit = null;
        if (intakeData.hospitalizationYear === "") intakeData.hospitalizationYear = null;

        intakeData.preferredContact = normalizeContact(intakeData.preferredContact);
        intakeData.reasonForVisit = normalizeReason(intakeData.reasonForVisit);

        let intake = await intakeRepo.findOne({ where: { patient: { id: patientId } } });

        if (intake) {
            // Update existing
            intakeRepo.merge(intake, intakeData);
            await intakeRepo.save(intake);
        } else {
            // Create new
            const newIntake = intakeRepo.create({
                ...intakeData,
                patient: patient
            });
            intake = await intakeRepo.save(newIntake) as unknown as PatientIntake;
        }

        res.status(200).json(intake);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};

export const getIntakeByPatient = async (req: Request, res: Response) => {
    try {
        const { patientId } = req.params;
        const intakeRepo = AppDataSource.getRepository(PatientIntake);

        const intake = await intakeRepo.findOne({
            where: { patient: { id: patientId } }
        });

        if (!intake) {
            return res.status(404).json({ message: "Intake not found" });
        }

        res.status(200).json(intake);
    } catch (error: any) {
        res.status(500).json({ message: error.message });
    }
};
