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
exports.VitalSign = void 0;
const typeorm_1 = require("typeorm");
const MedicalRecord_1 = require("./MedicalRecord");
const Patient_1 = require("./Patient");
let VitalSign = class VitalSign {
    id;
    bp_systolic;
    bp_diastolic;
    pulse;
    temp; // Celsius
    rr; // Respiratory Rate
    spo2;
    weight; // kg
    height; // cm
    bmi;
    medicalRecord;
    patient;
    createdAt;
};
exports.VitalSign = VitalSign;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], VitalSign.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "bp_systolic", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "bp_diastolic", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "pulse", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "decimal", precision: 4, scale: 1, nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "temp", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "rr", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "spo2", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "decimal", precision: 5, scale: 2, nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "weight", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "decimal", precision: 5, scale: 2, nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "height", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "decimal", precision: 4, scale: 1, nullable: true }),
    __metadata("design:type", Number)
], VitalSign.prototype, "bmi", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => MedicalRecord_1.MedicalRecord, (record) => record.vitals, { onDelete: "CASCADE" }),
    __metadata("design:type", MedicalRecord_1.MedicalRecord)
], VitalSign.prototype, "medicalRecord", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Patient_1.Patient, { nullable: false }),
    __metadata("design:type", Patient_1.Patient)
], VitalSign.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], VitalSign.prototype, "createdAt", void 0);
exports.VitalSign = VitalSign = __decorate([
    (0, typeorm_1.Entity)()
], VitalSign);
//# sourceMappingURL=VitalSign.js.map