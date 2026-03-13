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
exports.MedicalFile = void 0;
const typeorm_1 = require("typeorm");
const MedicalRecord_1 = require("./MedicalRecord");
const Patient_1 = require("./Patient");
let MedicalFile = class MedicalFile {
    id;
    filename;
    url;
    medicalRecord;
    patient;
    uploadedAt;
};
exports.MedicalFile = MedicalFile;
__decorate([
    (0, typeorm_1.PrimaryGeneratedColumn)("uuid"),
    __metadata("design:type", String)
], MedicalFile.prototype, "id", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], MedicalFile.prototype, "filename", void 0);
__decorate([
    (0, typeorm_1.Column)(),
    __metadata("design:type", String)
], MedicalFile.prototype, "url", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => MedicalRecord_1.MedicalRecord, (record) => record.files, { nullable: false }),
    __metadata("design:type", MedicalRecord_1.MedicalRecord)
], MedicalFile.prototype, "medicalRecord", void 0);
__decorate([
    (0, typeorm_1.ManyToOne)(() => Patient_1.Patient, { nullable: true }),
    __metadata("design:type", Patient_1.Patient)
], MedicalFile.prototype, "patient", void 0);
__decorate([
    (0, typeorm_1.CreateDateColumn)(),
    __metadata("design:type", Date)
], MedicalFile.prototype, "uploadedAt", void 0);
exports.MedicalFile = MedicalFile = __decorate([
    (0, typeorm_1.Entity)()
], MedicalFile);
//# sourceMappingURL=MedicalFile.js.map