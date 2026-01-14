// src/seeds/roleSeeder.ts
import { AppDataSource } from '../config/data_source';
import { Role } from '../models/Role';
import { RoleEnum } from '../enums/Role_Enums';

export const seedRoles = async () => {
  const roleRepo = AppDataSource.getRepository(Role);

  const roles = Object.values(RoleEnum); 

  for (const role_name_enum of roles) {
    const exists = await roleRepo.findOne({ where: { name: role_name_enum } });
    if (!exists) {
      const newRole = roleRepo.create({ name: role_name_enum });
      await roleRepo.save(newRole);
      console.log(`✅ Inserted role: ${role_name_enum}`);
    }
  }
};
