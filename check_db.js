
const { AppDataSource } = require('./src/config/data_source');
const { User } = require('./src/models/User');
const { Role } = require('./src/models/Role');

async function checkDoctors() {
    try {
        await AppDataSource.initialize();
        console.log('DB Connected');

        const roleRepo = AppDataSource.getRepository(Role);
        const userRepo = AppDataSource.getRepository(User);

        const roles = await roleRepo.find();
        console.log('Available Roles:', roles.map(r => ({ id: r.id, name: r.name })));

        const users = await userRepo.find({ relations: ['role'] });
        console.log('All Users:', users.map(u => ({ id: u.id, username: u.username, role: u.role?.name })));

        const doctors = users.filter(u => u.role?.name === 'Doctor');
        console.log('Doctors found with .filter:', doctors.length);

        await AppDataSource.destroy();
    } catch (err) {
        console.error('Error:', err);
    }
}

checkDoctors();
