import { Router } from "express";
import {
    login,
    logout,
    refresh,
    changePassword,
    resetPasswordToDefault,
    forgotPassword,
    resetPassword
} from '../controllers/authController'
import { authorize } from "../middleware/authMiddleware";

const router = Router();

router.post('/login', login);
router.post('/logout', logout);
router.post('/refresh', refresh);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);

router.put("/change_password", authorize(), changePassword);
router.put("/reset_default/:userId", authorize(["Admin", "Super_Admin"]), resetPasswordToDefault);

export default router;