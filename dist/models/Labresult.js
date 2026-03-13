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
exports.LabResult = void 0;
const typeorm_1 = require("typeorm");
const Patient_1 = require("./Patient");
const MedicalRecord_1 = require("./MedicalRecord");
const User_1 = require("./User");
const RequestedService_1 = require("./RequestedService");
let LabResult = class LabResult {
    id;
    patient;
    medicalRecord;
    request;
    labUser;
    testName;
    result;
    laboratoryName;
    fileUrl;
    documents;
    isViewedByDoctor;
    createdAt;
};
exports.LabResult = LabResult;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], LabResult.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Patient_1.Patient, (patient) => patient.labResults, { onDelete: "CASCADE" }),
    __metadata("design:type", Patient_1.Patient)
], LabResult.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => MedicalRecord_1.MedicalRecord, (record) => record.labResults, { onDelete: "CASCADE" }),
    __metadata("design:type", MedicalRecord_1.MedicalRecord)
], LabResult.prototype, "medicalRecord", void 0);
__decorate([
    (0, typeorm_1.OneToOne)(() => RequestedService_1.RequestedService),
    (0, typeorm_1.JoinColumn)(),
    __metadata("design:type", RequestedService_1.RequestedService)
], LabResult.prototype, "request", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, (user) => user.labResults, { eager: true }),
    __metadata("design:type", User_1.User)
], LabResult.prototype, "labUser", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], LabResult.prototype, "testName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], LabResult.prototype, "result", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], LabResult.prototype, "laboratoryName", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], LabResult.prototype, "fileUrl", void 0);
__decorate([
    (0, typeorm_1.Column)("json", { nullable: true }),
    __metadata("design:type", Array)
], LabResult.prototype, "documents", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: false }),
    __metadata("design:type", Boolean)
], LabResult.prototype, "isViewedByDoctor", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], LabResult.prototype, "createdAt", void 0);
exports.LabResult = LabResult = __decorate([
    (0, typeorm_1.Entity)()
], LabResult);
//# sourceMappingURL=Labresult.js.map