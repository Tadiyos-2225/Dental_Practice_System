import { Request, Response } from "express";
export declare class RoleController {
    getRoles(req: Request, res: Response): Promise<Response<any, Record<string, any>>>;
}
