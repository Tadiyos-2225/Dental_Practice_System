import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Role } from "../models/Role";
import { RoleEnum } from "../enums/Role_Enums";

const roleRepo = AppDataSource.getRepository(Role);

export class RoleController {
  async getRoles(req: Request, res: Response) {
    try {
      // Ensure roles exist in DB (sync from enum)
      const existingRoles = await roleRepo.find();
      if (existingRoles.length === 0) {
        const rolesToInsert = Object.values(RoleEnum).map((roleName) =>
          roleRepo.create({ name: roleName })
        );
        await roleRepo.save(rolesToInsert);
      }

      const roles = await roleRepo.find();
      return res.status(200).json(roles);
    } catch (error) {
      console.error("Error fetching roles:", error);
      return res.status(500).json({ message: "Error fetching roles" });
    }
  }
  
}
