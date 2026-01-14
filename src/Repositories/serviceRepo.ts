
import { AppDataSource } from "../config/data_source";
import { Patient } from "../models/Patient";


export const patientRepo = AppDataSource.getRepository(Patient);