
import { AppDataSource } from '../config/data_source';
import { User } from '../models/User';
import { Role } from '../models/Role';
import { RoleEnum } from '../enums/Role_Enums';
import bcrypt from 'bcrypt';

export const seedUsers = async () => {
    const userRepo = AppDataSource.getRepository(User);
    const roleRepo = AppDataSource.getRepository(Role);

    const adminRole = await roleRepo.findOne({ where: { name: RoleEnum.ADMIN } });

    if (!adminRole) {
        console.error('❌ Cannot seed users: Admin role not found. Please run seedRoles first.');
        return;
    }

    const existingAdmin = await userRepo.findOne({ where: { role: { id: adminRole.id } } });

    if (!existingAdmin) {
        const hashedPassword = await bcrypt.hash('Admin123!', 10);
        const admin = userRepo.create({
            username: 'System Admin',
            email: 'admin@clinic.com',
            password: hashedPassword,
            status: 'Active',
            role: adminRole,
        });

        await userRepo.save(admin);
        console.log('✅ Default admin seeded: System Admin');
    } else {
        console.log('ℹ️ Admin already exists, skipping user seeding.');
    }
};
