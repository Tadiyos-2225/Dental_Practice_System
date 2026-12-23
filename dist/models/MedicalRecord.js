"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MedicalRecord = void 0;
const typeorm_1 = require("typeorm");
const Patient_1 = require("./Patient");
const User_1 = require("./User");
const RequestedService_1 = require("./RequestedService");
const Labresult_1 = require("./Labresult");
const VitalSign_1 = require("./VitalSign");
const TreatmentStep_1 = require("./TreatmentStep");
let MedicalRecord = class MedicalRecord {
    id;
    description;
    chiefComplaint;
    historyOfPresentIllness;
    pastMedicalHistory;
    pastDentalHistory;
    extraOralExamination;
    intraOralExamination;
    prescribedMedicine;
    medications;
    fileUrl;
    mobilityGrading;
    toothData;
    dosage;
    vitalSigns;
    procedures;
    treatmentPlan;
    patient;
    doctor;
    // ✅ Correct relation: one record can have many requested services
    services;
    documents;
    files;
    createdAt;
    labResults;
    vitals;
    treatmentSteps;
};
exports.MedicalRecord = MedicalRecord;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("uuid"),
    __metadata("design:type", String)
], MedicalRecord.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "text" }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "description", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "text" }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "chiefComplaint", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "text" }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "historyOfPresentIllness", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "text" }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "pastMedicalHistory", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "text" }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "pastDentalHistory", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "text" }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "extraOralExamination", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true, type: "text" }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "intraOralExamination", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "prescribedMedicine", void 0);
__decorate([
    (0, typeorm_1.Column)("json", { nullable: true }),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "medications", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "fileUrl", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: ["G1", "G2", "G3"], nullable: true }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "mobilityGrading", void 0);
__decorate([
    (0, typeorm_1.Column)("json", { nullable: true }),
    __metadata("design:type", Object)
], MedicalRecord.prototype, "toothData", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], MedicalRecord.prototype, "dosage", void 0);
__decorate([
    (0, typeorm_1.Column)("json", { nullable: true }),
    __metadata("design:type", Object)
], MedicalRecord.prototype, "vitalSigns", void 0);
__decorate([
    (0, typeorm_1.Column)("json", { nullable: true }),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "procedures", void 0);
__decorate([
    (0, typeorm_1.Column)("json", { nullable: true }),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "treatmentPlan", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Patient_1.Patient, (patient) => patient.medicalRecords, { nullable: false }),
    __metadata("design:type", Patient_1.Patient)
], MedicalRecord.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, (doctor) => doctor.medicalRecords, { nullable: false }),
    __metadata("design:type", User_1.User)
], MedicalRecord.prototype, "doctor", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => RequestedService_1.RequestedService, (requestedService) => requestedService.medicalRecord, { cascade: true }),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "services", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "json", nullable: true }),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "documents", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "json", nullable: true }),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "files", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], MedicalRecord.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Labresult_1.LabResult, (labResult) => labResult.medicalRecord),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "labResults", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => VitalSign_1.VitalSign, (vital) => vital.medicalRecord),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "vitals", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => TreatmentStep_1.TreatmentStep, (step) => step.medicalRecord),
    __metadata("design:type", Array)
], MedicalRecord.prototype, "treatmentSteps", void 0);
exports.MedicalRecord = MedicalRecord = __decorate([
    (0, typeorm_1.Entity)()
], MedicalRecord);
//# sourceMappingURL=MedicalRecord.js.map