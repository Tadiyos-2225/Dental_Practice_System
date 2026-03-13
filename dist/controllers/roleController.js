"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.RoleController = void 0;
const data_source_1 = require("../config/data_source");
const Role_1 = require("../models/Role");
const Role_Enums_1 = require("../enums/Role_Enums");
const roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
const seedRoles = async () => {
    const roles = Object.values(Role_Enums_1.RoleEnum);
    for (const role_name_enum of roles) {
        const exists = await roleRepo.findOne({ where: { name: role_name_enum } });
        if (!exists) {
            const newRole = roleRepo.create({ name: role_name_enum });
            await roleRepo.save(newRole);
        }
    }
};
class RoleController {
    async getRoles(req, res) {
        try {
            await seedRoles(); // Ensure roles are seeded
            const roles = await roleRepo.find();
            return res.status(200).json(roles);
        }
        catch (error) {
            console.error("Error fetching roles:", error);
            return res.status(500).json({ message: "Error fetching roles" });
        }
    }
}
exports.RoleController = RoleController;
//# sourceMappingURL=roleController.js.map