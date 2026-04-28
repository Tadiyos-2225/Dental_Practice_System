import { Request, Response } from "express";
export declare const getAvailability: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const searchPatients: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
export declare const quickRegisterPatient: (req: Request, res: Response) => Promise<Response<any, Record<string, any>> | undefined>;
