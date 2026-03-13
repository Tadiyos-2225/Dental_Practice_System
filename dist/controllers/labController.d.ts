import { Request, Response } from "express";
export declare class LabController {
    static getPendingLabRequests(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getCompletedResults(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getAllLabResults(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static createLabResult(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getLabResultsByPatient(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getLabResultsByRecord(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static updateLabResult(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static deleteLabResult(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getUnviewedCount(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static markAsViewed(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
