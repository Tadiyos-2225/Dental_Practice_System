
import { AppDataSource } from "../config/data_source";
import { LabResult } from "../models/Labresult";

export const fileRepo = AppDataSource.getRepository(LabResult);