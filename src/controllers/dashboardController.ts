import { Request, Response } from "express";
import { getRepository, Between, Not, IsNull } from "typeorm";
import { Appointment } from "../models/Appointment";
import { Payment } from "../models/Payment";
import { LabResult } from "../models/Labresult";
import { Patient } from "../models/Patient";
import { User } from "../models/User";

// Helper to get role from request (assumes req.user is set by auth middleware)
function getUserRole(req: Request): string {
  return (req as any).user?.role || "";
}

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    const role = getUserRole(req);
    const userId = (req as any).user?.id;

    // Appointments today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(today.getDate() + 1);

    const appointmentWhere: any = { appointmentDate: Between(today, tomorrow) };
    if (role === "dentist" && userId) {
      appointmentWhere.doctorUser = { id: userId };
    }
    const appointmentsToday = await getRepository(Appointment).count({ where: appointmentWhere });

    // Pending bills — sum remainingBalance > 0
    const paymentWhere: any = {};
    if (role === "dentist" && userId) {
      paymentWhere.patient = { assignedDoctor: { id: userId } };
    }
    const pendingPayments = await getRepository(Payment).find({ where: paymentWhere });
    const pendingBillsList = pendingPayments.filter(p => Number(p.remainingBalance) > 0);
    const pendingBills = pendingBillsList.length;
    const pendingBillsTotal = pendingBillsList.reduce((sum, p) => sum + Number(p.remainingBalance), 0);

    // Lab results
    const labWhere: any = {};
    if (role === "dentist" && userId) {
      labWhere.labUser = { id: userId };
    }
    const pendingLabResults = await getRepository(LabResult).count({
      where: { ...labWhere, isViewedByDoctor: false }
    });
    const completedLabResults = await getRepository(LabResult).count({
      where: { ...labWhere, isViewedByDoctor: true }
    });

    // Patient alerts (allergies)
    const patientsWithAllergies = await getRepository(Patient).find({
      where: { allergies: Not(IsNull()) },
      select: ["id", "firstName", "lastName", "allergies"]
    });
    const alerts = patientsWithAllergies
      .filter(p => p.allergies && p.allergies.length > 0)
      .map(p => ({
        patientId: p.id,
        name: `${p.firstName} ${p.lastName}`,
        alert: `Allergies: ${(p.allergies || []).join(", ")}`
      }));

    res.json({
      appointmentsToday,
      pendingBills,
      pendingBillsTotal: pendingBillsTotal || 0,
      pendingLabResults,
      completedLabResults,
      patientAlerts: alerts
    });
  } catch (err: any) {
    res.status(500).json({ error: "Failed to fetch dashboard stats", details: err.message });
  }
};