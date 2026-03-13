"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestedServiceRepo = void 0;
const data_source_1 = require("../config/data_source");
const RequestedService_1 = require("../models/RequestedService");
exports.requestedServiceRepo = data_source_1.AppDataSource.getRepository(RequestedService_1.RequestedService);
//# sourceMappingURL=requestedServiceRepo.js.map