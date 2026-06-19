"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import api from "@/lib/api";
import { toast } from "react-hot-toast";
import VisualCalendar from "@/components/Appointments/VisualCalendar";
import {
  Search,
  Calendar,
  Plus,
  X,
  Eye,
  Edit,
  Trash2,
  Loader2,
  Clock,
  CheckCircle2,
  Table as TableIcon,
} from "lucide-react";
import { Pagination } from "@/components/ui/pagination";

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
  const [checkingIn, setCheckingIn] = useState<Appointment | null>(null);
  const [checkInStatus, setCheckInStatus] = useState<string>("Waiting");
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState<"list" | "calendar">("list");

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const appointmentStatuses = ["Scheduled", "Completed", "Cancelled", "No-Show"];

  // --- Fetch All Appointments ---
  const fetchAppointments = useCallback(async () => {
    try {
      const res = await api.get("/appointments");
      setAppointments(res.data);
      setFiltered(res.data);
      setCurrentPage(1);
    } catch (error) {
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

    setLoading(true);
    try {
      const payload = {
        patientId: /^\d+$/.test(newAppointment.patientId) ? Number(newAppointment.patientId) : newAppointment.patientId,
        serviceId: /^\d+$/.test(newAppointment.serviceId) ? Number(newAppointment.serviceId) : newAppointment.serviceId,
        appointmentDate: new Date(newAppointment.appointmentDate).toISOString(),
        notes: newAppointment.notes || "",
      };
      await api.post("/appointments", payload);
      toast.success("Appointment created successfully!");
      setShowCreateModal(false);
      setNewAppointment({ patientId: "", serviceId: "", appointmentDate: "", notes: "" });
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create appointment");
    } finally {
      setLoading(false);
    }
  };

  // --- Edit Appointment ---
  const handleEditClick = (appointment: Appointment) => {
    setEditingAppointment(appointment);
    
    // Format date for datetime-local input (YYYY-MM-DDTHH:mm) in local time
    let localDateTime = "";
    try {
      const date = new Date(appointment.appointmentDate);
      if (!isNaN(date.getTime())) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const hours = String(date.getHours()).padStart(2, "0");
        const minutes = String(date.getMinutes()).padStart(2, "0");
        localDateTime = `${year}-${month}-${day}T${hours}:${minutes}`;
      }
    } catch (err) {
      console.error("Date parsing error:", err);
    }

    // Get IDs safely, checking for both .id and ._id if applicable
    const getID = (obj: any) => obj?.id || obj?._id || "";

    setEditAppointmentForm({
      patientId: String(getID(appointment.patient)),
      serviceId: String(getID(appointment.service)),
      appointmentDate: localDateTime,
      notes: appointment.notes || "",
      status: appointment.status || "Scheduled",
    });
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAppointment) return;

    setLoading(true);
    try {
      const payload = {
        patientId: /^\d+$/.test(editAppointmentForm.patientId) ? Number(editAppointmentForm.patientId) : editAppointmentForm.patientId,
        serviceId: /^\d+$/.test(editAppointmentForm.serviceId) ? Number(editAppointmentForm.serviceId) : editAppointmentForm.serviceId,
        appointmentDate: new Date(editAppointmentForm.appointmentDate).toISOString(),
        notes: editAppointmentForm.notes || "",
        status: editAppointmentForm.status,
      };

      await api.put(`/appointments/${editingAppointment.id}`, payload);
      toast.success("Appointment updated successfully!");
      setEditingAppointment(null);
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update appointment");
    } finally {
      setLoading(false);
    }
  };

  // --- Check-In Appointment ---
  const handleCheckIn = async () => {
    if (!checkingIn) return;
    setLoading(true);
    try {
      await api.patch(`/appointments/check-in/${checkingIn.id}`, { status: checkInStatus });
      toast.success(`Patient checked in as ${checkInStatus}`);
      setCheckingIn(null);
      fetchAppointments();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Check-in failed");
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
                } catch (error: any) {
                  toast.error(error.response?.data?.message || error.message || "Delete failed");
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
    setCurrentPage(1);
  }, [search, dateRange, appointments]);

  // Paginated appointments
  const paginatedAppointments = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize);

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
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark">
          <Calendar className="text-brand-blue" size={28} /> Appointment Management
        </h1>
        <div className="flex items-center gap-2 bg-white p-1 rounded-xl shadow-sm border border-gray-100">
          <button
            onClick={() => setViewMode("list")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === "list" ? "bg-brand-blue text-white" : "text-gray-400 hover:bg-gray-50"}`}
          >
            <TableIcon size={18} /> List
          </button>
          <button
            onClick={() => setViewMode("calendar")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all ${viewMode === "calendar" ? "bg-brand-blue text-white" : "text-gray-400 hover:bg-gray-50"}`}
          >
            <Calendar size={18} /> Calendar
          </button>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-green text-white px-5 py-2.5 rounded-lg text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
        >
          <Plus size={18} /> Create Appointment
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 bg-white p-2 pl-4 rounded-xl shadow-sm border border-gray-100">
        <div className="flex items-center flex-1 min-w-[200px]">
          <input
            type="text"
            placeholder="Search Patient Name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full py-2 text-sm focus:outline-none placeholder:text-gray-400"
          />
          <span className="text-gray-400 px-3 border-r border-gray-100">
            <Search size={18} />
          </span>
        </div>

        <div className="flex items-center gap-3 px-3">
          <div className="flex items-center gap-2 text-gray-500">
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
              className="text-sm focus:outline-none bg-transparent cursor-pointer"
            />
            <span className="text-gray-300 font-light">to</span>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
              className="text-sm focus:outline-none bg-transparent cursor-pointer"
            />
          </div>
          <div className="bg-blue text-white p-2 rounded-lg shadow-sm">
            <Calendar size={18} />
          </div>
        </div>

        <button
          onClick={handleReset}
          className="flex items-center gap-2 bg-gray-100 text-gray-600 px-4 py-2 rounded-lg text-sm font-semibold hover:bg-gray-200 transition-colors border border-gray-200/50"
        >
          <X size={16} /> Clear Filters
        </button>
      </div>

      {/* Main Content */}
      {viewMode === "calendar" ? (
        <VisualCalendar 
          onEventClick={(id) => {
            const app = appointments.find(a => a.id.toString() === id.toString());
            if (app) setSelected(app);
          }} 
        />
      ) : (
        <>
          {/* Table */}
          <div className="overflow-x-auto bg-white rounded-lg shadow-md">
            <table className="w-full text-sm text-left">
              <thead className="bg-black/85 text-white">
                <tr>
                  <th className="p-4 font-bold tracking-wide">Patient</th>
                  <th className="p-4 font-bold tracking-wide">Card Number</th>
                  <th className="p-4 font-bold tracking-wide">Phone Number</th>
                  <th className="p-4 font-bold tracking-wide">Service</th>
                  <th className="p-4 font-bold tracking-wide">Appointment Date</th>
                  <th className="p-4 font-bold tracking-wide">Status</th>
                  <th className="p-4 font-bold tracking-wide">Check-In</th>
                  <th className="p-4 font-bold tracking-wide">Actions</th>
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
                  paginatedAppointments.map((a) => (
                    <tr key={a.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                      <td className="p-4 font-semibold text-gray-900">{a.patient?.firstName} {a.patient?.lastName}</td>
                      <td className="p-4 text-gray-600 font-mono text-xs">{a.patient?.cardNumber || "—"}</td>
                      <td className="p-4 text-gray-600">{a.patient?.phoneNumber || "—"}</td>
                      <td className="p-4 text-gray-900 font-medium">{a.service?.name || "—"}</td>
                      <td className="p-4 text-gray-500 text-xs">{new Date(a.appointmentDate).toLocaleString()}</td>
                      <td className="p-4">
                        <span
                          className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${a.status === "Scheduled" ? "bg-blue-50 text-brand-blue" :
                            a.status === "Completed" ? "bg-green-50 text-brand-green" :
                              a.status === "Cancelled" ? "bg-red-50 text-brand-red" :
                                "bg-gray-50 text-gray-500"
                            }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="p-4">
                        <button
                          onClick={() => {
                            setCheckingIn(a);
                            setCheckInStatus("Waiting");
                          }}
                          className="flex items-center gap-1.5 bg-brand-blue/10 text-brand-blue px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-brand-blue hover:text-white transition-all"
                        >
                          <Clock size={14} /> Check-In
                        </button>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center justify-center gap-3">
                          <button onClick={() => setSelected(a)} className="text-brand-blue hover:text-opacity-80 transition-colors p-1" title="View details">
                            <Eye size={18} />
                          </button>
                          <button
                            onClick={() => handleEditClick(a)}
                            className="text-brand-black hover:text-opacity-80 transition-colors p-1"
                            title="Edit appointment"
                          >
                            <Edit size={18} />
                          </button>
                          <button onClick={() => handleDelete(a.id)} className="text-brand-red hover:text-opacity-80 transition-colors p-1" title="Delete appointment">
                            <Trash2 size={18} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalResults={filtered.length}
            onPageChange={setCurrentPage}
            onPageSizeChange={setPageSize}
          />
        </>
      )}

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
            <h2 className="text-xl font-bold mb-5 text-dark">Create New Appointment</h2>

            <form onSubmit={handleCreate} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                <select
                  value={newAppointment.patientId}
                  onChange={(e) => setNewAppointment({ ...newAppointment, patientId: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-red/20 focus:border-red outline-none"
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
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-red/20 focus:border-red outline-none"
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
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-red/20 focus:border-red outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={newAppointment.notes || ""}
                  onChange={(e) => setNewAppointment({ ...newAppointment, notes: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-red/20 focus:border-red outline-none"
                  rows={2}
                />
              </div>
              <button
                type="submit"
                className="bg-red hover:bg-opacity-90 text-white py-2.5 rounded-lg text-sm font-semibold transition shadow-sm active:scale-95"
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
            <h2 className="text-xl font-bold mb-4 text-dark">Appointment Details</h2>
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
            <h2 className="text-xl font-bold mb-5 text-dark">Edit Appointment</h2>

            <form onSubmit={handleUpdate} className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Patient *</label>
                <select
                  value={editAppointmentForm.patientId}
                  onChange={(e) =>
                    setEditAppointmentForm({ ...editAppointmentForm, patientId: e.target.value })
                  }
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-red/20 focus:border-red outline-none"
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
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-red/20 focus:border-red outline-none"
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
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-red/20 focus:border-red outline-none"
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
                  value={editAppointmentForm.notes || ""}
                  onChange={(e) =>
                    setEditAppointmentForm({ ...editAppointmentForm, notes: e.target.value })
                  }
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  rows={2}
                />
              </div>
              <button
                type="submit"
                className="bg-red hover:bg-opacity-90 text-white py-2.5 rounded-lg text-sm font-semibold transition shadow-sm active:scale-95"
              >
                {loading ? <Loader2 className="animate-spin h-5 w-5 mx-auto" /> : "Update Appointment"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Check-In Modal */}
      {checkingIn && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-sm shadow-2xl relative">
            <button
              onClick={() => setCheckingIn(null)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-2 text-dark">Patient Check-In</h2>
            <p className="text-xs text-gray-500 mb-6 font-medium">
              Updating status for <span className="text-brand-blue font-bold">{checkingIn.patient.firstName} {checkingIn.patient.lastName}</span>
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-2">Select Status</label>
                <div className="grid grid-cols-1 gap-2">
                  {["Waiting", "In-Progress", "Seen"].map((status) => (
                    <button
                      key={status}
                      onClick={() => setCheckInStatus(status)}
                      className={`flex items-center justify-between p-4 rounded-xl border-2 transition-all font-bold text-sm ${checkInStatus === status
                        ? "border-brand-blue bg-brand-blue/5 text-brand-blue"
                        : "border-gray-50 bg-gray-50 text-gray-400 hover:border-gray-100"
                        }`}
                    >
                      {status}
                      {checkInStatus === status && <CheckCircle2 size={18} />}
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={handleCheckIn}
                disabled={loading}
                className="w-full bg-brand-blue text-white py-4 rounded-xl font-black text-sm shadow-xl shadow-brand-blue/20 hover:bg-opacity-90 active:scale-95 transition-all flex items-center justify-center gap-2 disabled:bg-gray-300"
              >
                {loading ? <Loader2 className="animate-spin h-5 w-5" /> : <CheckCircle2 size={20} />}
                Confirm Check-In
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
