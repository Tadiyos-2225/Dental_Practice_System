"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedRoles = void 0;
// src/seeds/roleSeeder.ts
const data_source_1 = require("../config/data_source");
const Role_1 = require("../models/Role");
const Role_Enums_1 = require("../enums/Role_Enums");
const seedRoles = async () => {
    const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
    const roles = Object.values(Role_Enums_1.RoleEnum);
    for (const role_name_enum of roles) {
        const exists = await roleRepo.findOne({ where: { name: role_name_enum } });
        if (!exists) {
            const newRole = roleRepo.create({ name: role_name_enum });
            await roleRepo.save(newRole);
            console.log(`✅ Inserted role: ${role_name_enum}`);
        }
    }
};
exports.seedRoles = seedRoles;
//# sourceMappingURL=roleSeeder.js.map