"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authorize = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
/**
 * Combined middleware for verifying JWT and optional role-based access control.
 *
 * @param allowedRoles - Optional array of roles allowed to access the route.
 */
const authorize = (allowedRoles = []) => (req, res, next) => {
    try {
        // 🔐 Get token from header
        const authHeader = req.headers.authorization;
        if (!authHeader)
            return res.status(401).json({ message: "Authorization header missing" });
        const token = authHeader.split(" ")[1];
        if (!token)
            return res.status(401).json({ message: "Token not provided" });
        // ✅ Verify and decode the token
        const decoded = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        req.user = decoded;
        // 🔍 Role check (if roles are specified)
        if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
            return res.status(403).json({ message: "Access denied" });
        }
        next();
    }
    catch (error) {
        if (error instanceof jsonwebtoken_1.default.TokenExpiredError) {
            console.warn(`🔓 Token expired at ${error.expiredAt}`);
            return res.status(401).json({ message: "Session expired. Please login again." });
        }
        console.error("Authorization error:", error);
        res.status(401).json({ message: "Invalid or expired token" });
    }
};
exports.authorize = authorize;
//# sourceMappingURL=authMiddleware.js.map