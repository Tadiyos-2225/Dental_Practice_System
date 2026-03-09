import { AppDataSource } from "../config/data_source";
import { Service } from "../models/Service";

export const seedCardServices = async () => {
    const serviceRepo = AppDataSource.getRepository(Service);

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
        } else {
            console.log(`Service already exists: ${s.name}`);
        }
    }
};
