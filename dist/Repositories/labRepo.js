"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fileRepo = void 0;
const data_source_1 = require("../config/data_source");
const Labresult_1 = require("../models/Labresult");
exports.fileRepo = data_source_1.AppDataSource.getRepository(Labresult_1.LabResult);
//# sourceMappingURL=labRepo.js.map