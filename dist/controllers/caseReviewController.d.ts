import { Request, Response } from "express";
export declare class CaseReviewController {
    static shareCase(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getAllSharedCases(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static addComment(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static editCase(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static deleteCase(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
