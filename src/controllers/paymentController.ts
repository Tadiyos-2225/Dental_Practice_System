import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Payment } from "../models/Payment";
import { Patient } from "../models/Patient";
import { Service } from "../models/Service";
import { ILike, Between, Not } from "typeorm";

const paymentRepo = AppDataSource.getRepository(Payment);
const patientRepo = AppDataSource.getRepository(Patient);
const serviceRepo = AppDataSource.getRepository(Service);

export class PaymentController {
  /** 🧾 Create a new payment and update remaining balance */
  static async create(req: Request, res: Response) {
    try {
      const { patientId, serviceId, amountPaid } = req.body;

      if (!patientId || !serviceId || !amountPaid)
        return res.status(400).json({ message: "Missing required fields" });

      const patient = await patientRepo.findOne({ where: { id: patientId } });
      const service = await serviceRepo.findOne({ where: { id: serviceId } });

      if (!patient || !service)
        return res.status(404).json({ message: "Patient or service not found" });

      const serviceCost = Number(service.price);
      const amount = Number(amountPaid);

      // 🧮 Sum previous payments for this patient-service
      const previousPayments = await paymentRepo.find({
        where: { patient: { id: patientId }, service: { id: serviceId } },
      });

      const totalPreviouslyPaid = previousPayments.reduce(
        (sum, p) => sum + Number(p.amountPaid),
        0
      );

      const remainingBalance = Math.max(serviceCost - (totalPreviouslyPaid + amount), 0);

      const newPayment = paymentRepo.create({
        patient,
        service,
        amountPaid: amount,
        serviceCost,
        remainingBalance,
      });

      await paymentRepo.save(newPayment);

      const totalRemainingBalance = await PaymentController.getPatientTotalBalance(patientId);

      return res.status(201).json({
        message: "Payment created successfully",
        payment: newPayment,
        totalRemainingBalance,
      });
    } catch (error) {
      console.error("Create payment error:", error);
      return res.status(500).json({ message: "Server error", error });
    }
  }

  /** 💰 Total balance for a given patient */
  static async getPatientTotalBalance(patientId: string) {
    const payments = await paymentRepo.find({
      where: { patient: { id: patientId } },
    });

    return payments.reduce((sum, p) => sum + Number(p.remainingBalance), 0);
  }

  /** 📊 Get all payments or totals summary */
  static async getAllOrTotals(req: Request, res: Response) {
    try {
      const { totals } = req.query;

      if (totals === "true") {
        const [totalPaid, totalBalance] = await Promise.all([
          paymentRepo
            .createQueryBuilder("payment")
            .select("SUM(payment.amountPaid)", "totalPaid")
            .getRawOne(),
          paymentRepo
            .createQueryBuilder("payment")
            .select("SUM(payment.remainingBalance)", "totalBalance")
            .getRawOne(),
        ]);

        return res.json({
          totalPaid: Number(totalPaid?.totalPaid || 0),
          totalBalance: Number(totalBalance?.totalBalance || 0),
        });
      }

      const payments = await paymentRepo.find({
        relations: ["patient", "service"],
        order: { createdAt: "DESC" },
      });

      return res.json(payments);
    } catch (error) {
      console.error("Fetch payments error:", error);
      return res.status(500).json({ message: "Server error", error });
    }
  }

  /** 🔍 Search by patient name or ID */
static async searchPaymentsByPatient(req: Request, res: Response) {
  try {
    const { query } = req.query;
    if (!query) return res.status(400).json({ message: "Search query required" });

    const payments = await paymentRepo
      .createQueryBuilder("payment")
      .leftJoinAndSelect("payment.patient", "patient")
      .leftJoinAndSelect("payment.service", "service")
      .where("LOWER(patient.firstName) LIKE LOWER(:q)", { q: `%${query}%` })
      .orWhere("LOWER(patient.lastName) LIKE LOWER(:q)", { q: `%${query}%` })
      .orWhere("CAST(patient.cardNumber AS TEXT) LIKE :q", { q: `%${query}%` })
      .getMany();

    return res.json(payments);
  } catch (error) {
    console.error("Search payments error:", error);
    return res.status(500).json({ message: "Server error", error });
  }
}

  /** 📄 Get single payment by ID */
  static async getById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const payment = await paymentRepo.findOne({
        where: { id },
        relations: ["patient", "service"],
      });

      if (!payment) return res.status(404).json({ message: "Payment not found" });

      return res.json(payment);
    } catch (error) {
      console.error("Get payment by ID error:", error);
      return res.status(500).json({ message: "Server error", error });
    }
  }

  /** 📆 Filter by date or service */
  static async filterPayments(req: Request, res: Response) {
    try {
      const { startDate, endDate, serviceId } = req.query;
      const where: any = {};

      if (startDate && endDate) {
        where.createdAt = Between(
          new Date(startDate as string),
          new Date(endDate as string)
        );
      }

      if (serviceId) {
        where.service = { id: serviceId };
      }

      const payments = await paymentRepo.find({
        where,
        relations: ["patient", "service"],
        order: { createdAt: "DESC" },
      });

      return res.json(payments);
    } catch (error) {
      console.error("Filter payments error:", error);
      return res.status(500).json({ message: "Server error", error });
    }
  }

  /** ✏️ Update payment and recalculate balances */
  static async update(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { amountPaid } = req.body;

      const payment = await paymentRepo.findOne({
        where: { id },
        relations: ["service", "patient"],
      });

      if (!payment) return res.status(404).json({ message: "Payment not found" });

      const serviceCost = Number(payment.service.price);

      const previousPayments = await paymentRepo.find({
        where: {
          patient: { id: payment.patient.id },
          service: { id: payment.service.id },
          id: Not(id),
        },
      });

      const totalPreviouslyPaid = previousPayments.reduce(
        (sum, p) => sum + Number(p.amountPaid),
        0
      );

      const remainingBalance = Math.max(serviceCost - (totalPreviouslyPaid + Number(amountPaid)), 0);

      payment.amountPaid = Number(amountPaid);
      payment.remainingBalance = remainingBalance;

      await paymentRepo.save(payment);

      const totalRemainingBalance = await PaymentController.getPatientTotalBalance(payment.patient.id);

      return res.json({
        message: "Payment updated successfully",
        payment,
        totalRemainingBalance,
      });
    } catch (error) {
      console.error("Update payment error:", error);
      return res.status(500).json({ message: "Server error", error });
    }
  }

  /** ❌ Delete payment */
  static async delete(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const payment = await paymentRepo.findOne({
        where: { id },
        relations: ["patient"],
      });

      if (!payment) return res.status(404).json({ message: "Payment not found" });

      await paymentRepo.remove(payment);

      const totalRemainingBalance = await PaymentController.getPatientTotalBalance(payment.patient.id);

      return res.json({
        message: "Payment deleted successfully",
        totalRemainingBalance,
      });
    } catch (error) {
      console.error("Delete payment error:", error);
      return res.status(500).json({ message: "Server error", error });
    }
  }
}
