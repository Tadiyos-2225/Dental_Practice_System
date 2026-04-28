import { Request, Response } from "express";
export declare class BillingController {
    static getPatientStatement(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static recordPayment(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
