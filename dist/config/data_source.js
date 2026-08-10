"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppDataSource = void 0;
require("reflect-metadata");
const typeorm_1 = require("typeorm");
const User_1 = require("../models/User");
const Role_1 = require("../models/Role");
const Service_1 = require("../models/Service");
const Patient_1 = require("../models/Patient");
const Payment_1 = require("../models/Payment");
const Appointment_1 = require("../models/Appointment");
const MedicalRecord_1 = require("../models/MedicalRecord");
const Labresult_1 = require("../models/Labresult");
const RequestedService_1 = require("../models/RequestedService");
const AuditLog_1 = require("../models/AuditLog");
const Report_1 = require("../models/Report");
const CaseReview_1 = require("../models/CaseReview");
const MedicalCertificate_1 = require("../models/MedicalCertificate");
const PatientIntake_1 = require("../models/PatientIntake");
const dotenv_1 = __importDefault(require("dotenv"));
const Operatory_1 = require("../models/Operatory");
const ProcedureCode_1 = require("../models/ProcedureCode");
const VitalSign_1 = require("../models/VitalSign");
const TreatmentStep_1 = require("../models/TreatmentStep");
dotenv_1.default.config();
exports.AppDataSource = new typeorm_1.DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    username: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS || 'postgres',
    database: process.env.DB_NAME || 'Dental-practice',
    entities: [
        User_1.User, Role_1.Role, Service_1.Service, Patient_1.Patient, Payment_1.Payment,
        Appointment_1.Appointment, Report_1.Report, MedicalRecord_1.MedicalRecord, Labresult_1.LabResult,
        RequestedService_1.RequestedService, AuditLog_1.AuditLog, CaseReview_1.CaseReview, CaseReview_1.CaseComment,
        MedicalCertificate_1.MedicalCertificate, PatientIntake_1.PatientIntake, Operatory_1.Operatory,
        ProcedureCode_1.ProcedureCode, VitalSign_1.VitalSign, TreatmentStep_1.TreatmentStep
    ],
    synchronize: true,
    logging: true,
    extra: {
        connectionTimeoutMillis: 30000,
        idleTimeoutMillis: 30000,
        max: 10,
        min: 2,
    },
});
//# sourceMappingURL=data_source.js.map