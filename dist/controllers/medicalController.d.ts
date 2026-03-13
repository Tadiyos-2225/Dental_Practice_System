import { Request, Response } from "express";
export declare class MedicalController {
    static createRecord(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getRecordById(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static updateRecord(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static deleteRecord(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getPatientRecords(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
