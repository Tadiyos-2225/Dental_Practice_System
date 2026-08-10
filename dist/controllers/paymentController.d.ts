import { Request, Response } from "express";
export declare class PaymentController {
    /** 🧾 Create a new payment and update remaining balance */
    static create(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 💳 Create split payment across multiple methods for a single invoice */
    static createSplit(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 🔄 Centralized method to sync RequestedService balances and status */
    static syncRequestedService(requestedServiceId: number): Promise<void>;
    /** 💰 Total balance for a given patient */
    static getPatientTotalBalance(patientId: string): Promise<number>;
    /** 🔄 Re-sync all requested services (Maintenance) */
    static reSyncAll(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 📊 Get all payments or totals summary */
    static getAllOrTotals(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 🔍 Search by patient name or ID */
    static searchPaymentsByPatient(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 📄 Get single payment by ID */
    static getById(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** 📆 Filter by date or requestedService */
    static filterPayments(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** ✏️ Update payment and recalculate balances */
    static update(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
    /** ❌ Delete payment */
    static delete(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
