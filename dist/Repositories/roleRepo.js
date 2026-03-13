"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.roleRepo = void 0;
const data_source_1 = require("../config/data_source");
const Role_1 = require("../models/Role");
exports.roleRepo = data_source_1.AppDataSource.getRepository(Role_1.Role);
//# sourceMappingURL=roleRepo.js.map