
import { AppDataSource } from './src/config/data_source';
import { User } from './src/models/User';
import { Role } from './src/models/Role';
import { seedRoles } from './src/seed/roleSeeder';
import { seedUsers } from './src/seed/userSeeder';

async function verifyAndSeed() {
    try {
        await AppDataSource.initialize();
        console.log('✅ DB Connected');

        console.log('--- Seeding ---');
        await seedRoles();
        await seedUsers();

        console.log('--- Verification ---');
        const roleRepo = AppDataSource.getRepository(Role);
        const userRepo = AppDataSource.getRepository(User);

        const roles = await roleRepo.find();
        console.log('Available Roles:', roles.map(r => ({ id: r.id, name: r.name })));

        const users = await userRepo.find({ relations: ['role'] });
        console.log('All Users Found:', users.length);
        users.forEach(u => {
            console.log(`- User: ${u.username}, Role: ${u.role?.name}, Status: ${u.status}`);
        });

        const doctors = users.filter(u => u.role?.name === 'Doctor');
        console.log('Doctors found:', doctors.length);

        if (doctors.length > 0) {
            console.log('✅ VERIFICATION SUCCESSFUL: Doctors are present in the database.');
        } else {
            console.error('❌ VERIFICATION FAILED: No doctors found.');
        }

        await AppDataSource.destroy();
    } catch (err) {
        console.error('❌ Error:', err);
    }
}

verifyAndSeed();
