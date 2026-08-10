"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.BillingController = void 0;
const data_source_1 = require("../config/data_source");
const Payment_1 = require("../models/Payment");
const RequestedService_1 = require("../models/RequestedService");
const Patient_1 = require("../models/Patient");
const paymentRepo = data_source_1.AppDataSource.getRepository(Payment_1.Payment);
const requestedServiceRepo = data_source_1.AppDataSource.getRepository(RequestedService_1.RequestedService);
const patientRepo = data_source_1.AppDataSource.getRepository(Patient_1.Patient);
class BillingController {
    // 1. GET PATIENT STATEMENT
    static async getPatientStatement(req, res) {
        try {
            const { patientId } = req.params;
            const services = await requestedServiceRepo.find({
                where: { patient: { id: patientId } },
                relations: ["baseService", "payments"],
                order: { createdAt: "DESC" }
            });
            const totalBilled = services.reduce((sum, s) => sum + Number(s.due_balance || 0), 0);
            const totalPaid = services.reduce((sum, s) => sum + Number(s.paid_balance || 0), 0);
            const outstanding = totalBilled - totalPaid;
            return res.json({
                services,
                summary: {
                    totalBilled,
                    totalPaid,
                    outstanding
                }
            });
        }
        catch (error) {
            console.error("Error fetching statement:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
    // 2. RECORD PARTIAL PAYMENT
    static async recordPayment(req, res) {
        try {
            const { requestedServiceId, amountPaid, method, bankName, quantity } = req.body;
            const service = await requestedServiceRepo.findOne({
                where: { id: requestedServiceId },
                relations: ["patient"]
            });
            if (!service)
                return res.status(404).json({ message: "Requested service not found" });
            const amount = Number(amountPaid);
            const qty = Number(quantity) || Number(service.quantity) || 1;
            const unitPrice = Number(service.baseService?.price || service.due_balance || 0);
            const serviceCost = unitPrice * qty;
            // Update quantity if provided
            if (quantity !== undefined) {
                service.quantity = qty;
            }
            const newPaidBalance = Number(service.paid_balance) + amount;
            const remaining = serviceCost - newPaidBalance;
            // Create payment record
            const payment = paymentRepo.create({
                patient: service.patient,
                requestedService: service,
                amountPaid: amount,
                serviceCost,
                remainingBalance: Math.max(remaining, 0),
                method: method || "Cash",
                bankName: bankName || undefined
            });
            await paymentRepo.save(payment);
            // Update service balance
            service.paid_balance = newPaidBalance;
            service.payment_status = remaining <= 0 ? "Paid" : "Partial";
            service.due_balance = Math.max(serviceCost - newPaidBalance, 0);
            await requestedServiceRepo.save(service);
            return res.json({
                message: "Payment recorded successfully",
                payment
            });
        }
        catch (error) {
            console.error("Error recording payment:", error);
            return res.status(500).json({ message: "Internal server error" });
        }
    }
}
exports.BillingController = BillingController;
//# sourceMappingURL=billingController.js.map