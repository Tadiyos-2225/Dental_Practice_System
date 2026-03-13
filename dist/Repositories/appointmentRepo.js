"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.appointmentRepo = void 0;
const data_source_1 = require("../config/data_source");
const Appointment_1 = require("../models/Appointment");
exports.appointmentRepo = data_source_1.AppDataSource.getRepository(Appointment_1.Appointment);
//# sourceMappingURL=appointmentRepo.js.map