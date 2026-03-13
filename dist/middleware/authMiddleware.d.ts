import { Request, Response, NextFunction } from "express";
/**
 * Combined middleware for verifying JWT and optional role-based access control.
 *
 * @param allowedRoles - Optional array of roles allowed to access the route.
 */
export declare const authorize: (allowedRoles?: string[]) => (req: Request, res: Response, next: NextFunction) => Response<any, Record<string, any>> | undefined;
