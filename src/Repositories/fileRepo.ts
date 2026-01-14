
import { AppDataSource } from "../config/data_source";
import { MedicalFile } from "../models/MedicalFile";

export const fileRepo = AppDataSource.getRepository(MedicalFile);