import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Role } from "../models/Role";
import { RoleEnum } from "../enums/Role_Enums";

const roleRepo = AppDataSource.getRepository(Role);

const seedRoles = async () => {
  const roles = Object.values(RoleEnum);
  for (const role_name_enum of roles) {
    const exists = await roleRepo.findOne({ where: { name: role_name_enum } });
    if (!exists) {
      const newRole = roleRepo.create({ name: role_name_enum });
      await roleRepo.save(newRole);
    }
  }
};

export class RoleController {
  async getRoles(req: Request, res: Response) {
    try {
      await seedRoles(); // Ensure roles are seeded
      const roles = await roleRepo.find();
      return res.status(200).json(roles);
    } catch (error) {
      console.error("Error fetching roles:", error);
      return res.status(500).json({ message: "Error fetching roles" });
    }
  }
  
}
