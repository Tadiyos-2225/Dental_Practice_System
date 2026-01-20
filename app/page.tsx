"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Calendar,
  CreditCard,
  PlusCircle,
  Stethoscope,
  UserCog,
} from "lucide-react";

interface Patient {
  id: string;
  createdAt: string;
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

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);

        const [patientsRes, todayAppointmentsRes, appointmentsRes, doctorsRes] =
          await Promise.all([
            fetch("http://localhost:9000/patients"),
            fetch("http://localhost:9000/appointments/today"),
            fetch("http://localhost:9000/appointments"),
            fetch("http://localhost:9000/users/doctors"),
          ]);

        const patientsData: Patient[] = await patientsRes.json();
        const todayAppointmentsData = await todayAppointmentsRes.json();
        const appointmentsData: Appointment[] = await appointmentsRes.json();
        const doctorsData: Doctor[] = await doctorsRes.json();

        // ✅ Patients created today
        const today = new Date().toISOString().split("T")[0];
        const todayPatientsCount = patientsData.filter((p) =>
          p.createdAt?.startsWith(today)
        ).length;

        setPatientsToday(todayPatientsCount);

        // ✅ Appointments today
        setAppointmentsToday(Number(todayAppointmentsData?.total || 0));

        // ✅ Doctors count
        setDoctorsCount(Array.isArray(doctorsData) ? doctorsData.length : 0);

        // ✅ Today’s appointments list
        const todayAppointments = appointmentsData.filter((a) =>
          a.appointmentDate?.startsWith(today)
        );

        setAppointments(todayAppointments);
      } catch (err) {
        console.error("Dashboard load failed", err);
        setPatientsToday(0);
        setAppointmentsToday(0);
        setDoctorsCount(0);
        setAppointments([]);
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-3">
          <Link
            href="/patients/new"
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition"
          >
            <PlusCircle size={18} />
            Register Patient
          </Link>

          <Link
            href="/appointments/new"
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-md hover:bg-green-700 transition"
          >
            <Calendar size={18} />
            Book Appointment
          </Link>

          <Link
            href="/payments"
            className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-md hover:bg-purple-700 transition"
          >
            <CreditCard size={18} />
            Record Payment
          </Link>

          <Link
            href="/services"
            className="flex items-center gap-2 bg-orange-600 text-white px-4 py-2 rounded-md hover:bg-orange-700 transition"
          >
            <Stethoscope size={18} />
            Add Service
          </Link>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Patients Today"
          value={patientsToday}
          icon={<Users size={22} />}
        />
        <StatCard
          title="Appointments Today"
          value={appointmentsToday}
          icon={<Calendar size={22} />}
        />
        <StatCard
          title="Doctors"
          value={doctorsCount}
          icon={<UserCog size={22} />}
        />
      </div>

      {/* Appointments Table */}
      <div className="bg-white rounded-lg border shadow-sm">
        <div className="flex items-center justify-between p-5 border-b">
          <h2 className="text-lg font-semibold">Today’s Appointments</h2>
          <Link
            href="/appointments"
            className="text-sm text-blue-600 hover:underline"
          >
            View all
          </Link>
        </div>

        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr>
              <th className="text-left px-4 py-3">Patient</th>
              <th className="text-left px-4 py-3">Service</th>
              <th className="text-left px-4 py-3">Time</th>
              <th className="text-left px-4 py-3">Status</th>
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
              appointments.map((appt) => (
                <tr key={appt.id} className="border-t">
                  <td className="px-4 py-3">
                    {appt.patient.firstName} {appt.patient.lastName}
                  </td>
                  <td className="px-4 py-3">{appt.service.name}</td>
                  <td className="px-4 py-3">
                    {new Date(appt.appointmentDate).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-1 rounded-full text-xs font-medium ${
                        appt.status === "Completed"
                          ? "bg-green-100 text-green-700"
                          : appt.status === "Cancelled"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700"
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
  );
}

function StatCard({
  title,
  value,
  icon,
}: {
  title: string;
  value: number;
  icon: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-lg border p-5 shadow-sm flex items-center justify-between">
      <div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-3xl font-bold text-gray-800 mt-1">{value}</p>
      </div>
      <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center">
        {icon}
      </div>
    </div>
  );
}
