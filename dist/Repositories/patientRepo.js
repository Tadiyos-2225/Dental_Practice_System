"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.stockRepo = void 0;
const data_source_1 = require("../config/data_source");
const Patient_1 = require("../models/Patient");
exports.stockRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
//# sourceMappingURL=patientRepo.js.map