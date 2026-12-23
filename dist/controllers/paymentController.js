"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaymentController = void 0;
const data_source_1 = require("../config/data_source");
const Payment_1 = require("../models/Payment");
const Patient_1 = require("../models/Patient");
const Service_1 = require("../models/Service");
const RequestedService_1 = require("../models/RequestedService");
const typeorm_1 = require("typeorm");
const auditLogger_1 = require("../utils/auditLogger");
const paymentRepo = data_source_1.AppDataSource.getRepository(Payment_1.Payment);
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
const serviceRepo = data_source_1.AppDataSource.getRepository(Service_1.Service);
const requestedServiceRepo = data_source_1.AppDataSource.getRepository(RequestedService_1.RequestedService);
class PaymentController {
    /** 🧾 Create a new payment and update remaining balance */
    static async create(req, res) {
        try {
            const { patientId, requestedServiceId, serviceId, amountPaid, method, bankName, ftNumber, discount, companyName, note, quantity } = req.body;
            if (!patientId || (!requestedServiceId && !serviceId) || !amountPaid) {
                return res.status(400).json({ message: "Missing required fields" });
            }
            if (method === "Bank" && (!bankName || !ftNumber)) {
                return res.status(400).json({ message: "Bank Name and FT Number are required for Bank payments" });
            }
            if (method === "Credit" && !companyName) {
                return res.status(400).json({ message: "Company Name is required for Credit payments" });
            }
            const patient = await patientRepo.findOne({ where: { id: patientId } });
            let requestedService = null;
            if (requestedServiceId) {
                requestedService = await requestedServiceRepo.findOne({
                    where: { id: requestedServiceId },
                    relations: ["baseService"],
                });
            }
            else if (serviceId && patientId) {
                const baseService = await serviceRepo.findOne({ where: { id: serviceId } });
                if (!baseService)
                    return res.status(404).json({ message: "Base service not found" });
                requestedService = await requestedServiceRepo.findOne({
                    where: { patient: { id: patientId }, baseService: { id: serviceId }, status: "Pending" },
                    relations: ["baseService"]
                });
                const qty = Number(quantity) || 1;
                if (!requestedService) {
                    requestedService = requestedServiceRepo.create({
                        patient: { id: patientId },
                        baseService,
                        payment_status: "Unpaid",
                        status: "Pending",
                        due_balance: Number(baseService.price) * qty,
                        paid_balance: 0,
                        quantity: qty
                    });
                    await requestedServiceRepo.save(requestedService);
                    requestedService = await requestedServiceRepo.findOne({
                        where: { id: requestedService.id },
                        relations: ["baseService"]
                    });
                }
                else {
                    // If existing, update quantity if needed
                    if (quantity !== undefined) {
                        requestedService.quantity = Number(quantity);
                        const currentCost = Number(requestedService.baseService.price) * requestedService.quantity;
                        requestedService.due_balance = currentCost - Number(requestedService.discount);
                        await requestedServiceRepo.save(requestedService);
                    }
                }
            }
            if (!patient || !requestedService) {
                return res.status(404).json({ message: "Patient or requested service not found" });
            }
            // 🏷️ Apply discount to the RequestedService if provided
            if (discount !== undefined && discount !== null) {
                const discountAmount = Number(discount);
                if (!isNaN(discountAmount) && discountAmount >= 0) {
                    requestedService.discount = discountAmount;
                    await requestedServiceRepo.save(requestedService);
                }
            }
            const serviceCost = Number(requestedService.baseService.price) * Number(requestedService.quantity);
            const amount = Number(amountPaid);
            // 🧮 Calculate remaining balance for this specific payment record
            const previousPayments = await paymentRepo.find({
                where: { requestedService: { id: requestedService.id } },
            });
            const totalPreviouslyPaid = previousPayments.reduce((sum, p) => sum + Number(p.amountPaid), 0);
            const discountAmount = Number(requestedService.discount || 0);
            const remainingBalanceAfterThis = Math.max((serviceCost - discountAmount) - (totalPreviouslyPaid + amount), 0);
            const newPayment = paymentRepo.create({
                patient,
                requestedService,
                amountPaid: amount,
                serviceCost,
                remainingBalance: remainingBalanceAfterThis,
                method: method || "Cash",
                bankName: bankName || null,
                ftNumber: ftNumber || null,
                companyName: companyName || null,
                note: note || null,
            });
            await paymentRepo.save(newPayment);
            // 🔄 Sync RequestedService status and totals
            await PaymentController.syncRequestedService(requestedService.id);
            await auditLogger_1.AuditLogger.log(req, "CREATE_PAYMENT", "PAYMENTS", { paymentId: newPayment.id, amount, patientId: patient.id });
            // 💳 Handle Card Issuance/Renewal logic
            const serviceName = requestedService.baseService.name.toLowerCase();
            if (serviceName.includes("patient card") || serviceName.includes("card renewal")) {
                try {
                    const currentDate = patient.serviceEndDate && new Date(patient.serviceEndDate) > new Date()
                        ? new Date(patient.serviceEndDate)
                        : new Date();
                    const newEndDate = new Date(currentDate);
                    newEndDate.setFullYear(newEndDate.getFullYear() + 1);
                    patient.serviceEndDate = newEndDate;
                    patient.status = "Active";
                    await patientRepo.save(patient);
                }
                catch (cardErr) {
                    console.error("Failed to update patient card/status after payment:", cardErr);
                }
            }
            const totalRemainingBalance = await PaymentController.getPatientTotalBalance(patientId);
            return res.status(201).json({
                message: "Payment created successfully",
                payment: newPayment,
                totalRemainingBalance,
                totalRemainingBalanceForPatient: totalRemainingBalance,
                serviceEndDate: patient.serviceEndDate ? patient.serviceEndDate.toISOString() : null
            });
        }
        catch (error) {
            console.error("Create payment error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 💳 Create split payment across multiple methods for a single invoice */
    static async createSplit(req, res) {
        try {
            const { patientId, requestedServiceId, serviceId, splits, discount, quantity } = req.body;
            if (!patientId || (!requestedServiceId && !serviceId) || !splits || !Array.isArray(splits) || splits.length === 0) {
                return res.status(400).json({ message: "Missing required fields" });
            }
            const patient = await patientRepo.findOne({ where: { id: patientId } });
            let requestedService = null;
            if (requestedServiceId) {
                requestedService = await requestedServiceRepo.findOne({
                    where: { id: requestedServiceId },
                    relations: ["baseService"],
                });
            }
            else if (serviceId && patientId) {
                const baseService = await serviceRepo.findOne({ where: { id: serviceId } });
                if (!baseService)
                    return res.status(404).json({ message: "Base service not found" });
                requestedService = await requestedServiceRepo.findOne({
                    where: { patient: { id: patientId }, baseService: { id: serviceId }, status: "Pending" },
                    relations: ["baseService"]
                });
                const qty = Number(quantity) || 1;
                if (!requestedService) {
                    requestedService = requestedServiceRepo.create({
                        patient: { id: patientId },
                        baseService,
                        payment_status: "Unpaid",
                        status: "Pending",
                        due_balance: Number(baseService.price) * qty,
                        paid_balance: 0,
                        quantity: qty
                    });
                    await requestedServiceRepo.save(requestedService);
                    requestedService = await requestedServiceRepo.findOne({
                        where: { id: requestedService.id },
                        relations: ["baseService"]
                    });
                }
                else {
                    if (quantity !== undefined) {
                        requestedService.quantity = Number(quantity);
                        const currentCost = Number(requestedService.baseService.price) * requestedService.quantity;
                        requestedService.due_balance = currentCost - Number(requestedService.discount);
                        await requestedServiceRepo.save(requestedService);
                    }
                }
            }
            if (!patient || !requestedService) {
                return res.status(404).json({ message: "Patient or requested service not found" });
            }
            if (discount !== undefined && discount !== null) {
                const discountAmount = Number(discount);
                if (!isNaN(discountAmount) && discountAmount >= 0) {
                    requestedService.discount = discountAmount;
                    await requestedServiceRepo.save(requestedService);
                }
            }
            const serviceCost = Number(requestedService.baseService.price) * Number(requestedService.quantity);
            const previousPayments = await paymentRepo.find({
                where: { requestedService: { id: requestedService.id } },
            });
            const totalPreviouslyPaid = previousPayments.reduce((sum, p) => sum + Number(p.amountPaid), 0);
            const discountAmount = Number(requestedService.discount || 0);
            const createdPayments = [];
            let runningPaid = totalPreviouslyPaid;
            for (const split of splits) {
                const amount = Number(split.amountPaid);
                if (!amount || amount <= 0) {
                    return res.status(400).json({ message: "Each split payment must have a positive amount" });
                }
                const remainingBalanceAfterThis = Math.max((serviceCost - discountAmount) - (runningPaid + amount), 0);
                const newPayment = paymentRepo.create({
                    patient,
                    requestedService,
                    amountPaid: amount,
                    serviceCost,
                    remainingBalance: remainingBalanceAfterThis,
                    method: split.method || "Cash",
                    bankName: split.bankName || null,
                    ftNumber: split.ftNumber || null,
                    companyName: split.companyName || null,
                    note: split.note || null,
                });
                await paymentRepo.save(newPayment);
                createdPayments.push(newPayment);
                runningPaid += amount;
            }
            await PaymentController.syncRequestedService(requestedService.id);
            await auditLogger_1.AuditLogger.log(req, "CREATE_SPLIT_PAYMENT", "PAYMENTS", { paymentIds: createdPayments.map(p => p.id), patientId: patient.id });
            const serviceName = requestedService.baseService.name.toLowerCase();
            if (serviceName.includes("patient card") || serviceName.includes("card renewal")) {
                try {
                    const currentDate = patient.serviceEndDate && new Date(patient.serviceEndDate) > new Date()
                        ? new Date(patient.serviceEndDate)
                        : new Date();
                    const newEndDate = new Date(currentDate);
                    newEndDate.setFullYear(newEndDate.getFullYear() + 1);
                    patient.serviceEndDate = newEndDate;
                    patient.status = "Active";
                    await patientRepo.save(patient);
                }
                catch (cardErr) {
                    console.error("Failed to update patient card/status after split payment:", cardErr);
                }
            }
            const totalRemainingBalance = await PaymentController.getPatientTotalBalance(patientId);
            return res.status(201).json({
                message: "Split payment created successfully",
                payments: createdPayments,
                totalRemainingBalance,
                totalRemainingBalanceForPatient: totalRemainingBalance,
                serviceEndDate: patient.serviceEndDate ? patient.serviceEndDate.toISOString() : null
            });
        }
        catch (error) {
            console.error("Create split payment error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 🔄 Centralized method to sync RequestedService balances and status */
    static async syncRequestedService(requestedServiceId) {
        const service = await requestedServiceRepo.findOne({
            where: { id: requestedServiceId },
            relations: ["baseService", "payments"]
        });
        if (!service)
            return;
        // Recovery: If patientId is missing, try to get it from medicalRecord
        if (!service.patientId && service.medicalRecord) {
            const record = await data_source_1.AppDataSource.getRepository("MedicalRecord").findOne({
                where: { id: service.medicalRecord.id },
                relations: ["patient"]
            });
            if (record?.patient?.id) {
                service.patient = record.patient;
                service.patientId = record.patient.id;
            }
        }
        const totalPaid = (service.payments || []).reduce((sum, p) => sum + Number(p.amountPaid), 0);
        const cost = Number(service.baseService?.price || 0);
        const quantity = Number(service.quantity || 1);
        const discount = Number(service.discount || 0);
        const totalDue = (cost * quantity) - discount;
        const due = Math.max(totalDue - totalPaid, 0);
        service.paid_balance = totalPaid;
        service.due_balance = due;
        if (totalDue <= 0 || totalPaid >= totalDue) {
            service.payment_status = "Paid";
        }
        else if (totalPaid > 0) {
            service.payment_status = "Partial";
        }
        else {
            service.payment_status = "Unpaid";
        }
        await requestedServiceRepo.save(service);
    }
    /** 💰 Total balance for a given patient */
    static async getPatientTotalBalance(patientId) {
        const services = await requestedServiceRepo.find({ where: { patient: { id: patientId } } });
        return services.reduce((sum, s) => sum + Number(s.due_balance || 0), 0);
    }
    /** 🔄 Re-sync all requested services (Maintenance) */
    static async reSyncAll(req, res) {
        try {
            const services = await requestedServiceRepo.find({ select: ["id"] });
            for (const service of services) {
                await PaymentController.syncRequestedService(service.id);
            }
            return res.json({ message: `Successfully synced ${services.length} services` });
        }
        catch (error) {
            console.error("Re-sync all error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 📊 Get all payments or totals summary */
    static async getAllOrTotals(req, res) {
        try {
            const { totals } = req.query;
            if (totals === "true") {
                const [totalPaid, totalBalance] = await Promise.all([
                    paymentRepo
                        .createQueryBuilder("payment")
                        .select("SUM(payment.amountPaid)", "totalPaid")
                        .getRawOne(),
                    requestedServiceRepo
                        .createQueryBuilder("rs")
                        .select("SUM(rs.due_balance)", "totalBalance")
                        .getRawOne(),
                ]);
                return res.json({
                    totalPaid: Number(totalPaid?.totalPaid || 0),
                    totalBalance: Number(totalBalance?.totalBalance || 0),
                });
            }
            const payments = await paymentRepo.find({
                relations: ["patient", "requestedService", "requestedService.baseService", "requestedService.payments"],
                order: { createdAt: "DESC" },
            });
            return res.json(payments);
        }
        catch (error) {
            console.error("Fetch payments error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 🔍 Search by patient name or ID */
    static async searchPaymentsByPatient(req, res) {
        try {
            const { query } = req.query;
            if (!query)
                return res.status(400).json({ message: "Search query required" });
            const payments = await paymentRepo
                .createQueryBuilder("payment")
                .leftJoinAndSelect("payment.patient", "patient")
                .leftJoinAndSelect("payment.requestedService", "requestedService")
                .leftJoinAndSelect("requestedService.baseService", "baseService")
                .leftJoinAndSelect("requestedService.payments", "servicePayments")
                .where("LOWER(patient.firstName) LIKE LOWER(:q)", { q: `%${query}%` })
                .orWhere("LOWER(patient.lastName) LIKE LOWER(:q)", { q: `%${query}%` })
                .orWhere("CAST(patient.cardNumber AS TEXT) LIKE :q", { q: `%${query}%` })
                .orWhere("CAST(patient.phoneNumber AS TEXT) LIKE :q", { q: `%${query}%` })
                .getMany();
            return res.json(payments);
        }
        catch (error) {
            console.error("Search payments error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 📄 Get single payment by ID */
    static async getById(req, res) {
        try {
            const { id } = req.params;
            const payment = await paymentRepo.findOne({
                where: { id },
                relations: ["patient", "requestedService", "requestedService.baseService"],
            });
            if (!payment)
                return res.status(404).json({ message: "Payment not found" });
            return res.json(payment);
        }
        catch (error) {
            console.error("Get payment by ID error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** 📆 Filter by date or requestedService */
    static async filterPayments(req, res) {
        try {
            const { startDate, endDate, requestedServiceId } = req.query;
            const where = {};
            if (startDate && endDate) {
                where.createdAt = (0, typeorm_1.Between)(new Date(startDate), new Date(endDate));
            }
            if (requestedServiceId) {
                where.requestedService = { id: requestedServiceId };
            }
            const payments = await paymentRepo.find({
                where,
                relations: ["patient", "requestedService", "requestedService.baseService"],
                order: { createdAt: "DESC" },
            });
            return res.json(payments);
        }
        catch (error) {
            console.error("Filter payments error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** ✏️ Update payment and recalculate balances */
    static async update(req, res) {
        try {
            const { id } = req.params;
            const { amountPaid, method, bankName, ftNumber, companyName, note } = req.body;
            const payment = await paymentRepo.findOne({
                where: { id },
                relations: ["requestedService", "requestedService.baseService", "patient"],
            });
            if (!payment)
                return res.status(404).json({ message: "Payment not found" });
            const newMethod = method ?? payment.method;
            if (newMethod === "Bank" && !bankName && !payment.bankName && !ftNumber && !payment.ftNumber) {
                return res.status(400).json({ message: "Bank Name and FT Number are required for Bank payments" });
            }
            if (newMethod === "Credit" && !companyName && !payment.companyName) {
                return res.status(400).json({ message: "Company Name is required for Credit payments" });
            }
            if (amountPaid !== undefined) {
                const serviceCost = Number(payment.requestedService.baseService.price);
                payment.amountPaid = Number(amountPaid);
                // Recalculate remaining balance for this payment record
                const previousPayments = await paymentRepo.find({
                    where: {
                        requestedService: { id: payment.requestedService.id },
                        id: (0, typeorm_1.Not)(id),
                    },
                });
                const totalPreviouslyPaid = previousPayments.reduce((sum, p) => sum + Number(p.amountPaid), 0);
                const discountAmount = Number(payment.requestedService.discount || 0);
                payment.remainingBalance = Math.max((serviceCost - discountAmount) - (totalPreviouslyPaid + payment.amountPaid), 0);
            }
            // Update other fields if provided
            if (method !== undefined)
                payment.method = method;
            if (bankName !== undefined)
                payment.bankName = bankName;
            if (ftNumber !== undefined)
                payment.ftNumber = ftNumber;
            if (companyName !== undefined)
                payment.companyName = companyName;
            if (note !== undefined)
                payment.note = note;
            await paymentRepo.save(payment);
            // 🔄 Sync RequestedService status and totals if amount changed
            if (amountPaid !== undefined) {
                await PaymentController.syncRequestedService(payment.requestedService.id);
            }
            const totalRemainingBalance = await PaymentController.getPatientTotalBalance(payment.patient.id);
            return res.json({
                message: "Payment updated successfully",
                payment,
                totalRemainingBalance,
            });
        }
        catch (error) {
            console.error("Update payment error:", error);
            return res.status(500).json({ message: "Server error" });
        }
    }
    /** ❌ Delete payment */
    static async delete(req, res) {
        try {
            const { id } = req.params;
            const payment = await paymentRepo.findOne({
                where: { id },
                relations: ["patient", "requestedService"],
            });
            if (!payment)
                return res.status(404).json({ message: "Payment not found" });
            const requestedServiceId = payment.requestedService?.id;
            const patientId = payment.patient.id;
            await paymentRepo.remove(payment);
            // 🔄 Sync RequestedService status and totals
            if (requestedServiceId) {
                await PaymentController.syncRequestedService(requestedServiceId);
            }
            const totalRemainingBalance = await PaymentController.getPatientTotalBalance(patientId);
            return res.json({
                message: "Payment deleted successfully",
                totalRemainingBalance,
            });
        }
        catch (error) {
            console.error("Delete payment error:", error);
            let errorMessage = "Failed to delete payment";
            if (error.code === '23503') {
                errorMessage = "Payment cannot be deleted because it has associated records";
            }
            else if (error.message) {
                errorMessage = `Failed to delete payment: ${error.message}`;
            }
            return res.status(500).json({
                message: errorMessage,
                error: error.message || "Server error"
            });
        }
    }
}
exports.PaymentController = PaymentController;
//# sourceMappingURL=paymentController.js.map