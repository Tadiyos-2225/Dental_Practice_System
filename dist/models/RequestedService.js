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
exports.RequestedService = void 0;
const typeorm_1 = require("typeorm");
const Service_1 = require("./Service");
const Payment_1 = require("./Payment");
const MedicalRecord_1 = require("./MedicalRecord");
const Patient_1 = require("./Patient");
const User_1 = require("./User");
let RequestedService = class RequestedService {
    id;
    patientId; // Changed to string to match Patient UUID
    patient;
    payment_status;
    status;
    baseService;
    quantity;
    paid_balance;
    due_balance;
    discount;
    payments;
    medicalRecord;
    labUser;
    urgency;
    testName;
    result;
    laboratoryName;
    fileUrl;
    createdAt;
    updatedAt;
};
exports.RequestedService = RequestedService;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], RequestedService.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], RequestedService.prototype, "patientId", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Patient_1.Patient, (patient) => patient.services, { onDelete: "CASCADE" }),
    (0, typeorm_1.JoinColumn)({ name: "patientId" }),
    __metadata("design:type", Patient_1.Patient)
], RequestedService.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: "Pending" }),
    __metadata("design:type", String)
], RequestedService.prototype, "payment_status", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: "Pending" }),
    __metadata("design:type", String)
], RequestedService.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Service_1.Service, { eager: true }),
    __metadata("design:type", Service_1.Service)
], RequestedService.prototype, "baseService", void 0);
__decorate([
    (0, typeorm_1.Column)("int", { default: 1 }),
    __metadata("design:type", Number)
], RequestedService.prototype, "quantity", void 0);
__decorate([
    (0, typeorm_1.Column)("decimal", {
        precision: 10, scale: 2, default: 0, transformer: {
            to: (value) => value,
            from: (value) => parseFloat(value)
        }
    }),
    __metadata("design:type", Number)
], RequestedService.prototype, "paid_balance", void 0);
__decorate([
    (0, typeorm_1.Column)("decimal", {
        precision: 10, scale: 2, transformer: {
            to: (value) => value,
            from: (value) => parseFloat(value)
        }
    }),
    __metadata("design:type", Number)
], RequestedService.prototype, "due_balance", void 0);
__decorate([
    (0, typeorm_1.Column)("decimal", { precision: 10, scale: 2, default: 0 }),
    __metadata("design:type", Number)
], RequestedService.prototype, "discount", void 0);
__decorate([
    (0, typeorm_1.OneToMany)(() => Payment_1.Payment, (payment) => payment.requestedService),
    __metadata("design:type", Array)
], RequestedService.prototype, "payments", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => MedicalRecord_1.MedicalRecord, (record) => record.services),
    __metadata("design:type", MedicalRecord_1.MedicalRecord)
], RequestedService.prototype, "medicalRecord", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => User_1.User, { nullable: true }),
    (0, typeorm_1.JoinColumn)({ name: "labUserId" }),
    __metadata("design:type", Object)
], RequestedService.prototype, "labUser", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: "Routine" }),
    __metadata("design:type", String)
], RequestedService.prototype, "urgency", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], RequestedService.prototype, "testName", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], RequestedService.prototype, "result", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], RequestedService.prototype, "laboratoryName", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], RequestedService.prototype, "fileUrl", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], RequestedService.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.UpdateDateColumn)(),
    __metadata("design:type", Date)
], RequestedService.prototype, "updatedAt", void 0);
exports.RequestedService = RequestedService = __decorate([
    (0, typeorm_1.Entity)()
], RequestedService);
//# sourceMappingURL=RequestedService.js.map