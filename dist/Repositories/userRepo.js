"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.userRepo = void 0;
const data_source_1 = require("../config/data_source");
const User_1 = require("../models/User");
exports.userRepo = data_source_1.AppDataSource.getRepository(User_1.User);
//# sourceMappingURL=userRepo.js.map