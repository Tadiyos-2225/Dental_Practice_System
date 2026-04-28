"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const data_source_1 = require("../config/data_source");
const ProcedureCode_1 = require("../models/ProcedureCode");
const procedures = [
    { code: "D0120", category: "Diagnostic", description: "Periodic oral evaluation - established patient" },
    { code: "D0140", category: "Diagnostic", description: "Limited oral evaluation - problem focused" },
    { code: "D0150", category: "Diagnostic", description: "Comprehensive oral evaluation - new or established patient" },
    { code: "D0210", category: "Radiographic", description: "Intraoral - complete series of radiographic images" },
    { code: "D0220", category: "Radiographic", description: "Intraoral - periapical first radiographic image" },
    { code: "D0274", category: "Radiographic", description: "Bitewings - four radiographic images" },
    { code: "D1110", category: "Preventive", description: "Prophylaxis - adult" },
    { code: "D1120", category: "Preventive", description: "Prophylaxis - child" },
    { code: "D1351", category: "Preventive", description: "Sealant - per tooth" },
    { code: "D2140", category: "Restorative", description: "Amalgam - one surface, primary or permanent" },
    { code: "D2330", category: "Restorative", description: "Resin-based composite - one surface, anterior" },
    { code: "D2391", category: "Restorative", description: "Resin-based composite - one surface, posterior" },
    { code: "D2750", category: "Restorative", description: "Crown - porcelain fused to high noble metal" },
    { code: "D3310", category: "Endodontic", description: "Endodontic therapy, anterior tooth" },
    { code: "D3330", category: "Endodontic", description: "Endodontic therapy, molar tooth" },
    { code: "D4341", category: "Periodontal", description: "Periodontal scaling and root planing - four or more teeth per quadrant" },
    { code: "D5110", category: "Prosthodontic", description: "Complete denture - maxillary" },
    { code: "D6010", category: "Implant", description: "Surgical placement of implant body: endosteal implant" },
    { code: "D7140", category: "Oral Surgery", description: "Extraction, erupted tooth or exposed root" },
    { code: "D7210", category: "Oral Surgery", description: "Extraction, erupted tooth requiring removal of bone" },
    { code: "D9110", category: "Adjunctive", description: "Palliative (emergency) treatment of dental pain" }
];
async function seed() {
    try {
        await data_source_1.AppDataSource.initialize();
        console.log("Database initialized for seeding...");
        const repo = data_source_1.AppDataSource.getRepository(ProcedureCode_1.ProcedureCode);
        for (const proc of procedures) {
            const exists = await repo.findOneBy({ code: proc.code });
            if (!exists) {
                await repo.save(repo.create(proc));
                console.log(`Seeded: ${proc.code} - ${proc.description}`);
            }
        }
        console.log("✅ Procedure codes seeding complete.");
        process.exit(0);
    }
    catch (error) {
        console.error("❌ Seeding failed:", error);
        process.exit(1);
    }
}
seed();
//# sourceMappingURL=procedureSeeds.js.map