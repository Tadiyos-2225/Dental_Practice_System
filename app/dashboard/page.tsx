"use client";
import { useEffect, useState } from "react";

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

  if (loading) return <div>Loading dashboard...</div>;
  if (error) return <div>Error: {error}</div>;
  if (!stats) return <div>No data available.</div>;

  return (
    <div className="dashboard-container">
      <h1>Dashboard</h1>
      <div className="dashboard-cards" style={{ display: "flex", gap: 16 }}>
        <div className="card">
          <h3>Appointments Today</h3>
          <p>{stats.appointmentsToday}</p>
        </div>
        <div className="card">
          <h3>Pending Bills</h3>
          <p>{stats.pendingBills} (${stats.pendingBillsTotal})</p>
        </div>
        <div className="card">
          <h3>Pending Lab Results</h3>
          <p>{stats.pendingLabResults}</p>
        </div>
        <div className="card">
          <h3>Completed Lab Results</h3>
          <p>{stats.completedLabResults}</p>
        </div>
        <div className="card">
          <h3>Patient Alerts</h3>
          <p>{stats.patientAlerts.length}</p>
        </div>
      </div>
      <div style={{ marginTop: 32 }}>
        <h2>Patient Alerts</h2>
        <ul>
          {stats.patientAlerts.map((alert) => (
            <li key={alert.patientId}>
              <strong>{alert.name}:</strong> {alert.alert}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
