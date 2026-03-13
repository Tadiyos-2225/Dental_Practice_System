import { Request, Response } from "express";
export declare class ReportController {
    static generateReport(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getReports(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static exportReports(req: Request, res: Response): Promise<Response<any, Record<string, any>> | undefined>;
    static monthlyRevenue(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static paymentSummary(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
