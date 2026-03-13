"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedUsers = void 0;
const data_source_1 = require("../config/data_source");
const User_1 = require("../models/User");
const Role_1 = require("../models/Role");
const Role_Enums_1 = require("../enums/Role_Enums");
const bcrypt_1 = __importDefault(require("bcrypt"));
const seedUsers = async () => {
    const userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
    const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
    const adminRole = await roleRepo.findOne({ where: { name: Role_Enums_1.RoleEnum.ADMIN } });
    if (!adminRole) {
        console.error('❌ Cannot seed users: Admin role not found. Please run seedRoles first.');
        return;
    }
    const existingAdmin = await userRepo.findOne({ where: { role: { id: adminRole.id } } });
    if (!existingAdmin) {
        const hashedPassword = await bcrypt_1.default.hash('Admin123!', 10);
        const admin = userRepo.create({
            username: 'System Admin',
            email: 'admin@clinic.com',
            password: hashedPassword,
            status: 'Active',
            role: adminRole,
        });
        await userRepo.save(admin);
        console.log('✅ Default admin seeded: System Admin');
    }
    else {
        console.log('ℹ️ Admin already exists, skipping user seeding.');
    }
};
exports.seedUsers = seedUsers;
//# sourceMappingURL=userSeeder.js.map