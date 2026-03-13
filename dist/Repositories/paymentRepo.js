"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentRepo = void 0;
const data_source_1 = require("../config/data_source");
const Payment_1 = require("../models/Payment");
exports.paymentRepo = data_source_1.AppDataSource.getRepository(Payment_1.Payment);
//# sourceMappingURL=paymentRepo.js.map