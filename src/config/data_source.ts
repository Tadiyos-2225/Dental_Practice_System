import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User } from '../models/User';
import { Role } from '../models/Role';
import { Service } from '../models/Service';
import { Patient } from '../models/Patient';
import { Payment } from '../models/Payment';
import { Appointment } from '../models/Appointment';
import { MedicalRecord } from '../models/MedicalRecord';
import { LabResult } from '../models/Labresult';
import { RequestedService } from '../models/RequestedService';
import { AuditLog } from '../models/AuditLog';
import { Report } from '../models/Report';
import { CaseReview, CaseComment } from '../models/CaseReview';

import { MedicalCertificate } from '../models/MedicalCertificate';
import { PatientIntake } from '../models/PatientIntake';
import dotenv from 'dotenv';

import { Operatory } from '../models/Operatory';
import { ProcedureCode } from '../models/ProcedureCode';
import { VitalSign } from '../models/VitalSign';
import { TreatmentStep } from '../models/TreatmentStep';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASS || 'postgres',
  database: process.env.DB_NAME || 'Dental-practice',
  entities: [
    User, Role, Service, Patient, Payment, 
    Appointment, Report, MedicalRecord, LabResult, 
    RequestedService, AuditLog, CaseReview, CaseComment, 
    MedicalCertificate, PatientIntake, Operatory, 
    ProcedureCode, VitalSign, TreatmentStep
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
