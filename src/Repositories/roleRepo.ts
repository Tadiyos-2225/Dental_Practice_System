
import { AppDataSource } from "../config/data_source";
import { Role } from "../models/Role";

export const roleRepo = AppDataSource.getRepository(Role);