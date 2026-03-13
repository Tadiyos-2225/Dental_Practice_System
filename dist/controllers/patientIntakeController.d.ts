import { Request, Response } from "express";
export declare const createOrUpdateIntake: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const getIntakeByPatient: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
