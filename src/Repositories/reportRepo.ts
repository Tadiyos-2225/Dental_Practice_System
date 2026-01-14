
import { AppDataSource } from "../config/data_source";
import { Report } from "../models/Report";

export const reportRepo = AppDataSource.getRepository(Report);