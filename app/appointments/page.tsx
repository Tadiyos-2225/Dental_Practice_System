"use client";

import { useEffect, useState, useCallback } from "react";
import api from "@/lib/api";
import { toast } from "react-hot-toast";
import {
  Search,
  Calendar,
  Plus,
  X,
  Eye,
  Edit,
  Trash2,
  Loader2,
} from "lucide-react";

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  cardNumber: string;
  phoneNumber: string;
}

interface Service {
  id: string;
  name: string;
}

interface Appointment {
  id: string;
  patient: Patient;
  service: Service | null;
  appointmentDate: string;
  status: string;
  notes: string;
}

interface NewAppointmentState {
  patientId: string;
  serviceId: string;
  appointmentDate: string;
  notes: string;
}

interface AppointmentFormState {
  patientId: string;
  serviceId: string;
  appointmentDate: string;
  notes: string;
  status?: string;
}

export default function AppointmentsPage() {
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [filtered, setFiltered] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [dateRange, setDateRange] = useState({ start: "", end: "" });
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAppointment, setEditingAppointment] = useState<Appointment | null>(null);
  const [newAppointment, setNewAppointment] = useState<NewAppointmentState>({
    patientId: "",
    serviceId: "",
    appointmentDate: "",
    notes: "",
  });
  const [editAppointmentForm, setEditAppointmentForm] = useState<AppointmentFormState>({
    patientId: "",
    serviceId: "",
    appointmentDate: "",
    notes: "",
    status: "Scheduled",
  });
  const [loading, setLoading] = useState(false);

  const appointmentStatuses = ["Scheduled", "Completed", "Cancelled", "No-Show"];

  // --- Fetch All Appointments ---
  const fetchAppointments = useCallback(async () => {
    try {
      const res = await api.get("/appointments");
      setAppointments(res.data);
      setFiltered(res.data);
    } catch (error) {
      console.error("Error fetching appointments:", error);
      toast.error("Failed to load appointments");
    }
  }, []);

  // --- Fetch patients and services ---
  const fetchInitialData = useCallback(async () => {
    try {
      const [pats, servs] = await Promise.all([api.get("/patients"), api.get("/services")]);
      setPatients(pats.data);
      setServices(servs.data);
    } catch {
      toast.error("Failed to load patient or service lists");
    }
  }, []);

  // --- Create Appointment ---
  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAppointment.patientId || !newAppointment.serviceId || !newAppointment.appointmentDate)
      return toast.error("Please fill all required fields");

    try {
      await api.post("/appointments", newAppointment);
      toast.success("Appointment created successfully!");
      setShowCreateModal(false);
      setNewAppointment({ patientId: "", serviceId: "", appointmentDate: "", notes: "" });
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create appointment");
    }
  };

  // --- Edit Appointment ---
  const handleEditClick = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    setEditAppointmentForm({
      patientId: appointment.patient.id,
      serviceId: appointment.service?.id || "",
      appointmentDate: new Date(appointment.appointmentDate)
        .toISOString()
        .slice(0, 16), // format for datetime-local
      notes: appointment.notes,
      status: appointment.status,
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppointment) return;

    setLoading(true);
    try {
      await api.put(`/appointments/${editingAppointment.id}`, editAppointmentForm);
      toast.success("Appointment updated successfully!");
      setEditingAppointment(null);
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update appointment");
    } finally {
      setLoading(false);
    }
  };

  // --- Delete Appointment ---
  const handleDelete = async (id: string) => {
    toast(
      (t) => (
        <div className="flex flex-col">
          <p className="font-semibold mb-2">Confirm Deletion</p>
          <p>Are you sure you want to delete this appointment?</p>
          <div className="flex gap-2 mt-3">
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  await api.delete(`/appointments/${id}`);
                  toast.success("Deleted successfully");
                  fetchAppointments();
                } catch {
                  toast.error("Delete failed");
                }
              }}
              className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition"
            >
              Yes, Delete
            </button>
            <button
              onClick={() => toast.dismiss(t.id)}
              className="bg-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-400 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      ),
      { duration: Infinity }
    );
  };

  // --- Apply Search & Date Filter ---
  const applyFilters = useCallback(async () => {
    let data = appointments;

    // Search by patient
    if (search.trim()) {
      try {
        const res = await api.get(`/appointments/search?search=${search}`);
        data = res.data;
      } catch {
        toast.error("Appointments are not found with this keyword");
      }
    }

    // Filter by date range
    if (dateRange.start && dateRange.end) {
      try {
        const res = await api.get(
          `/appointments/filter/date?startDate=${dateRange.start}&endDate=${dateRange.end}`
        );
        data = res.data;
      } catch {
        toast.error("Date filter failed");
      }
    }

    setFiltered(data);
  }, [search, dateRange, appointments]);

  // --- Reset Filters ---
  const handleReset = () => {
    setSearch("");
    setDateRange({ start: "", end: "" });
    fetchAppointments();
    toast.success("Filters cleared");
  };

  // --- Initial Load ---
  useEffect(() => {
    fetchAppointments();
    fetchInitialData();
  }, [fetchAppointments, fetchInitialData]);

  useEffect(() => {
    if (search || (dateRange.start && dateRange.end)) applyFilters();
    else setFiltered(appointments);
  }, [search, dateRange, applyFilters, appointments]);

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-3">
        <h1 className="text-2xl font-semibold flex items-center gap-2">
          <Calendar className="text-blue-600" /> Appointment Management
        </h1>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowCreateModal(true)}
            className="flex items-center gap-1 bg-green-500 text-white px-3 py-2 rounded-lg text-sm hover:bg-green-600 transition"
          >
            <Plus size={16} /> Create Appointment
          </button>
         
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl shadow-md">
        <div className="flex items-center border rounded-lg overflow-hidden">
          <input
            type="text"
            placeholder="Search Patient Name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="p-2 text-sm focus:outline-none w-64"
          />
          <span className="bg-gray-100 p-2 text-gray-600">
            <Search size={18} />
          </span>
        </div>
        <div className="flex items-center gap-2 border rounded-lg p-1">
          <input
            type="date"
            value={dateRange.start}
            onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
            className="p-1 text-sm focus:outline-none"
          />
          <span className="text-gray-500">to</span>
          <input
            type="date"
            value={dateRange.end}
            onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
            className="p-1 text-sm focus:outline-none"
          />
          <span className="bg-blue-500 text-white p-2 rounded-r-lg text-sm" title="Date Range Filter">
            <Calendar size={16} />
          </span>
           <button
            onClick={handleReset}
            className="flex items-center gap-1 bg-gray-200 text-gray-700 px-3 py-2 rounded-lg text-sm hover:bg-gray-300 transition"
          >
            <X size={16} /> Clear Filters
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-md">
        <table className="w-full text-sm text-gray-700">
          <thead className="bg-gray-700 text-white">
            <tr>
              <th className="p-3 text-left">Patient</th>
              <th className="p-3 text-left">Card Number</th>
              <th className="p-3 text-left">Phone Number</th>
              <th className="p-3 text-left">Service</th>
              <th className="p-3 text-left">Appointment Date</th>
              <th className="p-3 text-left">Status</th>
              <th className="p-3 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="text-center py-8 text-gray-500">
                  No appointments found.
                </td>
              </tr>
            ) : (
              filtered.map((a) => (
                <tr key={a.id} className="border-t hover:bg-gray-50">
                  <td className="p-3 font-medium text-gray-800">{a.patient?.firstName} {a.patient?.lastName}</td>
                  <td className="p-3">{a.patient?.cardNumber || "—"}</td>
                  <td className="p-3">{a.patient?.phoneNumber || "—"}</td>
                  <td className="p-3">{a.service?.name || "—"}</td>
                  <td className="p-3">{new Date(a.appointmentDate).toLocaleString()}</td>
                  <td className="p-3">
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        a.status === "Scheduled" ? "bg-blue-100 text-blue-800" :
                        a.status === "Completed" ? "bg-green-100 text-green-800" :
                        a.status === "Cancelled" ? "bg-red-100 text-red-800" :
                        "bg-gray-100 text-gray-800"
                      }`}
                    >
                      {a.status}
                    </span>
                  </td>
                  <td className="p-3 flex items-center gap-2">
                    <button onClick={() => setSelected(a)} className="text-blue-500 hover:text-blue-700">
                      <Eye size={18} />
                    </button>
                    <button
                      onClick={() => handleEditClick(a)}
                      className="text-yellow-500 hover:text-yellow-700"
                    >
                      <Edit size={18} />
                    </button>
                    <button onClick={() => handleDelete(a.id)} className="text-red-500 hover:text-red-700">
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Create Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setShowCreateModal(false)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-5 text-green-600">Create New Appointment</h2>

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                <select
                  value={newAppointment.patientId}
                  onChange={(e) => setNewAppointment({ ...newAppointment, patientId: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">-- Select Patient --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.firstName} {p.lastName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Service *</label>
                <select
                  value={newAppointment.serviceId}
                  onChange={(e) => setNewAppointment({ ...newAppointment, serviceId: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">-- Select Service --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time *</label>
                <input
                  type="datetime-local"
                  value={newAppointment.appointmentDate}
                  onChange={(e) => setNewAppointment({ ...newAppointment, appointmentDate: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={newAppointment.notes}
                  onChange={(e) => setNewAppointment({ ...newAppointment, notes: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  rows={2}
                />
              </div>
              <button
                type="submit"
                className="bg-green-600 hover:bg-green-700 text-white py-2.5 rounded-lg text-sm font-semibold transition"
              >
                Create Appointment
              </button>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {selected && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setSelected(null)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-4 text-blue-600">Appointment Details</h2>
            <div className="space-y-3 text-sm">
              <p><strong>Patient:</strong> {selected.patient?.firstName} {selected.patient?.lastName}</p>
              <p><strong>Service:</strong> {selected.service?.name || "N/A"}</p>
              <p><strong>Date & Time:</strong> {new Date(selected.appointmentDate).toLocaleString()}</p>
              <p><strong>Status:</strong> <span className="font-semibold">{selected.status}</span></p>
              <p><strong>Notes:</strong> {selected.notes || "None"}</p>
            </div>
          </div>
        </div>
      )}

      {/* Edit Modal */}
      {editingAppointment && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-md shadow-2xl relative">
            <button
              onClick={() => setEditingAppointment(null)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-5 text-yellow-600">Edit Appointment</h2>

            <form onSubmit={handleUpdate} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                <select
                  value={editAppointmentForm.patientId}
                  onChange={(e) =>
                    setEditAppointmentForm({ ...editAppointmentForm, patientId: e.target.value })
                  }
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">-- Select Patient --</option>
                  {patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.firstName} {p.lastName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Service *</label>
                <select
                  value={editAppointmentForm.serviceId}
                  onChange={(e) =>
                    setEditAppointmentForm({ ...editAppointmentForm, serviceId: e.target.value })
                  }
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">-- Select Service --</option>
                  {services.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date & Time *</label>
                <input
                  type="datetime-local"
                  value={editAppointmentForm.appointmentDate}
                  onChange={(e) =>
                    setEditAppointmentForm({ ...editAppointmentForm, appointmentDate: e.target.value })
                  }
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Status *</label>
                <select
                  value={editAppointmentForm.status}
                  onChange={(e) =>
                    setEditAppointmentForm({ ...editAppointmentForm, status: e.target.value })
                  }
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  {appointmentStatuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={editAppointmentForm.notes}
                  onChange={(e) =>
                    setEditAppointmentForm({ ...editAppointmentForm, notes: e.target.value })
                  }
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  rows={2}
                />
              </div>
              <button
                type="submit"
                className="bg-yellow-600 hover:bg-yellow-700 text-white py-2.5 rounded-lg text-sm font-semibold transition"
              >
                {loading ? <Loader2 className="animate-spin h-5 w-5 mx-auto" /> : "Update Appointment"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
