"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authController_1 = require("../controllers/authController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.post('/login', authController_1.login);
router.post('/logout', authController_1.logout);
router.post('/refresh', authController_1.refresh);
router.post('/forgot-password', authController_1.forgotPassword);
router.post('/reset-password', authController_1.resetPassword);
router.put("/change_password", (0, authMiddleware_1.authorize)(), authController_1.changePassword);
router.put("/reset_default/:userId", (0, authMiddleware_1.authorize)(["Admin", "Super_Admin"]), authController_1.resetPasswordToDefault);
exports.default = router;
//# sourceMappingURL=authRoutes.js.map