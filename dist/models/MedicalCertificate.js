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
exports.MedicalCertificate = void 0;
const typeorm_1 = require("typeorm");
const Patient_1 = require("./Patient");
const User_1 = require("./User");
const MedicalRecord_1 = require("./MedicalRecord");
let MedicalCertificate = class MedicalCertificate {
    id;
    type;
    medications;
    startDate;
    endDate;
    diagnosis;
    recommendations;
    referralTo; // Used for Referral type
    restDays;
    patient;
    doctor;
    medicalRecord;
    createdAt;
    updatedAt;
};
exports.MedicalCertificate = MedicalCertificate;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("uuid"),
    __metadata("design:type", String)
], MedicalCertificate.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "enum", enum: ["Sick Leave", "Medical Fitness", "Referral", "Prescription"], default: "Sick Leave" }),
    __metadata("design:type", String)
], MedicalCertificate.prototype, "type", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "simple-json", nullable: true }),
    __metadata("design:type", Array)
], MedicalCertificate.prototype, "medications", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "date", nullable: true }),
    __metadata("design:type", String)
], MedicalCertificate.prototype, "startDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "date", nullable: true }),
    __metadata("design:type", String)
], MedicalCertificate.prototype, "endDate", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], MedicalCertificate.prototype, "diagnosis", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], MedicalCertificate.prototype, "recommendations", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], MedicalCertificate.prototype, "referralTo", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "int", nullable: true }),
    __metadata("design:type", Number)
], MedicalCertificate.prototype, "restDays", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Patient_1.Patient, { nullable: false, onDelete: "CASCADE" }),
    __metadata("design:type", Patient_1.Patient)
], MedicalCertificate.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, { nullable: false }),
    __metadata("design:type", User_1.User)
], MedicalCertificate.prototype, "doctor", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => MedicalRecord_1.MedicalRecord, { nullable: true, onDelete: "SET NULL" }),
    __metadata("design:type", MedicalRecord_1.MedicalRecord)
], MedicalCertificate.prototype, "medicalRecord", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], MedicalCertificate.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], MedicalCertificate.prototype, "updatedAt", void 0);
exports.MedicalCertificate = MedicalCertificate = __decorate([
    (0, typeorm_1.Entity)()
], MedicalCertificate);
//# sourceMappingURL=MedicalCertificate.js.map