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
exports.TreatmentStep = void 0;
const typeorm_1 = require("typeorm");
const MedicalRecord_1 = require("./MedicalRecord");
const ProcedureCode_1 = require("./ProcedureCode");
let TreatmentStep = class TreatmentStep {
    id;
    procedure;
    notes;
    cost;
    status;
    toothNumber;
    surface;
    medicalRecord;
    createdAt;
    completedAt;
};
exports.TreatmentStep = TreatmentStep;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)(),
    __metadata("design:type", Number)
], TreatmentStep.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => ProcedureCode_1.ProcedureCode, { nullable: false }),
    __metadata("design:type", ProcedureCode_1.ProcedureCode)
], TreatmentStep.prototype, "procedure", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "text", nullable: true }),
    __metadata("design:type", String)
], TreatmentStep.prototype, "notes", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "decimal", precision: 10, scale: 2 }),
    __metadata("design:type", Number)
], TreatmentStep.prototype, "cost", void 0);
__decorate([
    (0, typeorm_1.Column)({ default: "Planned" }),
    __metadata("design:type", String)
], TreatmentStep.prototype, "status", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], TreatmentStep.prototype, "toothNumber", void 0);
__decorate([
    (0, typeorm_1.Column)({ nullable: true }),
    __metadata("design:type", String)
], TreatmentStep.prototype, "surface", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => MedicalRecord_1.MedicalRecord, (record) => record.treatmentSteps, { onDelete: "CASCADE" }),
    __metadata("design:type", MedicalRecord_1.MedicalRecord)
], TreatmentStep.prototype, "medicalRecord", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], TreatmentStep.prototype, "createdAt", void 0);
__decorate([
    (0, typeorm_1.Column)({ type: "timestamp", nullable: true }),
    __metadata("design:type", Date)
], TreatmentStep.prototype, "completedAt", void 0);
exports.TreatmentStep = TreatmentStep = __decorate([
    (0, typeorm_1.Entity)()
], TreatmentStep);
//# sourceMappingURL=TreatmentStep.js.map