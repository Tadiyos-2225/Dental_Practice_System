"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedProcedureCodes = void 0;
const data_source_1 = require("../config/data_source");
const ProcedureCode_1 = require("../models/ProcedureCode");
const seedProcedureCodes = async () => {
    const repo = data_source_1.AppDataSource.getRepository(ProcedureCode_1.ProcedureCode);
    const codes = [
        { code: "D0120", description: "Periodic Oral Evaluation", defaultPrice: 500, category: "Diagnostic" },
        { code: "D0140", description: "Limited Oral Evaluation", defaultPrice: 600, category: "Diagnostic" },
        { code: "D1110", description: "Prophylaxis - Adult", defaultPrice: 800, category: "Preventive" },
        { code: "D2140", description: "Amalgam - One Surface", defaultPrice: 1200, category: "Restorative" },
        { code: "D2330", description: "Resin-Based Composite - One Surface, Anterior", defaultPrice: 1500, category: "Restorative" },
        { code: "D3310", description: "Endodontic Therapy - Anterior Tooth", defaultPrice: 5000, category: "Endodontic" },
        { code: "D7140", description: "Extraction, Erupted Tooth or Exposed Root", defaultPrice: 1000, category: "Oral Surgery" },
        { code: "D6010", description: "Surgical Placement of Implant Body", defaultPrice: 15000, category: "Implant Services" },
    ];
    for (const c of codes) {
        const existing = await repo.findOneBy({ code: c.code });
        if (!existing) {
            await repo.save(repo.create(c));
        }
    }
    console.log("ADA CDT Procedure Codes seeded.");
};
exports.seedProcedureCodes = seedProcedureCodes;
//# sourceMappingURL=procedureSeeds.js.map