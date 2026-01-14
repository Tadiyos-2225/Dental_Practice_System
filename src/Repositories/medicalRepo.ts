
import { AppDataSource } from "../config/data_source";
import { MedicalRecord } from "../models/MedicalRecord";

export const stockRepo = AppDataSource.getRepository(MedicalRecord);