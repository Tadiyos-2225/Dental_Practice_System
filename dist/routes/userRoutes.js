"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const userController_1 = require("../controllers/userController");
const authMiddleware_1 = require("../middleware/authMiddleware");
const router = (0, express_1.Router)();
router.get('/doctors', userController_1.getDoctors);
router.get('/activedoctors', userController_1.getActiveDoctorCount);
router.get('/search', userController_1.searchUsers);
router.get('/', userController_1.getUsers);
router.post('/', userController_1.createUser);
router.put('/:id', (0, authMiddleware_1.authorize)(["Admin", "Super_Admin"]), userController_1.updateUser);
router.delete('/:id', (0, authMiddleware_1.authorize)(["Admin", "Super_Admin"]), userController_1.deleteUser);
router.get('/:id', userController_1.getUserById);
router.put('/:id/change_role', (0, authMiddleware_1.authorize)(["Admin", "Super_Admin"]), userController_1.changeUserRole);
exports.default = router;
//# sourceMappingURL=userRoutes.js.map