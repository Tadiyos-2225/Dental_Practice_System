
import { AppDataSource } from "../config/data_source";
import { User } from "../models/User";

export const userRepo = AppDataSource.getRepository(User);