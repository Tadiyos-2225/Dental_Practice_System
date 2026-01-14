
import { AppDataSource } from "../config/data_source";
import { Patient } from "../models/Patient";

export const stockRepo = AppDataSource.getRepository(Patient);