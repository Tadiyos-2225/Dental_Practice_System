import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Payment } from "../models/Payment";
import { Patient } from "../models/Patient";
import { RequestedService } from "../models/RequestedService ";
import { Between, Like } from "typeorm";
import { Parser as Json2csvParser } from "json2csv";

const paymentRepo = AppDataSource.getRepository(Payment);
const patientRepo = AppDataSource.getRepository(Patient);
const requestedServiceRepo = AppDataSource.getRepository(RequestedService);

export class ReportController {
  // ------------------ Generate Report ------------------
  static async generateReport(req: Request, res: Response) {
    try {
      const { type } = req.params;
      const { patientName, cardNumber, serviceName, paymentStatus } = req.query;
      const now = new Date();
      let startDate: Date;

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

      const where: any = { createdAt: Between(startDate, now) };

      const payments = await paymentRepo.find({
        where,
        relations: ["patient", "requestedService", "requestedService.baseService"],
      });

      let reports = payments.map((payment) => {
        const serviceCost = payment.requestedService?.baseService?.price || 0;
        const discount = Number(payment.requestedService?.discount ?? 0);
        const amountPaid = Number(payment.requestedService?.paid_balance ?? 0);
        const remainingBalance = Number(payment.requestedService?.due_balance ?? serviceCost - discount - amountPaid);

        return {
          id: payment.id,
          cardNumber: payment.patient?.cardNumber || "N/A",
          patientName: payment.patient
            ? `${payment.patient.firstName} ${payment.patient.lastName}`
            : "N/A",
          serviceName: payment.requestedService?.baseService?.name || "N/A",
          serviceCost,
          discount,
          amountPaid,
          remainingBalance,
          paymentStatus: payment.requestedService?.payment_status || "Pending",
          createdAt: payment.createdAt
            ? new Date(payment.createdAt).toLocaleDateString("en-GB")
            : "",
        };
      });

      if (patientName)
        reports = reports.filter((r) =>
          r.patientName.toLowerCase().includes((patientName as string).toLowerCase())
        );
      if (cardNumber)
        reports = reports.filter((r) =>
          r.cardNumber.toLowerCase().includes((cardNumber as string).toLowerCase())
        );
      if (serviceName)
        reports = reports.filter((r) =>
          r.serviceName.toLowerCase().includes((serviceName as string).toLowerCase())
        );
      if (paymentStatus) reports = reports.filter((r) => r.paymentStatus === paymentStatus);

      return res.status(200).json({ data: reports });
    } catch (error) {
      console.error("Error generating report:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ------------------ Get Reports (Paginated) ------------------
  static async getReports(req: Request, res: Response) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const skip = (page - 1) * limit;
      const { patientName, serviceName, paymentStatus, startDate, endDate } = req.query;

      let dateFilter: any = {};
      if (startDate || endDate) {
        dateFilter = Between(
          startDate ? new Date(startDate as string) : new Date(0),
          endDate ? new Date(endDate as string) : new Date()
        );
      }

      const [payments, total] = await paymentRepo.findAndCount({
        relations: ["patient", "requestedService", "requestedService.baseService"],
        where: startDate || endDate ? { createdAt: dateFilter } : {},
        skip,
        take: limit,
        order: { createdAt: "DESC" },
      });

      let reports = payments.map((payment) => {
        const serviceCost = payment.requestedService?.baseService?.price || 0;
        const discount = Number(payment.requestedService?.discount ?? 0);
        const amountPaid = Number(payment.requestedService?.paid_balance ?? 0);
        const remainingBalance = Number(payment.requestedService?.due_balance ?? serviceCost - discount - amountPaid);

        return {
          id: payment.id,
          cardNumber: payment.patient?.cardNumber || "N/A",
          patientName: payment.patient
            ? `${payment.patient.firstName} ${payment.patient.lastName}`
            : "N/A",
          serviceName: payment.requestedService?.baseService?.name || "N/A",
          serviceCost,
          discount,
          amountPaid,
          remainingBalance,
          paymentStatus: payment.requestedService?.payment_status || "Pending",
          createdAt: new Date(payment.createdAt).toLocaleDateString("en-GB"),
        };
      });

      if (patientName)
        reports = reports.filter((r) =>
          r.patientName.toLowerCase().includes((patientName as string).toLowerCase())
        );
      if (serviceName)
        reports = reports.filter((r) =>
          r.serviceName.toLowerCase().includes((serviceName as string).toLowerCase())
        );
      if (paymentStatus) reports = reports.filter((r) => r.paymentStatus === paymentStatus);

      return res.status(200).json({
        data: reports,
        meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
      });
    } catch (error) {
      console.error("Error fetching reports:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ------------------ Export Reports ------------------
  static async exportReports(req: Request, res: Response) {
    try {
      const { patientName, serviceName, paymentStatus, startDate, endDate } = req.query;

      const payments = await paymentRepo.find({
        relations: ["patient", "requestedService", "requestedService.baseService"],
        where:
          startDate || endDate
            ? { createdAt: Between(new Date(startDate as string), new Date(endDate as string)) }
            : {},
      });

      let reports = payments.map((payment) => {
        const serviceCost = payment.requestedService?.baseService?.price || 0;
        const discount = Number(payment.requestedService?.discount ?? 0);
        const amountPaid = Number(payment.requestedService?.paid_balance ?? 0);
        const remainingBalance = Number(payment.requestedService?.due_balance ?? serviceCost - discount - amountPaid);

        return {
          cardNumber: payment.patient?.cardNumber || "N/A",
          patientName: payment.patient
            ? `${payment.patient.firstName} ${payment.patient.lastName}`
            : "N/A",
          serviceName: payment.requestedService?.baseService?.name || "N/A",
          serviceCost,
          discount,
          amountPaid,
          remainingBalance,
          paymentStatus: payment.requestedService?.payment_status || "Pending",
          createdAt: new Date(payment.createdAt).toLocaleDateString("en-GB"),
        };
      });

      if (patientName)
        reports = reports.filter((r) =>
          r.patientName.toLowerCase().includes((patientName as string).toLowerCase())
        );
      if (serviceName)
        reports = reports.filter((r) =>
          r.serviceName.toLowerCase().includes((serviceName as string).toLowerCase())
        );
      if (paymentStatus) reports = reports.filter((r) => r.paymentStatus === paymentStatus);

      const parser = new Json2csvParser();
      const csv = parser.parse(reports);

      res.header("Content-Type", "text/csv");
      res.attachment("reports.csv");
      res.send(csv);
    } catch (error) {
      console.error("Error exporting reports:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ------------------ Monthly Revenue ------------------
  // ------------------ Monthly Revenue ------------------
static async monthlyRevenue(req: Request, res: Response) {
  try {
    const now = new Date();
    const year = now.getFullYear();
    const data: { month: string; revenue: number }[] = [];

    for (let m = 0; m < 12; m++) {
      const start = new Date(year, m, 1);
      const end = new Date(year, m + 1, 0, 23, 59, 59);

      const payments = await paymentRepo.find({
        where: { createdAt: Between(start, end) },
      });

      // Sum up all payments for the month
      const revenue = payments.reduce((acc, p) => acc + Number(p.amountPaid || 0), 0);

      data.push({
        month: start.toLocaleString("default", { month: "short" }), // e.g. Jan, Feb
        revenue,
      });
    }

    return res.json(data);
  } catch (err) {
    console.error("Error generating monthly revenue:", err);
    return res.status(500).json({ message: "Internal server error" });
  }
}
}