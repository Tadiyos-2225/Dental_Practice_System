"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDashboardStats = void 0;
const typeorm_1 = require("typeorm");
const Appointment_1 = require("../models/Appointment");
const Payment_1 = require("../models/Payment");
const Labresult_1 = require("../models/Labresult");
const Patient_1 = require("../models/Patient");
// Helper to get role from request (assumes req.user is set by auth middleware)
function getUserRole(req) {
    return req.user?.role || "";
}
const getDashboardStats = async (req, res) => {
    try {
        const role = getUserRole(req);
        const userId = req.user?.id;
        // Appointments today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(today.getDate() + 1);
        const appointmentWhere = { appointmentDate: (0, typeorm_1.Between)(today, tomorrow) };
        if (role === "dentist" && userId) {
            appointmentWhere.doctorUser = { id: userId };
        }
        const appointmentsToday = await (0, typeorm_1.getRepository)(Appointment_1.Appointment).count({ where: appointmentWhere });
        // Pending bills — sum remainingBalance > 0
        const paymentWhere = {};
        if (role === "dentist" && userId) {
            paymentWhere.patient = { assignedDoctor: { id: userId } };
        }
        const pendingPayments = await (0, typeorm_1.getRepository)(Payment_1.Payment).find({ where: paymentWhere });
        const pendingBillsList = pendingPayments.filter(p => Number(p.remainingBalance) > 0);
        const pendingBills = pendingBillsList.length;
        const pendingBillsTotal = pendingBillsList.reduce((sum, p) => sum + Number(p.remainingBalance), 0);
        // Lab results
        const labWhere = {};
        if (role === "dentist" && userId) {
            labWhere.labUser = { id: userId };
        }
        const pendingLabResults = await (0, typeorm_1.getRepository)(Labresult_1.LabResult).count({
            where: { ...labWhere, isViewedByDoctor: false }
        });
        const completedLabResults = await (0, typeorm_1.getRepository)(Labresult_1.LabResult).count({
            where: { ...labWhere, isViewedByDoctor: true }
        });
        // Patient alerts (allergies)
        const patientsWithAllergies = await (0, typeorm_1.getRepository)(Patient_1.Patient).find({
            where: { allergies: (0, typeorm_1.Not)((0, typeorm_1.IsNull)()) },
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
    }
    catch (err) {
        res.status(500).json({ error: "Failed to fetch dashboard stats", details: err.message });
    }
};
exports.getDashboardStats = getDashboardStats;
//# sourceMappingURL=dashboardController.js.map