"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReportController = void 0;
const data_source_1 = require("../config/data_source");
const Payment_1 = require("../models/Payment");
const Patient_1 = require("../models/Patient");
const RequestedService_1 = require("../models/RequestedService");
const typeorm_1 = require("typeorm");
const json2csv_1 = require("json2csv");
const paymentRepo = data_source_1.AppDataSource.getRepository(Payment_1.Payment);
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
const requestedServiceRepo = data_source_1.AppDataSource.getRepository(RequestedService_1.RequestedService);
class ReportController {
    // ------------------ Generate Report ------------------
    static async generateReport(req, res) {
        try {
            const { type } = req.params;
            const { patientName, cardNumber, serviceName, paymentStatus } = req.query;
            const now = new Date();
            let startDate;
            switch (type) {
                case "daily":
                    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
                    break;
                case "weekly":
                    const dayOfWeek = now.getDay();
                    const firstDayOfWeek = new Date(now);
                    firstDayOfWeek.setDate(now.getDate() - dayOfWeek);
                    firstDayOfWeek.setHours(0, 0, 0, 0);
                    startDate = firstDayOfWeek;
                    break;
                case "monthly":
                    startDate = new Date(now.getFullYear(), now.getMonth(), 1);
                    break;
                default:
                    return res.status(400).json({ message: "Invalid report type" });
            }
            const where = { createdAt: (0, typeorm_1.Between)(startDate, now) };
            const services = await requestedServiceRepo.find({
                where,
                relations: ["patient", "baseService", "payments"],
                order: { createdAt: "DESC" },
            });
            let reports = services.map((service) => {
                const serviceCost = Number(service.baseService?.price || 0);
                const discount = Number(service.discount ?? 0);
                const amountPaid = Number(service.paid_balance ?? 0);
                const remainingBalance = Number(service.due_balance ?? serviceCost - discount - amountPaid);
                // Extract unique payment methods
                const methods = Array.from(new Set((service.payments || []).map(p => p.method))).filter(Boolean);
                const method = methods.length > 0 ? methods.join(", ") : "—";
                // Extract bank names and ft numbers from payments
                const bankNames = Array.from(new Set((service.payments || []).map(p => p.bankName).filter(Boolean)));
                const ftNumbers = Array.from(new Set((service.payments || []).map(p => p.ftNumber).filter(Boolean)));
                const companyNames = Array.from(new Set((service.payments || []).map(p => p.companyName).filter(Boolean)));
                const notes = Array.from(new Set((service.payments || []).map(p => p.note).filter(Boolean)));
                let cashPaid = 0;
                let bankPaid = 0;
                let creditPaid = 0;
                (service.payments || []).forEach(p => {
                    if (p.method === 'Cash')
                        cashPaid += Number(p.amountPaid || 0);
                    else if (p.method === 'Bank')
                        bankPaid += Number(p.amountPaid || 0);
                    else if (p.method === 'Credit')
                        creditPaid += Number(p.amountPaid || 0);
                });
                return {
                    id: service.id,
                    cardNumber: service.patient?.cardNumber || "N/A",
                    patientName: service.patient
                        ? `${service.patient.firstName} ${service.patient.lastName}`
                        : "N/A",
                    serviceName: service.baseService?.name || "N/A",
                    serviceCost,
                    discount,
                    amountPaid,
                    remainingBalance,
                    method,
                    bankName: bankNames.length > 0 ? bankNames.join(", ") : null,
                    ftNumber: ftNumbers.length > 0 ? ftNumbers.join(", ") : null,
                    companyName: companyNames.length > 0 ? companyNames.join(", ") : null,
                    note: notes.length > 0 ? notes.join(", ") : null,
                    cashPaid,
                    bankPaid,
                    creditPaid,
                    paymentStatus: service.payment_status || "Unpaid",
                    createdAt: service.updatedAt,
                };
            });
            if (patientName)
                reports = reports.filter((r) => r.patientName.toLowerCase().includes(patientName.toLowerCase()));
            if (cardNumber)
                reports = reports.filter((r) => r.cardNumber.toLowerCase().includes(cardNumber.toLowerCase()));
            if (serviceName)
                reports = reports.filter((r) => r.serviceName.toLowerCase().includes(serviceName.toLowerCase()));
            if (paymentStatus)
                reports = reports.filter((r) => r.paymentStatus === paymentStatus);
            return res.status(200).json({ data: reports });
        }
        catch (error) {
            console.error("Error generating report:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    // ------------------ Get Reports (Paginated) ------------------
    static async getReports(req, res) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const skip = (page - 1) * limit;
            const { patientName, serviceName, paymentStatus, startDate, endDate } = req.query;
            let dateFilter = {};
            if (startDate || endDate) {
                dateFilter = (0, typeorm_1.Between)(startDate ? new Date(startDate) : new Date(0), endDate ? new Date(endDate) : new Date());
            }
            const [services, total] = await requestedServiceRepo.findAndCount({
                relations: ["patient", "baseService", "payments"],
                where: startDate || endDate ? { createdAt: dateFilter } : {},
                skip,
                take: limit,
                order: { createdAt: "DESC" },
            });
            let reports = services.map((service) => {
                const serviceCost = Number(service.baseService?.price || 0);
                const discount = Number(service.discount ?? 0);
                const amountPaid = Number(service.paid_balance ?? 0);
                const remainingBalance = Number(service.due_balance ?? serviceCost - discount - amountPaid);
                // Extract unique payment methods
                const methods = Array.from(new Set((service.payments || []).map(p => p.method))).filter(Boolean);
                const method = methods.length > 0 ? methods.join(", ") : "—";
                // Extract bank names and ft numbers from payments
                const bankNames = Array.from(new Set((service.payments || []).map(p => p.bankName).filter(Boolean)));
                const ftNumbers = Array.from(new Set((service.payments || []).map(p => p.ftNumber).filter(Boolean)));
                const companyNames = Array.from(new Set((service.payments || []).map(p => p.companyName).filter(Boolean)));
                const notes = Array.from(new Set((service.payments || []).map(p => p.note).filter(Boolean)));
                let cashPaid = 0;
                let bankPaid = 0;
                let creditPaid = 0;
                (service.payments || []).forEach(p => {
                    if (p.method === 'Cash')
                        cashPaid += Number(p.amountPaid || 0);
                    else if (p.method === 'Bank')
                        bankPaid += Number(p.amountPaid || 0);
                    else if (p.method === 'Credit')
                        creditPaid += Number(p.amountPaid || 0);
                });
                return {
                    id: service.id,
                    cardNumber: service.patient?.cardNumber || "N/A",
                    patientName: service.patient
                        ? `${service.patient.firstName} ${service.patient.lastName}`
                        : "N/A",
                    serviceName: service.baseService?.name || "N/A",
                    serviceCost,
                    discount,
                    amountPaid,
                    remainingBalance,
                    method,
                    bankName: bankNames.length > 0 ? bankNames.join(", ") : null,
                    ftNumber: ftNumbers.length > 0 ? ftNumbers.join(", ") : null,
                    companyName: companyNames.length > 0 ? companyNames.join(", ") : null,
                    note: notes.length > 0 ? notes.join(", ") : null,
                    cashPaid,
                    bankPaid,
                    creditPaid,
                    paymentStatus: service.payment_status || "Unpaid",
                    createdAt: service.updatedAt,
                };
            });
            if (patientName)
                reports = reports.filter((r) => r.patientName.toLowerCase().includes(patientName.toLowerCase()));
            if (serviceName)
                reports = reports.filter((r) => r.serviceName.toLowerCase().includes(serviceName.toLowerCase()));
            if (paymentStatus)
                reports = reports.filter((r) => r.paymentStatus === paymentStatus);
            return res.status(200).json({
                data: reports,
                meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
            });
        }
        catch (error) {
            console.error("Error fetching reports:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    // ------------------ Export Reports ------------------
    static async exportReports(req, res) {
        try {
            const { patientName, serviceName, paymentStatus, startDate, endDate } = req.query;
            const services = await requestedServiceRepo.find({
                relations: ["patient", "baseService", "payments"],
                where: startDate || endDate
                    ? { createdAt: (0, typeorm_1.Between)(new Date(startDate), new Date(endDate)) }
                    : {},
                order: { createdAt: "DESC" },
            });
            let reports = services.map((service) => {
                const serviceCost = Number(service.baseService?.price || 0);
                const discount = Number(service.discount ?? 0);
                const amountPaid = Number(service.paid_balance ?? 0);
                const remainingBalance = Number(service.due_balance ?? serviceCost - discount - amountPaid);
                // Extract unique payment methods
                const methods = Array.from(new Set((service.payments || []).map(p => p.method))).filter(Boolean);
                const method = methods.length > 0 ? methods.join(", ") : "—";
                // Extract bank names and ft numbers from payments
                const bankNames = Array.from(new Set((service.payments || []).map(p => p.bankName).filter(Boolean)));
                const ftNumbers = Array.from(new Set((service.payments || []).map(p => p.ftNumber).filter(Boolean)));
                let cashPaid = 0;
                let bankPaid = 0;
                let creditPaid = 0;
                (service.payments || []).forEach(p => {
                    if (p.method === 'Cash')
                        cashPaid += Number(p.amountPaid || 0);
                    else if (p.method === 'Bank')
                        bankPaid += Number(p.amountPaid || 0);
                    else if (p.method === 'Credit')
                        creditPaid += Number(p.amountPaid || 0);
                });
                return {
                    cardNumber: service.patient?.cardNumber || "N/A",
                    patientName: service.patient
                        ? `${service.patient.firstName} ${service.patient.lastName}`
                        : "N/A",
                    serviceName: service.baseService?.name || "N/A",
                    serviceCost,
                    discount,
                    amountPaid,
                    remainingBalance,
                    method,
                    bankName: bankNames.length > 0 ? bankNames.join(", ") : null,
                    ftNumber: ftNumbers.length > 0 ? ftNumbers.join(", ") : null,
                    cashPaid,
                    bankPaid,
                    creditPaid,
                    paymentStatus: service.payment_status || "Unpaid",
                    createdAt: service.updatedAt,
                };
            });
            if (patientName)
                reports = reports.filter((r) => r.patientName.toLowerCase().includes(patientName.toLowerCase()));
            if (serviceName)
                reports = reports.filter((r) => r.serviceName.toLowerCase().includes(serviceName.toLowerCase()));
            if (paymentStatus)
                reports = reports.filter((r) => r.paymentStatus === paymentStatus);
            const parser = new json2csv_1.Parser();
            const csv = parser.parse(reports);
            res.header("Content-Type", "text/csv");
            res.attachment("reports.csv");
            res.send(csv);
        }
        catch (error) {
            console.error("Error exporting reports:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    // ------------------ Monthly Revenue ------------------
    // ------------------ Monthly Revenue ------------------
    static async monthlyRevenue(req, res) {
        try {
            const now = new Date();
            const year = now.getFullYear();
            const data = [];
            for (let m = 0; m < 12; m++) {
                const start = new Date(year, m, 1);
                const end = new Date(year, m + 1, 0, 23, 59, 59);
                const payments = await paymentRepo.find({
                    where: { createdAt: (0, typeorm_1.Between)(start, end) },
                });
                // Sum up all payments for the month
                const revenue = payments.reduce((acc, p) => acc + Number(p.amountPaid || 0), 0);
                data.push({
                    month: start.toLocaleString("default", { month: "short" }), // e.g. Jan, Feb
                    revenue,
                });
            }
            return res.json(data);
        }
        catch (err) {
            console.error("Error generating monthly revenue:", err);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    static async paymentSummary(req, res) {
        try {
            const { startDate, endDate, patientId, patientName, cardNumber } = req.query;
            const now = new Date();
            const start = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const end = endDate ? new Date(endDate) : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59);
            const qb = paymentRepo
                .createQueryBuilder("payment")
                .leftJoinAndSelect("payment.patient", "patient")
                .leftJoinAndSelect("payment.requestedService", "requestedService")
                .leftJoinAndSelect("requestedService.baseService", "baseService")
                .where("payment.createdAt BETWEEN :start AND :end", { start, end });
            if (patientId)
                qb.andWhere("patient.id = :pid", { pid: patientId });
            if (patientName)
                qb.andWhere("(LOWER(patient.firstName) LIKE LOWER(:pn) OR LOWER(patient.lastName) LIKE LOWER(:pn))", { pn: `%${patientName}%` });
            if (cardNumber)
                qb.andWhere("CAST(patient.cardNumber AS TEXT) LIKE :cn", { cn: `%${cardNumber}%` });
            const payments = await qb.orderBy("payment.createdAt", "DESC").getMany();
            const dailyMap = {};
            const methodTotals = {};
            let totalPaid = 0;
            for (const p of payments) {
                const key = new Date(p.createdAt).toISOString().slice(0, 10);
                if (!dailyMap[key])
                    dailyMap[key] = { totalPaid: 0, count: 0 };
                dailyMap[key].totalPaid += Number(p.amountPaid || 0);
                dailyMap[key].count += 1;
                const method = p.method || 'Unknown';
                methodTotals[method] = (methodTotals[method] || 0) + Number(p.amountPaid || 0);
                totalPaid += Number(p.amountPaid || 0);
            }
            const daily = Object.keys(dailyMap)
                .sort()
                .map((d) => ({ date: d, totalPaid: dailyMap[d].totalPaid, count: dailyMap[d].count }));
            const methodBreakdown = Object.keys(methodTotals).map(method => ({
                method,
                totalPaid: methodTotals[method]
            }));
            const response = {
                totals: { totalPaid, count: payments.length },
                methodBreakdown,
                daily,
                payments: payments.map((p) => ({
                    id: p.id,
                    patientName: p.patient ? `${p.patient.firstName} ${p.patient.lastName}` : "N/A",
                    serviceName: p.requestedService?.baseService?.name || "N/A",
                    amountPaid: Number(p.amountPaid || 0),
                    method: p.method,
                    bankName: p.bankName || null,
                    ftNumber: p.ftNumber || null,
                    companyName: p.companyName || null,
                    note: p.note || null,
                    createdAt: p.createdAt,
                })),
                meta: { startDate: start.toISOString(), endDate: end.toISOString() },
            };
            return res.json(response);
        }
        catch (err) {
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}
exports.ReportController = ReportController;
//# sourceMappingURL=reportController.js.map