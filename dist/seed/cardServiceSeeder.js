"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedCardServices = void 0;
const data_source_1 = require("../config/data_source");
const Service_1 = require("../models/Service");
const seedCardServices = async () => {
    const serviceRepo = data_source_1.AppDataSource.getRepository(Service_1.Service);
    const cardServices = [
        { name: "Patient Card", price: 100, description: "Initial patient identification card issuance" },
        { name: "Card Renewal", price: 50, description: "Annual renewal of patient identification card" }
    ];
    for (const s of cardServices) {
        const exists = await serviceRepo.findOneBy({ name: s.name });
        if (!exists) {
            const newService = serviceRepo.create(s);
            await serviceRepo.save(newService);
            console.log(`Seeded service: ${s.name}`);
        }
        else {
            console.log(`Service already exists: ${s.name}`);
        }
    }
};
exports.seedCardServices = seedCardServices;
//# sourceMappingURL=cardServiceSeeder.js.map