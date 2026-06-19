"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getActiveDoctorCount = exports.getDoctors = exports.changeUserRole = exports.searchUsers = exports.getUserById = exports.updateUser = exports.deleteUser = exports.getUsers = exports.createUser = void 0;
const data_source_1 = require("../config/data_source");
const User_1 = require("../models/User");
const Role_1 = require("../models/Role");
const bcrypt_1 = __importDefault(require("bcrypt"));
const typeorm_1 = require("typeorm");
const Role_Enums_1 = require("../enums/Role_Enums");
const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
const normalizeStatus = (status) => {
    if (!status)
        return undefined;
    const s = String(status).trim().toLowerCase();
    if (s === 'active')
        return 'Active';
    if (s === 'pending')
        return 'Pending';
    return undefined;
};
const createUser = async (req, res) => {
    try {
        const { username, email, password, confirm_password, status } = req.body;
        // 1️⃣ Validate required fields
        if (!username || !email || !password || !confirm_password) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        const normalizedStatus = normalizeStatus(status) || 'Pending';
        // 2️⃣ Passwords match validation
        if (password !== confirm_password) {
            return res.status(400).json({ message: 'Passwords do not match' });
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }
        // 3️⃣ Check if user already exists
        const existingUser = await userRepo.findOne({ where: { email } });
        if (existingUser) {
            return res.status(409).json({ message: 'User with this email already exists' });
        }
        // 5️⃣ Hash password
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        // 6️⃣ Create new user
        const user = userRepo.create({
            username,
            email,
            password: hashedPassword,
            status: normalizedStatus,
        });
        await userRepo.save(user);
        // 7️⃣ Success response
        return res.status(201).json({
            message: 'User registered successfully and waiting for admin approval',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                status: user.status,
                role: user.role
            }
        });
    }
    catch (error) {
        console.error('Error creating user:', error);
        return res.status(500).json({
            message: 'Internal server error',
            error: error instanceof Error ? error.message : error
        });
    }
};
exports.createUser = createUser;
const getUsers = async (req, res) => {
    try {
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const users = await userRepo.find({
            relations: ['role'], // includes the role in the result
            order: {
                createdAt: 'DESC',
            },
        });
        if (!users) {
            return res.status(404).json({ message: 'User not found' });
        }
        res.status(200).json({
            message: 'User fetched successfully',
            users
        });
    }
    catch (error) {
        console.error('❌ Error fetching users:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
exports.getUsers = getUsers;
const deleteUser = async (req, res) => {
    const userId = req.params.id;
    try {
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const user = await userRepo.findOne({ where: { id: userId } });
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }
        await userRepo.remove(user);
        res.status(200).json({ message: 'User deleted successfully.' });
    }
    catch (error) {
        console.error('❌ Error deleting user:', error);
        let errorMessage = 'Internal server error';
        if (error.code === '23503') {
            errorMessage = 'User cannot be deleted because they have associated records';
        }
        else if (error.message) {
            errorMessage = error.message;
        }
        res.status(500).json({
            message: errorMessage,
            error: error.message
        });
    }
};
exports.deleteUser = deleteUser;
const updateUser = async (req, res) => {
    const userId = req.params.id;
    const { username, email } = req.body;
    try {
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const user = await userRepo.findOne({ where: { id: userId } });
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }
        //  1️⃣ Validate required fields
        if (!username || !email) {
            return res.status(400).json({ message: 'All fields are required' });
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Invalid email format' });
        }
        // 3️⃣ Check if user already exists
        if (email && email !== user.email) {
            const existingUser = await userRepo.findOne({ where: { email } });
            if (existingUser) {
                return res.status(409).json({ message: 'Email already in use.' });
            }
        }
        // Update fields if provided
        if (username)
            user.username = username;
        if (email)
            user.email = email;
        const updatedUser = await userRepo.save(user);
        res.status(200).json({
            message: 'User Updated Successfully', updatedUser
        });
    }
    catch (error) {
        console.error('❌ Error updating user:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
exports.updateUser = updateUser;
const getUserById = async (req, res) => {
    const userId = req.params.id;
    try {
        const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
        const user = await userRepo.findOne({ where: { id: userId } });
        if (!user) {
            return res.status(404).json({ message: 'User not found.' });
        }
        res.status(200).json({
            message: 'User fetched successfully.',
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                status: user.status,
                role: user.role
            }
        });
    }
    catch (error) {
        console.error('❌ Error fetching user:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
exports.getUserById = getUserById;
const searchUsers = async (req, res) => {
    try {
        const { query } = req.query;
        if (!query || typeof query !== 'string') {
            return res.status(400).json({ message: 'Query parameter is required' });
        }
        const users = await userRepo.find({
            where: [
                { username: (0, typeorm_1.Like)(`%${query}%`) },
                { email: (0, typeorm_1.Like)(`%${query}%`) }
            ],
            relations: ['role'],
            order: { createdAt: 'DESC' }
        });
        if (users.length === 0) {
            return res.status(404).json({ message: 'No users found' });
        }
        res.status(200).json({ message: 'Users found', users });
    }
    catch (error) {
        console.error('❌ Error searching users:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
};
exports.searchUsers = searchUsers;
const changeUserRole = async (req, res) => {
    try {
        const { userId, roleId } = req.body;
        if (!userId || !roleId) {
            return res.status(400).json({ message: 'User ID and Role ID are required' });
        }
        const user = await userRepo.findOne({ where: { id: userId }, relations: ['role'] });
        if (!user)
            return res.status(404).json({ message: 'User not found' });
        const role = await roleRepo.findOne({ where: { id: roleId } });
        if (!role) {
            return res.status(404).json({ message: 'Role not found' });
        }
        user.role = role;
        user.status = 'Active'; // 👈 once role assigned, make active
        await userRepo.save(user);
        return res.status(200).json({
            message: 'User role updated successfully',
            user: {
                id: user.id,
                email: user.email,
                newRole: user.role.name,
                status: user.status,
            },
        });
    }
    catch (error) {
        console.error('Change role error:', error);
        res.status(500).json({ message: 'Error changing user role', error: error.message });
    }
};
exports.changeUserRole = changeUserRole;
const getDoctors = async (req, res) => {
    try {
        const doctors = await userRepo.find({
            where: { role: { name: Role_Enums_1.RoleEnum.DOCTOR } },
            relations: ["role"],
            select: ["id", "username", "status"],
            order: { username: "ASC" }
        });
        return res.status(200).json(doctors);
    }
    catch (error) {
        console.error("Error fetching doctors:", error);
        return res.status(500).json({
            message: "Server error while fetching doctor list.",
        });
    }
};
exports.getDoctors = getDoctors;
const getActiveDoctorCount = async (req, res) => {
    try {
        const count = await userRepo.count({
            where: {
                status: "Active",
                role: {
                    name: Role_Enums_1.RoleEnum.DOCTOR
                }
            }
        });
        return res.json({ total: count });
    }
    catch (error) {
        console.error("Error counting active doctors:", error);
        return res.status(500).json({ message: "Internal server error" });
    }
};
exports.getActiveDoctorCount = getActiveDoctorCount;
//# sourceMappingURL=userController.js.map