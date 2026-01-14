import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Payment } from "../models/Payment";
import { Patient } from "../models/Patient";
import { Service } from "../models/Service";
import { Between, Like } from "typeorm";
import { Parser as Json2csvParser } from "json2csv";

const paymentRepo = AppDataSource.getRepository(Payment);
const patientRepo = AppDataSource.getRepository(Patient);
const serviceRepo = AppDataSource.getRepository(Service);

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

      if (patientName) where.patient = { firstName: Like(`%${patientName}%`) };
      if (cardNumber) where.patient = { cardNumber: Like(`%${cardNumber}%`) };
      if (serviceName) where.service = { name: Like(`%${serviceName}%`) };

      const payments = await paymentRepo.find({
        where,
        relations: ["patient", "service"],
      });

      let reports = payments.map((payment) => {
        const serviceCost = payment.service?.price || 0;
        const amountPaid = Number(payment.amountPaid ?? 0);
        const remainingBalance = serviceCost - amountPaid;

        return {
          id: payment.id,
          cardNumber: payment.patient?.cardNumber || "N/A",
          patientName: payment.patient
            ? `${payment.patient.firstName} ${payment.patient.lastName}`
            : "N/A",
          serviceName: payment.service?.name || "N/A",
          serviceCost,
          amountPaid,
          remainingBalance,
          paymentStatus: remainingBalance > 0 ? "Partial" : "Paid",
          createdAt: payment.createdAt
            ? new Date(payment.createdAt).toLocaleDateString("en-GB") // dd/mm/yyyy
            : "",
        };
      });

      if (paymentStatus) {
        reports = reports.filter((r) => r.paymentStatus === paymentStatus);
      }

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
        relations: ["patient", "service"],
        where: startDate || endDate ? { createdAt: dateFilter } : {},
        skip,
        take: limit,
        order: { createdAt: "DESC" },
      });

      let reports = payments.map((payment) => {
        const serviceCost = payment.service?.price || 0;
        const amountPaid = Number(payment.amountPaid ?? 0);
        const remainingBalance = serviceCost - amountPaid;

        return {
          id: payment.id,
          cardNumber: payment.patient?.cardNumber || "N/A",
          patientName: payment.patient
            ? `${payment.patient.firstName} ${payment.patient.lastName}`
            : "N/A",
          serviceName: payment.service?.name || "N/A",
          serviceCost,
          amountPaid,
          remainingBalance,
          paymentStatus: remainingBalance > 0 ? "Partial" : "Paid",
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

  // ------------------ Get Report by ID ------------------
  static async getReportById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const payment = await paymentRepo.findOne({
        where: { id },
        relations: ["patient", "service"],
      });

      if (!payment) return res.status(404).json({ message: "Report not found" });

      const serviceCost = payment.service?.price || 0;
      const amountPaid = Number(payment.amountPaid ?? 0);
      const remainingBalance = serviceCost - amountPaid;

      const report = {
        id: payment.id,
        cardNumber: payment.patient?.cardNumber || "N/A",
        patientName: payment.patient
          ? `${payment.patient.firstName} ${payment.patient.lastName}`
          : "N/A",
        serviceName: payment.service?.name || "N/A",
        serviceCost,
        amountPaid,
        remainingBalance,
        paymentStatus: remainingBalance > 0 ? "Partial" : "Paid",
        createdAt: new Date(payment.createdAt).toLocaleDateString("en-GB"),
      };

      return res.status(200).json({ data: report });
    } catch (error) {
      console.error("Error fetching report:", error);
      return res.status(500).json({ message: "Internal server error" });
    }
  }

  // ------------------ Export Reports ------------------
  static async exportReports(req: Request, res: Response) {
    try {
      const { patientName, serviceName, paymentStatus, startDate, endDate } = req.query;

      const payments = await paymentRepo.find({
        relations: ["patient", "service"],
        where:
          startDate || endDate
            ? { createdAt: Between(new Date(startDate as string), new Date(endDate as string)) }
            : {},
      });

      let reports = payments.map((payment) => {
        const serviceCost = payment.service?.price || 0;
        const amountPaid = Number(payment.amountPaid ?? 0);
        const remainingBalance = serviceCost - amountPaid;

        return {
          cardNumber: payment.patient?.cardNumber || "N/A",
          patientName: payment.patient
            ? `${payment.patient.firstName} ${payment.patient.lastName}`
            : "N/A",
          serviceName: payment.service?.name || "N/A",
          serviceCost,
          amountPaid,
          remainingBalance,
          paymentStatus: remainingBalance > 0 ? "Partial" : "Paid",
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
        const revenue = payments.reduce((acc, p) => acc + Number(p.amountPaid || 0), 0);
        data.push({ month: start.toLocaleString("default", { month: "short" }), revenue });
      }

      res.json(data);
    } catch (err) {
      console.error(err);
      res.status(500).json({ message: "Internal server error" });
    }
  }
}
