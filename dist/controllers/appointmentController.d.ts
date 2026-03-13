import { Request, Response } from "express";
export declare class AppointmentController {
    static create(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getAll(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getByPatientAttributes(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static filterByDate(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getCount(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static update(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static delete(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getToday(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getAppointmentsByPatient(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static getMyAppointments(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    static checkIn(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
