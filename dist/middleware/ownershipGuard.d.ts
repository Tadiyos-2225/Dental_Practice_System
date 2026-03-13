import { Request, Response, NextFunction } from "express";
/**
 * Middleware to check if the user is authorized to perform actions on a Patient.
 * Admins, Super_Admins, and Receptionists have global access.
 * Doctors only have access if they are assigned to the patient.
 */
export declare const checkPatientOwnership: (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
/**
 * Middleware to check if the user is authorized to perform actions on a Medical Record.
 */
export declare const checkRecordOwnership: (req: Request, res: Response, next: NextFunction) => Promise<void | Response<any, Record<string, any>>>;
