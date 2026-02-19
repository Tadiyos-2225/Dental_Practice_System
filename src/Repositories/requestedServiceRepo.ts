
import { AppDataSource } from "../config/data_source";
import {  RequestedService} from "../models/RequestedService ";

export const requestedServiceRepo = AppDataSource.getRepository(RequestedService);