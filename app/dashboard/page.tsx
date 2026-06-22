"use client";
import { useEffect, useState } from "react";
import { Calendar, DollarSign, FlaskConical, AlertCircle, Loader2 } from "lucide-react";

interface DashboardStats {
  appointmentsToday: number;
  pendingBills: number;
  pendingBillsTotal: number;
  pendingLabResults: number;
  completedLabResults: number;
  patientAlerts: { patientId: number; name: string; alert: string }[];
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function fetchStats() {
      setLoading(true);
      try {
        const res = await fetch("/dashboard/stats");
        if (!res.ok) throw new Error("Failed to fetch dashboard stats");
        const data = await res.json();
        setStats(data);
      } catch (err: any) {
        setError(err.message || "Unknown error");
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="animate-spin text-brand-blue" size={40} />
          <p className="text-gray-500 font-bold">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center max-w-md">
          <AlertCircle className="mx-auto mb-3 text-red-500" size={32} />
          <h2 className="text-lg font-bold text-red-800 mb-2">Error</h2>
          <p className="text-red-600">{error}</p>
        </div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <p className="text-gray-500 font-bold">No data available.</p>
        </div>
      </div>
    );
  }

  const statsCards = [
    {
      title: "Appointments Today",
      value: stats.appointmentsToday,
      icon: Calendar,
      color: "bg-blue-50 text-blue-700",
      iconBg: "bg-blue-100",
    },
    {
      title: "Pending Bills",
      value: `${stats.pendingBills} ($${stats.pendingBillsTotal})`,
      icon: DollarSign,
      color: "bg-yellow-50 text-yellow-700",
      iconBg: "bg-yellow-100",
    },
    {
      title: "Pending Lab Results",
      value: stats.pendingLabResults,
      icon: FlaskConical,
      color: "bg-orange-50 text-orange-700",
      iconBg: "bg-orange-100",
    },
    {
      title: "Completed Lab Results",
      value: stats.completedLabResults,
      icon: FlaskConical,
      color: "bg-green-50 text-green-700",
      iconBg: "bg-green-100",
    },
    {
      title: "Patient Alerts",
      value: stats.patientAlerts.length,
      icon: AlertCircle,
      color: "bg-red-50 text-red-700",
      iconBg: "bg-red-100",
    },
  ];

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto">
      <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-6 sm:mb-8">Dashboard</h1>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 sm:gap-6 mb-6 sm:mb-8">
        {statsCards.map((card, index) => (
          <div
            key={index}
            className={`bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6 transition-all hover:shadow-md hover:-translate-y-1 ${card.color}`}
          >
            <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
              <div className={`p-2 sm:p-3 rounded-full ${card.iconBg}`}>
                <card.icon size={20} />
              </div>
            </div>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider mb-1">
              {card.title}
            </p>
            <p className="text-2xl sm:text-3xl font-extrabold">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Patient Alerts */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-6">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 sm:mb-6 flex items-center gap-2">
          <AlertCircle className="text-brand-red" size={20} />
          Patient Alerts
        </h2>

        {stats.patientAlerts.length > 0 ? (
          <div className="space-y-3 sm:space-y-4">
            {stats.patientAlerts.map((alert) => (
              <div
                key={alert.patientId}
                className="bg-red-50 border border-red-100 rounded-lg p-3 sm:p-4 flex items-start gap-3"
              >
                <AlertCircle className="text-red-500 shrink-0 mt-0.5" size={18} />
                <div>
                  <p className="font-bold text-red-800 text-sm sm:text-base">
                    {alert.name}
                  </p>
                  <p className="text-red-700 text-xs sm:text-sm mt-1">
                    {alert.alert}
                  </p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8 sm:py-12 text-gray-400">
            <p className="font-bold">No patient alerts at the moment.</p>
          </div>
        )}
      </div>
    </div>
  );
}
