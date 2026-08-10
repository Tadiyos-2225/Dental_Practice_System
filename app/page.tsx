"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { BASE_API_URL, authFetch } from "@/lib/api";
import { motion, AnimatePresence } from "framer-motion";
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip as ReTooltip,
  ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell,
} from "recharts";
import {
  Users as UsersIcon, Calendar, CreditCard, PlusCircle, Stethoscope,
  UserCog, LayoutDashboard, TrendingUp, Clock, AlertTriangle,
  FlaskConical, Activity, ChevronRight, Banknote, Loader2,
  ArrowUpRight, ArrowDownRight, CalendarCheck, HeartPulse,
} from "lucide-react";

/* ================================================================== */
/*  TYPES                                                               */
/* ================================================================== */
interface Patient {
  id: string;
  createdAt: string;
  assignedDoctor?: { id: string };
  status?: string;
}
interface Appointment {
  id: number;
  patient: { firstName: string; lastName: string };
  service: { name: string };
  appointmentDate: string;
  status: string;
  checkInStatus?: string;
}
interface Doctor { id: string; username?: string; }
interface Payment {
  id: string;
  amountPaid: number;
  remainingBalance: number;
  createdAt: string;
  method: string;
}

/* ================================================================== */
/*  ANIMATED STAT CARD                                                  */
/* ================================================================== */
interface StatCardProps {
  title: string;
  value: number | string;
  icon: React.ReactNode;
  gradient: string;
  trend?: { value: number; positive: boolean };
  delay?: number;
}

function StatCard({ title, value, icon, gradient, trend, delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: -4, boxShadow: "0 20px 40px rgba(0,0,0,0.08)" }}
      className="relative overflow-hidden bg-white rounded-2xl border border-gray-100 p-6 shadow-sm cursor-default group"
    >
      {/* Gradient accent bar */}
      <div className={`absolute top-0 left-0 right-0 h-1 ${gradient}`} />

      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em]">{title}</p>
          <p className="text-3xl font-extrabold text-gray-900 tracking-tight">{value}</p>
          {trend && (
            <div className={`flex items-center gap-1 text-[11px] font-bold ${trend.positive ? "text-emerald-500" : "text-rose-500"}`}>
              {trend.positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}
              <span>{trend.value}% from yesterday</span>
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${gradient} text-white shadow-lg group-hover:scale-110 transition-transform duration-300`}>
          {icon}
        </div>
      </div>
    </motion.div>
  );
}

/* ================================================================== */
/*  QUICK ACTION BUTTON                                                 */
/* ================================================================== */
function QuickAction({ href, icon, label, gradient }: { href: string; icon: React.ReactNode; label: string; gradient: string }) {
  return (
    <Link href={href}>
      <motion.div
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.97 }}
        className={`flex items-center gap-3 ${gradient} text-white px-5 py-3 rounded-xl text-sm font-bold shadow-sm transition-all`}
      >
        {icon}
        {label}
      </motion.div>
    </Link>
  );
}

/* ================================================================== */
/*  CHART COLORS                                                        */
/* ================================================================== */
const CHART_COLORS = {
  primary: "#DE183B",
  secondary: "#333D51",
  success: "#10B981",
  warning: "#F59E0B",
  info: "#6366F1",
};

const PIE_COLORS = ["#DE183B", "#10B981", "#F59E0B", "#6366F1", "#8B5CF6"];

/* ================================================================== */
/*  MAIN DASHBOARD PAGE                                                 */
/* ================================================================== */
export default function DashboardPage() {
  const [patientsToday, setPatientsToday] = useState(0);
  const [totalPatients, setTotalPatients] = useState(0);
  const [appointmentsToday, setAppointmentsToday] = useState(0);
  const [doctorsCount, setDoctorsCount] = useState(0);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [providerMode, setProviderMode] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [pendingBillsCount, setPendingBillsCount] = useState(0);
  const [totalRevenue, setTotalRevenue] = useState(0);
  const [pendingLabCount, setPendingLabCount] = useState(0);

  // LOAD USER
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      if (parsedUser.role === "doctor") setProviderMode(true);
    }
  }, []);

  // FETCH DASHBOARD DATA
  useEffect(() => {
    const loadDashboard = async () => {
      if (!user) return;
      try {
        setLoading(true);
        const [patientsRes, todayAppointmentsRes, appointmentsRes, doctorsRes, paymentsRes] =
          await Promise.all([
            authFetch(`${BASE_API_URL}/patients`),
            authFetch(`${BASE_API_URL}/appointments/today`),
            authFetch(`${BASE_API_URL}/appointments`),
            authFetch(`${BASE_API_URL}/users/doctors`),
            authFetch(`${BASE_API_URL}/payments`).catch(() => null),
          ]);

        const patientsData: Patient[] = await patientsRes.json();
        const todayAppointmentsData = await todayAppointmentsRes.json();
        const appointmentsData: Appointment[] = await appointmentsRes.json();
        const doctorsData: Doctor[] = await doctorsRes.json();

        let paymentsData: any = { totalPaid: 0, totalBalance: 0 };
        if (paymentsRes && paymentsRes.ok) {
          paymentsData = await paymentsRes.json();
        }

        const today = new Date().toISOString().split("T")[0];

        let filteredPatients = patientsData;
        let displayAppointments = appointmentsData;

        if (providerMode && user?.role === "doctor") {
          filteredPatients = patientsData.filter(p => p.assignedDoctor?.id === user.id);
          displayAppointments = appointmentsData.filter(a =>
            a.appointmentDate?.startsWith(today) &&
            (a as any).patient?.assignedDoctor?.id === user.id
          );
        } else {
          displayAppointments = appointmentsData.filter(a =>
            a.appointmentDate?.startsWith(today)
          );
        }

        const todayPatientsCount = filteredPatients.filter(p =>
          p.createdAt?.startsWith(today)
        ).length;

        setPatientsToday(todayPatientsCount);
        setTotalPatients(filteredPatients.length);

        if (providerMode && user?.role === "doctor") {
          setAppointmentsToday(displayAppointments.length);
        } else {
          setAppointmentsToday(Number(todayAppointmentsData?.total || 0));
        }

        setDoctorsCount(Array.isArray(doctorsData) ? doctorsData.length : 0);
        setAppointments(displayAppointments);
        setAllAppointments(appointmentsData);

        // Payments & Revenue
        setTotalRevenue(Number(paymentsData.totalPaid || 0));
        setPendingBillsCount(
          Array.isArray(paymentsData)
            ? paymentsData.filter((p: any) => Number(p.remainingBalance) > 0).length
            : 0
        );

        // Lab results count (pending)
        try {
          const labRes = await authFetch(`${BASE_API_URL}/lab`);
          if (labRes.ok) {
            const labData = await labRes.json();
            const pending = Array.isArray(labData)
              ? labData.filter((l: any) => l.request?.status !== "Completed" && !l.result).length
              : 0;
            setPendingLabCount(pending);
          }
        } catch { /* lab endpoint may not exist for all roles */ }

      } catch (err) {
        toast.error("Dashboard data failed to sync.");
        setPatientsToday(0);
        setAppointmentsToday(0);
        setDoctorsCount(0);
        setAppointments([]);
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [providerMode, user]);

  /* ── DERIVED CHART DATA ── */

  // Weekly appointments trend (last 7 days)
  const weeklyAppointmentData = useMemo(() => {
    const days: { name: string; appointments: number; completed: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      const dayName = d.toLocaleDateString("en-US", { weekday: "short" });
      const dayAppointments = allAppointments.filter(a => a.appointmentDate?.startsWith(dateStr));
      const completed = dayAppointments.filter(a => a.status === "Completed").length;
      days.push({ name: dayName, appointments: dayAppointments.length, completed });
    }
    return days;
  }, [allAppointments]);

  // Appointment status distribution
  const statusDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    allAppointments.forEach(a => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [allAppointments]);

  const roleName = user?.role?.name || user?.role || "";
  const isAdmin = ["Admin", "Super_admin"].includes(roleName);
  const isDoctor = roleName === "Doctor" || roleName === "doctor";
  const isCashier = roleName === "Cashier";
  const isReception = roleName === "Reception";
  const isPharmacist = roleName === "Pharmacist";

  const greetingName = user?.username || user?.name || "User";
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good Morning" : hour < 17 ? "Good Afternoon" : "Good Evening";

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[60vh]">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="relative">
            <div className="w-16 h-16 border-4 border-gray-200 rounded-full" />
            <div className="absolute inset-0 w-16 h-16 border-4 border-t-[#DE183B] rounded-full animate-spin" />
          </div>
          <p className="text-sm font-bold text-gray-400 uppercase tracking-widest">Loading Dashboard</p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="space-y-8 pb-8">

      {/* ── HEADER ─────────────────────────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div className="space-y-1">
          <h1 className="text-2xl font-extrabold text-gray-900 flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-[#DE183B] to-[#FF6B6B] rounded-xl text-white shadow-lg shadow-[#DE183B]/20">
              <LayoutDashboard size={22} />
            </div>
            {greeting}, {greetingName}
          </h1>
          <p className="text-sm text-gray-400 font-medium ml-[52px]">
            Here&apos;s your clinic overview for today
          </p>
          {isDoctor && (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => setProviderMode(!providerMode)}
              className={`ml-[52px] flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all w-fit mt-2 ${providerMode
                  ? "bg-gradient-to-r from-[#DE183B] to-[#FF6B6B] text-white shadow-lg shadow-[#DE183B]/20"
                  : "bg-gray-100 text-gray-400 hover:bg-gray-200"
                }`}
            >
              <UsersIcon size={12} />
              {providerMode ? "Provider Mode: Active" : "View Clinic-Wide Stats"}
            </motion.button>
          )}
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          {!isDoctor && (
            <QuickAction
              href="/patients/new"
              icon={<PlusCircle size={18} />}
              label="Register Patient"
              gradient="bg-gradient-to-r from-[#DE183B] to-[#FF6B6B]"
            />
          )}
          {(isAdmin || isReception || isDoctor) && (<QuickAction
            href="/appointments"
            icon={<Calendar size={18} />}
            label="Book Appointment"
            gradient="bg-gradient-to-r from-emerald-500 to-emerald-600"
          />)}
          {(isAdmin || isCashier) && (
            <QuickAction
              href="/payments"
              icon={<CreditCard size={18} />}
              label="Record Payment"
              gradient="bg-gradient-to-r from-gray-700 to-gray-900"
            />
          )}
        </div>
      </motion.div>

      {/* ── STAT CARDS ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Patients Today"
          value={patientsToday}
          icon={<UsersIcon size={22} />}
          gradient="bg-gradient-to-r from-[#DE183B] to-[#FF6B6B]"
          delay={0}
        />
        <StatCard
          title="Appointments Today"
          value={appointmentsToday}
          icon={<CalendarCheck size={22} />}
          gradient="bg-gradient-to-r from-emerald-500 to-emerald-600"
          delay={0.1}
        />
        <StatCard
          title="Doctors On Duty"
          value={doctorsCount}
          icon={<Stethoscope size={22} />}
          gradient="bg-gradient-to-r from-indigo-500 to-indigo-600"
          delay={0.2}
        />
        <StatCard
          title={isAdmin ? "Total Revenue" : "Total Patients"}
          value={isAdmin ? `${totalRevenue.toLocaleString()} Birr` : totalPatients}
          icon={isAdmin ? <Banknote size={22} /> : <HeartPulse size={22} />}
          gradient="bg-gradient-to-r from-amber-500 to-orange-500"
          delay={0.3}
        />
      </div>

      {/* ── SECONDARY STAT CHIPS (Admin only) ──────────────────── */}
      {isAdmin && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="flex flex-wrap gap-3"
        >
          <Link href="/payments" className="flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-4 py-2.5 shadow-sm hover:shadow-md transition-all group">
            <div className="p-1.5 rounded-lg bg-rose-50 text-rose-500 group-hover:bg-rose-500 group-hover:text-white transition-colors">
              <AlertTriangle size={14} />
            </div>
            <span className="text-sm font-bold text-gray-700">{pendingBillsCount}</span>
            <span className="text-xs text-gray-400 font-medium">Pending Bills</span>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
          </Link>
          <Link href="/lab" className="flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-4 py-2.5 shadow-sm hover:shadow-md transition-all group">
            <div className="p-1.5 rounded-lg bg-purple-50 text-purple-500 group-hover:bg-purple-500 group-hover:text-white transition-colors">
              <FlaskConical size={14} />
            </div>
            <span className="text-sm font-bold text-gray-700">{pendingLabCount}</span>
            <span className="text-xs text-gray-400 font-medium">Pending Lab Results</span>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
          </Link>
          <Link href="/patients" className="flex items-center gap-2 bg-white border border-gray-100 rounded-xl px-4 py-2.5 shadow-sm hover:shadow-md transition-all group">
            <div className="p-1.5 rounded-lg bg-blue-50 text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors">
              <UsersIcon size={14} />
            </div>
            <span className="text-sm font-bold text-gray-700">{totalPatients}</span>
            <span className="text-xs text-gray-400 font-medium">Total Patients</span>
            <ChevronRight size={14} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
          </Link>
        </motion.div>
      )}

      {/* ── CHARTS ROW ─────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Weekly Appointments Trend – Area Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-6"
        >
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-indigo-600 rounded-xl text-white shadow-sm">
                <TrendingUp size={16} />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-tight">Weekly Appointments</h3>
                <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">Last 7 days trend</p>
              </div>
            </div>
            <div className="flex items-center gap-4 text-[10px] font-bold uppercase tracking-widest">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#DE183B]" /> Total
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Completed
              </span>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <AreaChart data={weeklyAppointmentData}>
              <defs>
                <linearGradient id="gradPrimary" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.primary} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={CHART_COLORS.primary} stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradSuccess" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={CHART_COLORS.success} stopOpacity={0.3} />
                  <stop offset="100%" stopColor={CHART_COLORS.success} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fontWeight: 700, fill: "#9CA3AF" }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fontWeight: 700, fill: "#9CA3AF" }} axisLine={false} tickLine={false} allowDecimals={false} />
              <ReTooltip
                contentStyle={{ borderRadius: 16, border: "1px solid #f3f4f6", fontWeight: 700, fontSize: 12 }}
              />
              <Area type="monotone" dataKey="appointments" stroke={CHART_COLORS.primary} fill="url(#gradPrimary)" strokeWidth={2.5} dot={{ r: 4, fill: CHART_COLORS.primary }} />
              <Area type="monotone" dataKey="completed" stroke={CHART_COLORS.success} fill="url(#gradSuccess)" strokeWidth={2.5} dot={{ r: 4, fill: CHART_COLORS.success }} />
            </AreaChart>
          </ResponsiveContainer>
        </motion.div>

        {/* Appointment Status – Pie Chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6, duration: 0.5 }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6"
        >
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-gradient-to-br from-violet-500 to-purple-600 rounded-xl text-white shadow-sm">
              <Activity size={16} />
            </div>
            <div>
              <h3 className="text-sm font-extrabold text-gray-900 uppercase tracking-tight">Status Breakdown</h3>
              <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">All appointments</p>
            </div>
          </div>
          {statusDistribution.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={180}>
                <PieChart>
                  <Pie
                    data={statusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                    stroke="none"
                  >
                    {statusDistribution.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <ReTooltip contentStyle={{ borderRadius: 12, fontWeight: 700, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex flex-wrap gap-2 mt-3 justify-center">
                {statusDistribution.map((entry, idx) => (
                  <span key={entry.name} className="flex items-center gap-1.5 text-[10px] font-bold text-gray-500">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }} />
                    {entry.name} ({entry.value})
                  </span>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-[180px] text-gray-300">
              <Activity size={32} />
              <p className="text-xs font-bold mt-2">No data yet</p>
            </div>
          )}
        </motion.div>
      </div>

      {/* ── TODAY'S APPOINTMENTS TABLE ──────────────────────────── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.5 }}
        className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
      >
        <div className="flex items-center justify-between p-6 border-b border-gray-50">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-emerald-600 rounded-xl text-white shadow-sm">
              <Calendar size={16} />
            </div>
            <div>
              <h2 className="text-sm font-extrabold text-gray-900 uppercase tracking-tight">
                {providerMode ? "My Appointments Today" : "Today's Appointments"}
              </h2>
              <p className="text-[10px] text-gray-400 font-bold tracking-widest uppercase">
                {appointments.length} appointment{appointments.length !== 1 ? "s" : ""} scheduled
              </p>
            </div>
            {providerMode && (
              <span className="bg-[#DE183B]/5 text-[#DE183B] text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-lg">
                Personalized
              </span>
            )}
          </div>
          <Link
            href="/appointments"
            className="flex items-center gap-1.5 text-xs font-bold text-[#DE183B] uppercase tracking-widest hover:opacity-80 transition-opacity"
          >
            View all <ChevronRight size={14} />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-gray-900 text-white">
              <tr>
                <th className="p-4 font-bold text-[11px] uppercase tracking-wider">Patient</th>
                <th className="p-4 font-bold text-[11px] uppercase tracking-wider">Service</th>
                <th className="p-4 font-bold text-[11px] uppercase tracking-wider">Time</th>
                <th className="p-4 font-bold text-[11px] uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody>
              {appointments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-12">
                    <div className="flex flex-col items-center gap-3 text-gray-300">
                      <Calendar size={36} />
                      <p className="text-sm font-bold">No appointments today</p>
                      <Link href="/appointments" className="text-xs font-bold text-[#DE183B] hover:underline">
                        Schedule one now →
                      </Link>
                    </div>
                  </td>
                </tr>
              ) : (
                appointments.slice(0, 8).map((appt, i) => (
                  <motion.tr
                    key={appt.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.05 * i }}
                    className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors group"
                  >
                    <td className="p-4 font-bold text-gray-900">
                      {appt.patient?.firstName} {appt.patient?.lastName}
                    </td>
                    <td className="p-4 text-gray-500 font-medium">{appt.service?.name ?? "General Visit"}</td>
                    <td className="p-4 text-gray-400 font-medium">
                      <span className="flex items-center gap-1.5">
                        <Clock size={13} />
                        {new Date(appt.appointmentDate).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${appt.status === "Completed"
                            ? "bg-emerald-50 text-emerald-600"
                            : appt.status === "Cancelled"
                              ? "bg-rose-50 text-rose-500"
                              : appt.status === "Scheduled"
                                ? "bg-blue-50 text-blue-600"
                                : "bg-amber-50 text-amber-600"
                          }`}
                      >
                        {appt.status}
                      </span>
                    </td>
                  </motion.tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
