import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import dotenv from "dotenv"
dotenv.config();
/**
 * Combined middleware for verifying JWT and optional role-based access control.
 * 
 * @param allowedRoles - Optional array of roles allowed to access the route.
 */
export const authorize =
  (allowedRoles: string[] = []) =>
    (req: Request, res: Response, next: NextFunction) => {
      try {
        // 🔐 Get token from header
        const authHeader = req.headers.authorization;
        if (!authHeader)
          return res.status(401).json({ message: "Authorization header missing" });

        const token = authHeader.split(" ")[1];
        if (!token)
          return res.status(401).json({ message: "Token not provided" });

        // ✅ Verify and decode the token
        const decoded = jwt.verify(token, process.env.JWT_SECRET as string) as any;
        (req as any).user = decoded;

        // 🔍 Role check (if roles are specified)
        if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
          return res.status(403).json({ message: "Access denied" });
        }

        next();
      } catch (error) {
        if (error instanceof jwt.TokenExpiredError) {
          console.warn(`🔓 Token expired at ${error.expiredAt}`);
          return res.status(401).json({ message: "Session expired. Please login again." });
        }
        console.error("Authorization error:", error);
        res.status(401).json({ message: "Invalid or expired token" });
      }
    };
