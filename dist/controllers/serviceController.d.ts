import { Request, Response } from "express";
export declare class ServiceController {
    create(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    getAll(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    getById(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    update(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    delete(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static request(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getServicesByPatient(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
