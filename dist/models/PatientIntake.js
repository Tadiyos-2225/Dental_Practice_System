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
exports.PatientIntake = void 0;
const typeorm_1 = require("typeorm");
const Patient_1 = require("./Patient");
let PatientIntake = class PatientIntake {
    id;
    patient;
    // ABOUT YOU SECTION
    preferredName;
    maritalStatus;
    homePhone;
    workPhone;
    cellPhone;
    preferredContact;
    consentPromotions;
    reasonForVisit;
    referredBy; // Tv, Radio, Facebook, Instagram, Tiktok, Previous Patient, Outside Sign, Mail, Neighbor, Other
    // MEDICAL HISTORY
    everBeenHospitalized;
    hospitalizationReason;
    hospitalizationYear;
    currentMedications;
    useTobacco;
    anyAllergies;
    allergyDetails;
    anemiaOrBleedAbnormally;
    // DISEASE CHECKLIST (Stored as JSON or individual booleans - booleans preferred for clarity)
    highBloodPressure;
    asthma;
    cancer;
    diabetes;
    epilepsy;
    gastrointestinalDisease;
    heartMurmur;
    heartProblems;
    hepatitisA_B_C;
    aids_hiv;
    jaundice;
    kidneyDisease;
    mentalIllness;
    rheumaticFever;
    stroke;
    tuberculosis;
    thyroidDisease;
    ulcers;
    medicalNotes;
    isPregnant;
    otherMedicalProblems;
    otherMedicalProblemDetails;
    // DENTAL HISTORY
    difficultiesPastTreatment;
    anxietyScale; // 1-10
    lastDentalVisit;
    lastVisitTreatment;
    painSensitivity;
    jawJointProblems;
    bleedingGums;
    badBreath;
    headaches;
    grindTeeth;
    happyWithSmile;
    smileRating; // 1-10
    createdAt;
    updatedAt;
};
exports.PatientIntake = PatientIntake;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("uuid"),
    __metadata("design:type", String)
], PatientIntake.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.OneToOne)(() => Patient_1.Patient, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)(),
    __metadata("design:type", Patient_1.Patient)
], PatientIntake.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "preferredName", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "maritalStatus", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "homePhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "workPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "cellPhone", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "preferredContact", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "consentPromotions", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "reasonForVisit", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "referredBy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "everBeenHospitalized", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "hospitalizationReason", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "hospitalizationYear", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "currentMedications", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "useTobacco", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "anyAllergies", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "allergyDetails", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "anemiaOrBleedAbnormally", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "highBloodPressure", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "asthma", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "cancer", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "diabetes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "epilepsy", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "gastrointestinalDisease", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "heartMurmur", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "heartProblems", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "hepatitisA_B_C", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "aids_hiv", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "jaundice", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "kidneyDisease", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "mentalIllness", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "rheumaticFever", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "stroke", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "tuberculosis", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "thyroidDisease", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "ulcers", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "medicalNotes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "isPregnant", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "otherMedicalProblems", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "otherMedicalProblemDetails", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "difficultiesPastTreatment", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    __metadata("design:type", Number)
], PatientIntake.prototype, "anxietyScale", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "lastDentalVisit", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], PatientIntake.prototype, "lastVisitTreatment", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "painSensitivity", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "jawJointProblems", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "bleedingGums", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "badBreath", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "headaches", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "grindTeeth", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "boolean", default: false }),
    __metadata("design:type", Boolean)
], PatientIntake.prototype, "happyWithSmile", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    __metadata("design:type", Number)
], PatientIntake.prototype, "smileRating", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], PatientIntake.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], PatientIntake.prototype, "updatedAt", void 0);
exports.PatientIntake = PatientIntake = __decorate([
    (0, typeorm_1.Entity)()
], PatientIntake);
//# sourceMappingURL=PatientIntake.js.map