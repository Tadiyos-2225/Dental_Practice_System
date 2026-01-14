
import { AppDataSource } from "../config/data_source";
import { Payment } from "../models/Payment";


export const paymentRepo = AppDataSource.getRepository(Payment);