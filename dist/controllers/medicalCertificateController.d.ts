import { Request, Response } from "express";
export declare class MedicalCertificateController {
    /** 📄 Create a new medical certificate */
    static create(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 🔍 Get certificates for a patient */
    static getByPatient(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 📄 Get single certificate by ID */
    static getById(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** ✏️ Update a certificate */
    static update(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** ❌ Delete a certificate */
    static delete(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
