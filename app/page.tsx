"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import api, { BASE_API_URL, authFetch } from "@/lib/api";
import {
  Users as UsersIcon,
  Calendar,
  CreditCard,
  PlusCircle,
  Stethoscope,
  UserCog,
  LayoutDashboard,
} from "lucide-react";

interface Patient {
  id: string;
  createdAt: string;
  assignedDoctor?: {
    id: string;
  };
}

interface Appointment {
  id: number;
  patient: {
    firstName: string;
    lastName: string;
  };
  service: {
    name: string;
  };
  appointmentDate: string;
  status: string;
}

interface Doctor {
  id: string;
}

export default function DashboardPage() {
  const [patientsToday, setPatientsToday] = useState(0);
  const [appointmentsToday, setAppointmentsToday] = useState(0);
  const [doctorsCount, setDoctorsCount] = useState(0);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [providerMode, setProviderMode] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const parsedUser = JSON.parse(savedUser);
      setUser(parsedUser);
      // Default to provider mode if the user is a doctor
      if (parsedUser.role === "doctor") {
        setProviderMode(true);
      }
    }
  }, []);

  useEffect(() => {
    const loadDashboard = async () => {
      if (!user) return; // Prevent fetching if user is not logged in

      try {
        setLoading(true);

        const [patientsRes, todayAppointmentsRes, appointmentsRes, doctorsRes] =
          await Promise.all([
            authFetch(`${BASE_API_URL}/patients`),
            authFetch(`${BASE_API_URL}/appointments/today`),
            authFetch(`${BASE_API_URL}/appointments`),
            authFetch(`${BASE_API_URL}/users/doctors`),
          ]);

        const patientsData: Patient[] = await patientsRes.json();
        const todayAppointmentsData = await todayAppointmentsRes.json();
        const appointmentsData: Appointment[] = await appointmentsRes.json();
        const doctorsData: Doctor[] = await doctorsRes.json();

        const today = new Date().toISOString().split("T")[0];

        // ✅ Filter data if provider mode is active and user is a doctor
        let filteredPatients = patientsData;
        let displayAppointments = appointmentsData;

        if (providerMode && user?.role === "doctor") {
          filteredPatients = patientsData.filter(p => p.assignedDoctor?.id === user.id);
          // For today's list, we'll filter the full appointments list by date and doctor
          displayAppointments = appointmentsData.filter(a =>
            a.appointmentDate?.startsWith(today) &&
            (a as any).patient?.assignedDoctor?.id === user.id
          );
        } else {
          // Normal mode: only filter by date for the list
          displayAppointments = appointmentsData.filter(a =>
            a.appointmentDate?.startsWith(today)
          );
        }

        // ✅ Calculate Stats
        const todayPatientsCount = filteredPatients.filter((p) =>
          p.createdAt?.startsWith(today)
        ).length;

        setPatientsToday(todayPatientsCount);

        // If in provider mode, appointmentsToday should reflect the doctor's count
        if (providerMode && user?.role === "doctor") {
          setAppointmentsToday(displayAppointments.length);
        } else {
          setAppointmentsToday(Number(todayAppointmentsData?.total || 0));
        }

        setDoctorsCount(Array.isArray(doctorsData) ? doctorsData.length : 0);
        setAppointments(displayAppointments);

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

  return (
    <div className="p-6 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark">
            <LayoutDashboard className="text-brand-blue" size={28} /> Dashboard Overview
          </h1>
          {user?.role === "doctor" && (
            <button
              onClick={() => setProviderMode(!providerMode)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all w-fit ${providerMode
                ? "bg-blue text-white shadow-lg shadow-blue/20 scale-105 border border-blue"
                : "bg-white text-gray-400 border border-gray-100 hover:border-gray-200"
                }`}
            >
              <UsersIcon size={12} />
              {providerMode ? "Provider Mode: Active" : "View Clinic-Wide Stats"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-3 bg-white p-2 rounded-xl shadow-sm border border-gray-100">
          <Link
            href="/patients/new"
            className="flex items-center gap-2 bg-blue text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
          >
            <PlusCircle size={18} /> Register Patient
          </Link>

          <Link
            href="/appointments/new"
            className="flex items-center gap-2 bg-green text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
          >
            <Calendar size={18} /> Book Appointment
          </Link>

          <Link
            href="/payments"
            className="flex items-center gap-2 bg-white text-black px-4 py-2 rounded-lg text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
          >
            <CreditCard size={18} /> Record Payment
          </Link>

          <Link
            href="/services"
            className="flex items-center gap-2 bg-dark text-white px-4 py-2 rounded-lg text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
          >
            <Stethoscope size={18} /> Add Service
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <StatCard
          title="Patients Today"
          value={patientsToday}
          icon={<UsersIcon size={24} />}
          color="blue"
        />
        <StatCard
          title="Appointments Today"
          value={appointmentsToday}
          icon={<Calendar size={24} />}
          color="green"
        />
        <StatCard
          title="Doctors On Duty"
          value={doctorsCount}
          icon={<UserCog size={24} />}
          color="yellow"
        />
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between p-6 border-b border-gray-50">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-bold text-brand-dark">
              {providerMode ? "My Appointments Today" : "Today’s Appointments"}
            </h2>
            {providerMode && (
              <span className="bg-blue/5 text-blue text-[9px] font-black uppercase tracking-widest px-2 py-1 rounded">Personalized</span>
            )}
          </div>
          <Link
            href="/appointments"
            className="text-xs font-bold text-brand-blue uppercase tracking-widest hover:opacity-80 transition-opacity"
          >
            View all appointments
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-black/85 text-white">
              <tr>
                <th className="p-4 font-bold tracking-wide">Patient</th>
                <th className="p-4 font-bold tracking-wide">Service</th>
                <th className="p-4 font-bold tracking-wide">Time</th>
                <th className="p-4 font-bold tracking-wide">Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={4} className="text-center py-6 text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : appointments.length === 0 ? (
                <tr>
                  <td colSpan={4} className="text-center py-6 text-gray-500">
                    No appointments today
                  </td>
                </tr>
              ) : (
                appointments.map((appt: Appointment) => (
                  <tr key={appt.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                    <td className="p-4 font-semibold text-gray-900">
                      {appt.patient?.firstName} {appt.patient?.lastName}
                    </td>
                    <td className="p-4 text-gray-600">{appt.service?.name ?? "General Visit"}</td>
                    <td className="p-4 text-gray-500 font-medium">
                      {new Date(appt.appointmentDate).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="p-4">
                      <span
                        className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${appt.status === "Completed"
                          ? "bg-green-50 text-brand-green"
                          : appt.status === "Cancelled"
                            ? "bg-red-50 text-brand-red"
                            : "bg-yellow-500 text-brand-yellow"
                          }`}
                      >
                        {appt.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
  color: "blue" | "green" | "yellow";
}) {
  const colorMap = {
    blue: "bg-blue/10 text-brand-blue",
    green: "bg-green/10 text-brand-green",
    yellow: "bg-yellow/10 text-brand-yellow",
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">{title}</p>
        <p className="text-4xl font-extrabold text-brand-dark mt-2">{value}</p>
      </div>
      <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${colorMap[color]}`}>
        {icon}
      </div>
    </div>
  );
}
