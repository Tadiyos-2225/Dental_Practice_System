"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reportRepo = void 0;
const data_source_1 = require("../config/data_source");
const Report_1 = require("../models/Report");
exports.reportRepo = data_source_1.AppDataSource.getRepository(Report_1.Report);
//# sourceMappingURL=reportRepo.js.map