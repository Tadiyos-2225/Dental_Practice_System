import { Request, Response } from "express";
import { AppDataSource } from "../config/data_source";
import { Payment } from "../models/Payment";
import { Patient } from "../models/Patient";
import { RequestedService } from "../models/RequestedService";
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

      const services = await requestedServiceRepo.find({
        where,
        relations: ["patient", "baseService"],
      });

      let reports = services.map((service) => {
        const serviceCost = Number(service.baseService?.price || 0);
        const discount = Number(service.discount ?? 0);
        const amountPaid = Number(service.paid_balance ?? 0);
        const remainingBalance = Number(service.due_balance ?? serviceCost - discount - amountPaid);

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
          paymentStatus: service.payment_status || "Unpaid",
          createdAt: service.createdAt,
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

      const [services, total] = await requestedServiceRepo.findAndCount({
        relations: ["patient", "baseService"],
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
          paymentStatus: service.payment_status || "Unpaid",
          createdAt: service.createdAt,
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

      const services = await requestedServiceRepo.find({
        relations: ["patient", "baseService"],
        where:
          startDate || endDate
            ? { createdAt: Between(new Date(startDate as string), new Date(endDate as string)) }
            : {},
      });

      let reports = services.map((service) => {
        const serviceCost = Number(service.baseService?.price || 0);
        const discount = Number(service.discount ?? 0);
        const amountPaid = Number(service.paid_balance ?? 0);
        const remainingBalance = Number(service.due_balance ?? serviceCost - discount - amountPaid);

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
          paymentStatus: service.payment_status || "Unpaid",
          createdAt: service.createdAt,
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