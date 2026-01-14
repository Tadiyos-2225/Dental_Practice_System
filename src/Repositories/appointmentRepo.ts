
import { AppDataSource } from "../config/data_source";
import { Appointment } from "../models/Appointment";

export const appointmentRepo = AppDataSource.getRepository(Appointment);