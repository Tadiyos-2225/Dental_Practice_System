"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.medicalRepo = void 0;
const data_source_1 = require("../config/data_source");
const MedicalRecord_1 = require("../models/MedicalRecord");
exports.medicalRepo = data_source_1.AppDataSource.getRepository(MedicalRecord_1.MedicalRecord);
//# sourceMappingURL=medicalRepo.js.map