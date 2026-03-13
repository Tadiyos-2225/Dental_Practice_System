"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileRepo = void 0;
const data_source_1 = require("../config/data_source");
const MedicalFile_1 = require("../models/MedicalFile");
exports.fileRepo = data_source_1.AppDataSource.getRepository(MedicalFile_1.MedicalFile);
//# sourceMappingURL=fileRepo.js.map