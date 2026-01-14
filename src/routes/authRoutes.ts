import {Router} from "express";
import {
    login,
    logout,
    changePassword,
    resetPasswordToDefault
} from '../controllers/authController'
import { authorize } from "../middleware/authMiddleware";


const router = Router();

router.post('/login', login);
router.post('/logout', logout);
router.put("/change_password", authorize, changePassword);
router.put("/reset_default/:userId", authorize(["Admin", "Super_Admin"]), resetPasswordToDefault);

export default router