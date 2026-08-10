"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";
import {
    Users,
    Clock,
    Stethoscope,
    RefreshCw,
    Search,
    Timer,
    Play,
    UserCog,
    X,
    Loader2,
    ChevronDown,
    ActivityIcon,
    ClipboardListIcon,
    History,
    Check,
    Smile as SmileIcon,
    BookOpen,
    FileTextIcon,
    Activity,
    AlertCircle,
    User,
    HeartPulse,
    ClipboardCheck,
    PillIcon,
    UploadCloudIcon,
    CalendarCheckIcon,
    FlaskConical
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface Doctor {
    id: string;
    username: string;
    role?: string;
}

interface Patient {
    id: string;
    firstName: string;
    lastName: string;
    assignedDoctor?: {
        id: string;
        username: string;
    };
}

interface Appointment {
    id: number;
    patient: Patient;
    service: {
        name: string;
    };
    appointmentDate: string;
    checkInTime: string | null;
    checkInStatus: "Scheduled" | "Waiting" | "In-Progress" | "Seen";
}

interface Service {
    id: number;
    name: string;
    price: number;
}

interface ReassignTarget {
    patientId: string;
    patientName: string;
    currentDoctorId?: string;
}

export default function WaitingRoomPage() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [user, setUser] = useState<any>(null);
    const router = useRouter();
    const [statusFilter, setStatusFilter] = useState<string>("All");
    const [viewFilter, setViewFilter] = useState<string>("All");
    const [doctors, setDoctors] = useState<Doctor[]>([]);
    const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);

    // Reassign doctor state
    const [reassignTarget, setReassignTarget] = useState<ReassignTarget | null>(null);
    const [selectedDoctorId, setSelectedDoctorId] = useState("");
    const [isReassigning, setIsReassigning] = useState(false);

    // Intake & History Modal State
    const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
    const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
    const [patientIntake, setPatientIntake] = useState<any>(null);
    const [patientRecords, setPatientRecords] = useState<any[]>([]);
    const [isHistoryOpen, setIsHistoryOpen] = useState(false);
    const [isIntakeOpen, setIsIntakeOpen] = useState(false);
    const [isFetchingInfo, setIsFetchingInfo] = useState(false);

    const openPatientHistory = async (appt: Appointment) => {
        setSelectedPatient(appt.patient);
        setSelectedAppointment(appt);
        setIsFetchingInfo(true);
        setIsHistoryOpen(true);
        try {
            const res = await api.get(`/record/patient/${appt.patient.id}`);
            setPatientRecords(Array.isArray(res.data) ? res.data : res.data.records || []);
        } catch (error: any) {
            if (error.response?.status === 403) {
                toast.error("You don't have permission to view this patient's history");
            } else {
                toast.error("Could not load medical history");
            }
        } finally {
            setIsFetchingInfo(false);
        }
    };

    const openPatientIntake = async (appt: Appointment) => {
        setSelectedPatient(appt.patient);
        setSelectedAppointment(appt);
        setIsFetchingInfo(true);
        setIsIntakeOpen(true);
        try {
            const res = await api.get(`/intake/patient/${appt.patient.id}`);
            setPatientIntake(res.data);
        } catch (error: any) {
            if (error.response?.status === 403) {
                toast.error("You don't have permission to view this patient's intake");
            } else {
                toast.error("Could not load intake profile");
            }
        } finally {
            setIsFetchingInfo(false);
        }
    };

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            // Send selected date as YYYY-MM-DD (backend now uses DATE() comparison to avoid timezone issues!)
            const res = await api.get(`/appointments/filter/date?startDate=${selectedDate}&endDate=${selectedDate}`);
            const data: Appointment[] = res.data;

            const waitingList = data.filter(a => {
                return ["Waiting", "In-Progress", "Pending", "Scheduled"].includes(a.checkInStatus);
            }).sort((a, b) => {
                if (!a.checkInTime) return 1;
                if (!b.checkInTime) return -1;
                return new Date(a.checkInTime).getTime() - new Date(b.checkInTime).getTime();
            });

            setAppointments(waitingList);
        } catch (error) {
            toast.error("Waiting room data failed to sync.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const savedUser = localStorage.getItem("user");
        if (savedUser) {
            setUser(JSON.parse(savedUser));
            fetchAppointments();

            // Fetch doctors list for reassignment
            api.get("/users/doctors")
                .then(r => setDoctors(Array.isArray(r.data) ? r.data : []))
                .catch(() => { });
        }

        const interval = setInterval(() => {
            if (localStorage.getItem("user")) {
                fetchAppointments();
            }
        }, 30000);
        return () => clearInterval(interval);
    }, [selectedDate]);

    const getWaitTime = (checkInTime: string | null) => {
        if (!checkInTime) return "N/A";
        const diff = new Date().getTime() - new Date(checkInTime).getTime();
        const minutes = Math.floor(diff / 60000);
        return `${minutes} min`;
    };

    const filteredAppointments = appointments.filter(a => {
        const matchesSearch = `${a.patient.firstName} ${a.patient.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === "All" || a.checkInStatus === statusFilter;
        const matchesDoctor = viewFilter === "All" || (user?.username === a.patient.assignedDoctor?.username);
        return matchesSearch && matchesStatus && matchesDoctor;
    });

    const canReassign = user?.role === "Admin" || user?.role === "Super_admin" || user?.role === "Reception";

    const openReassignModal = (appt: Appointment) => {
        setReassignTarget({
            patientId: appt.patient.id,
            patientName: `${appt.patient.firstName} ${appt.patient.lastName}`,
            currentDoctorId: appt.patient.assignedDoctor?.id,
        });
        setSelectedDoctorId(appt.patient.assignedDoctor?.id || "");
    };

    const handleReassignDoctor = async () => {
        if (!reassignTarget || !selectedDoctorId) return toast.error("Please select a doctor");
        if (selectedDoctorId === reassignTarget.currentDoctorId) {
            toast("That doctor is already assigned.");
            return;
        }
        setIsReassigning(true);
        try {
            await api.put(`/patients/transfer/${reassignTarget.patientId}`, {
                assignedDoctorId: selectedDoctorId,
            });
            const newDoctor = doctors.find(d => d.id === selectedDoctorId);
            toast.success(`✅ ${reassignTarget.patientName} reassigned to Dr. ${newDoctor?.username || "new doctor"}`);
            setReassignTarget(null);
            setSelectedDoctorId("");
            await fetchAppointments();
        } catch (error: any) {
            toast.error(error?.response?.data?.message || "Failed to reassign doctor");
        } finally {
            setIsReassigning(false);
        }
    };

    return (
        <div className="p-8 space-y-8 bg-[#FBFBFB] min-h-screen">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-gray-900 flex items-center gap-3">
                        <Users className="text-gray-400" size={32} /> Central Waiting Room
                    </h1>
                    <p className="text-gray-400 font-medium mt-1">Real-time patient flow and queue management</p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    {/* View Filter */}
                    <div className="flex bg-white p-1 rounded-xl border border-gray-100 shadow-sm">
                        <button
                            onClick={() => setViewFilter("All")}
                            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewFilter === "All" ? "bg-black text-white" : "text-gray-400 hover:text-gray-600"}`}
                        >
                            All Patients
                        </button>
                        <button
                            onClick={() => setViewFilter("Mine")}
                            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewFilter === "Mine" ? "bg-gray-900 text-white" : "text-gray-400 hover:text-gray-600"}`}
                        >
                            My patients
                        </button>
                    </div>

                    {/* Status Filter */}
                    <div className="flex bg-white p-1 rounded-xl border border-gray-100 shadow-sm">
                        {["All", "Waiting", "In-Progress", "Pending", "Scheduled"].map(s => (
                            <button
                                key={s}
                                onClick={() => setStatusFilter(s)}
                                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${statusFilter === s ? "bg-gray-100 text-gray-900" : "text-gray-400 hover:text-gray-600"}`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>

                    {/* Date Filter */}
                    <div className="flex items-center gap-2 bg-white p-2 rounded-xl border border-gray-100 shadow-sm">
                        <CalendarCheckIcon className="text-gray-400" size={18} />
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            className="bg-transparent text-sm font-bold text-gray-800 focus:outline-none"
                        />
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search patient..."
                            className="pl-10 pr-4 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-gray-900/10 transition-all w-64 shadow-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={fetchAppointments}
                        className="p-2.5 bg-white border border-gray-100 rounded-xl hover:bg-gray-50 transition-all shadow-sm group"
                    >
                        <RefreshCw className={`text-gray-400 group-hover:text-gray-900 transition-all ${loading ? "animate-spin" : ""}`} size={20} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Summary Stats */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                        <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-6">Queue Overview</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl">
                                <span className="text-sm font-bold text-gray-600">Total Waiting</span>
                                <span className="text-2xl font-black text-gray-900">{appointments.filter(a => a.checkInStatus === "Waiting").length}</span>
                            </div>
                            <div className="flex justify-between items-center bg-gray-50 p-4 rounded-2xl border border-gray-100">
                                <span className="text-sm font-bold text-gray-600">In Progress</span>
                                <span className="text-2xl font-black text-gray-900">{appointments.filter(a => a.checkInStatus === "In-Progress").length}</span>
                            </div>
                        </div>
                    </div>

                    {canReassign && (
                        <div className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
                            <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-3 flex items-center gap-2">
                                <UserCog size={13} className="text-gray-400" /> Reassign Doctors
                            </h3>
                            <p className="text-xs text-gray-500 font-medium leading-relaxed">
                                Click <span className="font-black text-gray-700">Reassign</span> on any patient row to change their assigned doctor.
                            </p>
                        </div>
                    )}

                    <div className="bg-dark p-6 rounded-3xl text-white shadow-xl shadow-dark/20 relative overflow-hidden">
                        <div className="relative z-10">
                            <h3 className="text-[10px] font-black uppercase tracking-widest text-white/50 mb-2">Pro Tip</h3>
                            <p className="text-sm font-medium leading-relaxed">
                                Priority is determined by check-in time. Patients assigned to you are highlighted in the list.
                            </p>
                        </div>
                        <div className="absolute -bottom-4 -right-4 text-white/5 rotate-12">
                            <Clock size={120} />
                        </div>
                    </div>
                </div>

                {/* Queue Table */}
                <div className="lg:col-span-3">
                    <div className="bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-gray-50/50">
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Patient</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Service</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Arrived</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Wait Time</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Doctor</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400">Status</th>
                                    <th className="px-6 py-4 text-[10px] font-black uppercase tracking-widest text-gray-400 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading && appointments.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center text-gray-400 font-bold italic">
                                            Refreshing queue...
                                        </td>
                                    </tr>
                                ) : filteredAppointments.length === 0 ? (
                                    <tr>
                                        <td colSpan={7} className="px-6 py-12 text-center text-gray-400 font-bold italic">
                                            No patients in the queue right now.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredAppointments.map((appt) => {
                                        const isMyPatient = user?.username === appt.patient.assignedDoctor?.username;
                                        const waitMinutes = appt.checkInTime
                                            ? Math.floor((new Date().getTime() - new Date(appt.checkInTime).getTime()) / 60000)
                                            : -1;
                                        return (
                                            <tr key={appt.id} className={`hover:bg-gray-50/50 transition-all ${isMyPatient ? "bg-gray-50/80" : ""}`}>
                                                <td className="px-6 py-5">
                                                    <p className="font-bold text-gray-900">
                                                        {appt.patient.firstName} {appt.patient.lastName}
                                                        {isMyPatient && (
                                                            <span className="ml-2 text-[8px] bg-gray-900 text-white px-1.5 py-0.5 rounded-full uppercase tracking-tighter">
                                                                My Patient
                                                            </span>
                                                        )}
                                                    </p>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className="flex items-center gap-2 text-gray-600 font-medium">
                                                        <Stethoscope size={14} className="text-gray-300" />
                                                        {appt.service?.name || "-"}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-gray-500 font-bold">
                                                    {appt.checkInTime
                                                        ? new Date(appt.checkInTime).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                                                        : "-"}
                                                </td>
                                                <td className="px-6 py-5">
                                                    <span className={`flex items-center gap-1.5 font-black text-[11px] ${waitMinutes > 30 ? "text-gray-900" : "text-gray-400"}`}>
                                                        <Timer size={14} />
                                                        {getWaitTime(appt.checkInTime)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <p className="text-gray-600 font-bold text-sm">
                                                        Dr. {appt.patient.assignedDoctor?.username || "Unassigned"}
                                                    </p>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${appt.checkInStatus === "Waiting"
                                                        ? "bg-gray-100 text-gray-800 border border-gray-200"
                                                        : "bg-gray-900 text-white border border-gray-900 shadow-sm"
                                                        }`}>
                                                        <div className={`w-1.5 h-1.5 rounded-full ${appt.checkInStatus === "Waiting" ? "bg-gray-400 animate-pulse" : "bg-white"}`} />
                                                        {appt.checkInStatus}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className="flex items-center justify-end gap-2">
                                                        {/* Patient Info Buttons */}
                                                        <button
                                                            onClick={() => openPatientIntake(appt)}
                                                            className="p-2 bg-white text-gray-500 border border-gray-100 rounded-xl hover:bg-gray-50 hover:text-gray-800 transition-all flex items-center gap-1.5 active:scale-95"
                                                            title="View Intake Profile"
                                                        >
                                                            <ClipboardListIcon size={14} />
                                                            <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">Intake</span>
                                                        </button>
                                                        <button
                                                            onClick={() => openPatientHistory(appt)}
                                                            className="p-2 bg-white text-gray-500 border border-gray-100 rounded-xl hover:bg-gray-50 hover:text-gray-800 transition-all flex items-center gap-1.5 active:scale-95"
                                                            title="View Medical History"
                                                        >
                                                            <History size={14} />
                                                            <span className="text-[10px] font-black uppercase tracking-widest hidden sm:inline">History</span>
                                                        </button>

                                                        {/* Reassign Doctor button — visible to admin/reception */}
                                                        {canReassign && (
                                                            <button
                                                                onClick={() => openReassignModal(appt)}
                                                                className="px-3 py-2 bg-gray-50 text-gray-500 border border-gray-100 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-100 hover:text-gray-800 transition-all flex items-center gap-1.5 active:scale-95"
                                                                title="Reassign Doctor"
                                                            >
                                                                <UserCog size={14} />
                                                                Reassign
                                                            </button>
                                                        )}
                                                        {/* Treat Now — visible only to the assigned doctor */}
                                                        {isMyPatient && (
                                                            <button
                                                                onClick={() => user?.id && router.push(`/patients/assigned/${user.id}?consult=${appt.patient.id}`)}
                                                                className="px-4 py-2 bg-black text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-800 transition-all flex items-center gap-2 shadow-lg shadow-black/10 active:scale-95"
                                                            >
                                                                <Play size={12} fill="currentColor" /> Treat Now
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* ── Reassign Doctor Modal ── */}
            {reassignTarget && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-8 relative border border-gray-100">
                        {/* Close */}
                        <button
                            onClick={() => { setReassignTarget(null); setSelectedDoctorId(""); }}
                            className="absolute top-6 right-6 p-2 rounded-xl hover:bg-gray-50 transition-colors text-gray-400"
                        >
                            <X size={18} />
                        </button>

                        {/* Header */}
                        <div className="flex items-center gap-4 mb-8">
                            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-100">
                                <UserCog size={22} className="text-gray-400" />
                            </div>
                            <div>
                                <h2 className="text-lg font-black text-gray-900">Reassign Doctor</h2>
                                <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">Change attending clinician</p>
                            </div>
                        </div>

                        {/* Patient info */}
                        <div className="bg-gray-50/50 rounded-2xl px-6 py-5 mb-8 border border-gray-100">
                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Selected Patient</p>
                            <p className="text-base font-black text-gray-900">{reassignTarget.patientName}</p>
                            {reassignTarget.currentDoctorId && (
                                <p className="text-[10px] text-gray-500 font-bold mt-1.5 flex items-center gap-1.5">
                                    <div className="w-1.5 h-1.5 rounded-full bg-gray-300" />
                                    Currently: Dr. {doctors.find(d => d.id === reassignTarget.currentDoctorId)?.username || "Unknown"}
                                </p>
                            )}
                        </div>

                        {/* Doctor selector */}
                        <div className="mb-8">
                            <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2.5 ml-1">
                                Select New Doctor
                            </label>
                            <div className="relative">
                                <select
                                    value={selectedDoctorId}
                                    onChange={(e) => setSelectedDoctorId(e.target.value)}
                                    className="w-full border border-gray-100 bg-gray-50 px-4 py-3.5 pr-10 rounded-2xl text-sm font-bold text-gray-800 focus:bg-white focus:ring-4 focus:ring-gray-100 outline-none appearance-none cursor-pointer transition-all"
                                    disabled={isReassigning}
                                >
                                    <option value="">— Select a doctor —</option>
                                    {doctors.map((d) => (
                                        <option key={d.id} value={d.id}>
                                            Dr. {d.username}
                                            {d.id === reassignTarget.currentDoctorId ? " (current)" : ""}
                                        </option>
                                    ))}
                                </select>
                                <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="flex gap-3">
                            <button
                                onClick={() => { setReassignTarget(null); setSelectedDoctorId(""); }}
                                className="flex-1 px-6 py-3.5 bg-white text-gray-500 border border-gray-100 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-gray-50 transition-all active:scale-95"
                                disabled={isReassigning}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleReassignDoctor}
                                className="flex-1 px-6 py-3.5 bg-black text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-gray-800 transition-all shadow-lg shadow-black/10 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                disabled={isReassigning || !selectedDoctorId}
                            >
                                {isReassigning ? (
                                    <><Loader2 size={14} className="animate-spin" /> ...</>
                                ) : (
                                    <>Reassign</>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Detailed Intake Profile Modal ── */}
            {isIntakeOpen && selectedPatient && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
                    <div className="bg-white rounded-[40px] shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col relative overflow-hidden border border-gray-100">
                        {/* Header */}
                        <div className="px-10 py-8 border-b border-gray-50 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-5">
                                <div className="p-4 bg-gray-50 rounded-[24px] border border-gray-100">
                                    <ClipboardListIcon size={24} className="text-gray-400" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-gray-900">Detailed Intake Profile</h2>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mt-1">Patient Clinical Screening • {selectedPatient.firstName} {selectedPatient.lastName}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => { setIsIntakeOpen(false); setPatientIntake(null); }}
                                className="h-12 w-12 bg-gray-50 hover:bg-gray-100 rounded-2xl flex items-center justify-center transition-all text-gray-400 hover:text-gray-800"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-10 space-y-12 custom-scrollbar">
                            {isFetchingInfo ? (
                                <div className="h-full flex flex-col items-center justify-center gap-4 text-gray-300">
                                    <Loader2 className="animate-spin" size={32} />
                                    <p className="text-[10px] font-black uppercase tracking-widest leading-none">Sycing medical data...</p>
                                </div>
                            ) : !patientIntake ? (
                                <div className="h-full flex flex-col items-center justify-center gap-4 text-gray-300 border-2 border-dashed border-gray-50 rounded-[40px]">
                                    <AlertCircle size={40} strokeWidth={1} />
                                    <p className="text-[10px] font-black uppercase tracking-widest">No intake data available for this patient.</p>
                                </div>
                            ) : (
                                <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">

                                    {/* Appointment Summary Section */}
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                        <div className="md:col-span-2 bg-gray-50/50 p-8 rounded-[32px] border border-gray-100">
                                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                                                <Clock size={12} /> Appointment Details
                                            </h4>
                                            <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
                                                <div>
                                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Service Requested</p>
                                                    <p className="text-sm font-black text-gray-800">{selectedAppointment?.service?.name || "N/A"}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Check-In Time</p>
                                                    <p className="text-sm font-black text-gray-800">
                                                        {selectedAppointment?.checkInTime ? new Date(selectedAppointment.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                                    </p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Wait Time</p>
                                                    <p className="text-sm font-black text-gray-800">{getWaitTime(selectedAppointment?.checkInTime || null)}</p>
                                                </div>
                                                <div>
                                                    <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Current Status</p>
                                                    <span className="text-[10px] font-black uppercase bg-white border border-gray-200 px-3 py-1 rounded-full text-gray-600">
                                                        {selectedAppointment?.checkInStatus}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="bg-black p-8 rounded-[32px] text-white flex flex-col justify-between shadow-xl shadow-black/5">
                                            <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-40">Assigned Doctor</p>
                                            <div className="mt-4">
                                                <p className="text-2xl font-black leading-tight">Dr. {selectedPatient?.assignedDoctor?.username || 'Unassigned'}</p>
                                                <p className="text-[10px] font-bold opacity-60 mt-1 uppercase tracking-widest">Attending Clinician</p>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Main Intake Content */}
                                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                                        <div className="lg:col-span-12 space-y-12">
                                            {/* General Info & History */}
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                <div className="space-y-8">
                                                    <div className="p-8 bg-white rounded-[32px] border border-gray-100 shadow-sm border-t-4 border-t-gray-800">
                                                        <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-widest mb-6 border-b border-gray-50 pb-4">General Background</h4>
                                                        <div className="grid grid-cols-2 gap-6">
                                                            <div className="space-y-1">
                                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none">Preferred Name</p>
                                                                <p className="text-xs font-bold text-gray-800">{patientIntake.preferredName || "—"}</p>
                                                            </div>
                                                            <div className="space-y-1">
                                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none">Marital Status</p>
                                                                <p className="text-xs font-bold text-gray-800">{patientIntake.maritalStatus || "—"}</p>
                                                            </div>
                                                            <div className="space-y-1 col-span-2">
                                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest leading-none">Reason for Visit</p>
                                                                <p className="text-xs font-bold text-gray-800 leading-relaxed">{patientIntake.reasonForVisit || "—"}</p>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="p-8 bg-white rounded-[32px] border border-gray-100 shadow-sm">
                                                        <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-widest mb-6 flex items-center gap-2">
                                                            <Activity size={12} className="text-gray-400" /> Medical Overview
                                                        </h4>
                                                        <div className="space-y-6">
                                                            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5 leading-none">Current Medications</p>
                                                                <p className="text-xs font-bold text-gray-700 leading-relaxed">{patientIntake.currentMedications || "No medications reported"}</p>
                                                            </div>
                                                            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5 leading-none">Reported Allergies</p>
                                                                <p className="text-xs font-bold text-gray-700 leading-relaxed">{patientIntake.allergyDetails || "No allergies reported"}</p>
                                                            </div>
                                                            <div className="grid grid-cols-2 gap-4">
                                                                {[
                                                                    { label: 'Tobacco Use', val: patientIntake.useTobacco },
                                                                    { label: 'Pregnant', val: patientIntake.isPregnant },
                                                                ].map((item, i) => (
                                                                    <div key={i} className="flex items-center justify-between p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                                                        <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">{item.label}</span>
                                                                        {item.val ? <Check size={14} className="text-gray-900" strokeWidth={3} /> : <X size={14} className="text-gray-200" />}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="p-8 bg-white rounded-[40px] border border-gray-100 shadow-sm border-t-4 border-t-gray-800 flex flex-col">
                                                    <h4 className="text-[10px] font-black text-gray-900 uppercase tracking-widest mb-6 border-b border-gray-50 pb-4">Confirmed Systemic Conditions</h4>
                                                    <div className="grid grid-cols-2 gap-3 flex-1 overflow-y-auto pr-2 custom-scrollbar">
                                                        {Object.entries({
                                                            "Hypertension": patientIntake.highBloodPressure,
                                                            "Asthma": patientIntake.asthma,
                                                            "Cancer": patientIntake.cancer,
                                                            "Diabetes": patientIntake.diabetes,
                                                            "Epilepsy": patientIntake.epilepsy,
                                                            "Gastric": patientIntake.gastrointestinalDisease,
                                                            "Heart Murmur": patientIntake.heartMurmur,
                                                            "Heart Disease": patientIntake.heartProblems,
                                                            "Hepatitis": patientIntake.hepatitisA_B_C,
                                                            "AIDS / HIV": patientIntake.aids_hiv,
                                                            "Kidney Disease": patientIntake.kidneyDisease,
                                                            "Mental Health": patientIntake.mentalIllness,
                                                            "Rheumatic Fever": patientIntake.rheumaticFever,
                                                            "Stroke": patientIntake.stroke,
                                                            "Thyroid": patientIntake.thyroidDisease
                                                        }).map(([label, val]) => (
                                                            <div key={label} className={`flex items-center gap-3 p-3 rounded-2xl border transition-all ${val ? 'bg-gray-50 border-gray-300' : 'bg-transparent border-gray-50 opacity-20'}`}>
                                                                <div className={`h-4 w-4 rounded-full flex items-center justify-center ${val ? 'bg-gray-800' : 'border border-gray-100'}`}>
                                                                    {val && <Check size={8} className="text-white" strokeWidth={4} />}
                                                                </div>
                                                                <span className="text-[10px] font-black text-gray-700 uppercase">{label}</span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Dental History Section */}
                                            <div className="p-10 bg-gray-50/30 rounded-[48px] border border-gray-100 space-y-10">
                                                <div className="flex items-center gap-4">
                                                    <div className="h-12 w-12 bg-white rounded-2xl border border-gray-100 flex items-center justify-center shadow-sm">
                                                        <SmileIcon size={24} className="text-gray-400" />
                                                    </div>
                                                    <div>
                                                        <h4 className="text-lg font-black text-gray-900">Dental Health Context</h4>
                                                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mt-0.5">Patient subjective history & ratings</p>
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                                                    <div className="md:col-span-1 space-y-6">
                                                        <div className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm text-center">
                                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Anxiety Score</p>
                                                            <p className="text-4xl font-black text-gray-900">{patientIntake.anxietyScale ? `${patientIntake.anxietyScale}/10` : '—'}</p>
                                                        </div>
                                                        <div className="p-6 bg-white rounded-3xl border border-gray-100 shadow-sm text-center">
                                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2">Smile Rating</p>
                                                            <p className="text-4xl font-black text-gray-900">{patientIntake.smileRating ? `${patientIntake.smileRating}/10` : '—'}</p>
                                                        </div>
                                                    </div>

                                                    <div className="md:col-span-3 grid grid-cols-2 gap-4">
                                                        {[
                                                            { label: 'Bleeding Gums', val: patientIntake.bleedingGums },
                                                            { label: 'Jaw Problems', val: patientIntake.jawJointProblems },
                                                            { label: 'Bad Breath', val: patientIntake.badBreath },
                                                            { label: 'Grinds Teeth', val: patientIntake.grindTeeth },
                                                            { label: 'Headaches', val: patientIntake.headaches },
                                                            { label: 'Pain Sensitivity', val: patientIntake.painSensitivity },
                                                            { label: 'Happy with Smile', val: patientIntake.happyWithSmile },
                                                            { label: 'Past Issues', val: patientIntake.difficultiesPastTreatment },
                                                        ].map((item, i) => (
                                                            <div key={i} className="flex items-center justify-between p-5 bg-white rounded-2xl border border-gray-100 shadow-sm">
                                                                <span className="text-[11px] font-bold text-gray-600 uppercase tracking-wide">{item.label}</span>
                                                                {item.val ? <Check size={16} className="text-gray-900" strokeWidth={3} /> : <X size={16} className="text-gray-100" />}
                                                            </div>
                                                        ))}
                                                    </div>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-gray-100/50">
                                                    <div className="space-y-1.5">
                                                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Last Dental Visit</p>
                                                        <p className="text-sm font-bold text-gray-800">{patientIntake.lastDentalVisit || "No record of last visit"}</p>
                                                    </div>
                                                    <div className="space-y-1.5">
                                                        <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Last Treatment Received</p>
                                                        <p className="text-sm font-bold text-gray-800">{patientIntake.lastVisitTreatment || "Not specified"}</p>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* ── Clinical Visit History Modal ── */}
            {isHistoryOpen && selectedPatient && (
                <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
                    <div className="bg-gray-50 rounded-[40px] shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col relative overflow-hidden border border-gray-100">
                        {/* Header */}
                        <div className="px-10 py-8 bg-white border-b border-gray-100 flex justify-between items-center shrink-0">
                            <div className="flex items-center gap-5">
                                <div className="p-4 bg-gray-50 rounded-[24px] border border-gray-100">
                                    <History size={24} className="text-gray-400" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-gray-900">Clinical Visit History</h2>
                                    <p className="text-[10px] font-bold text-gray-400 uppercase tracking-[0.2em] mt-1">Full Medical Records Archive • {selectedPatient.firstName} {selectedPatient.lastName}</p>
                                </div>
                            </div>
                            <button
                                onClick={() => { setIsHistoryOpen(false); setPatientRecords([]); }}
                                className="h-12 w-12 bg-gray-50 hover:bg-gray-100 rounded-2xl flex items-center justify-center transition-all text-gray-400 hover:text-gray-800"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-10 custom-scrollbar">
                            <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">

                                {/* Appointment Summary Section */}
                                <div className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm border-t-4 border-t-gray-800">
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-6 flex items-center gap-2">
                                        <Clock size={12} /> Appointment Context
                                    </h4>
                                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
                                        <div>
                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Queued For</p>
                                            <p className="text-sm font-black text-gray-800">{selectedAppointment?.service?.name || "N/A"}</p>
                                        </div>
                                        <div>
                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Check-In</p>
                                            <p className="text-sm font-black text-gray-800">
                                                {selectedAppointment?.checkInTime ? new Date(selectedAppointment.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Clinician</p>
                                            <p className="text-sm font-black text-gray-800">Dr. {selectedPatient?.assignedDoctor?.username || 'None'}</p>
                                        </div>
                                        <div>
                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1.5">Wait Duration</p>
                                            <p className="text-sm font-black text-gray-800">{getWaitTime(selectedAppointment?.checkInTime || null)}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="space-y-6">
                                    <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.3em] px-2">Clinical Timeline ({patientRecords.length})</h4>

                                    {isFetchingInfo ? (
                                        <div className="py-20 flex flex-col items-center justify-center gap-4 text-gray-300">
                                            <Loader2 className="animate-spin" size={32} />
                                            <p className="text-[10px] font-black uppercase tracking-widest">Retrieving archives...</p>
                                        </div>
                                    ) : patientRecords.length === 0 ? (
                                        <div className="py-20 text-center border-2 border-dashed border-gray-100 rounded-[40px] text-gray-300">
                                            <p className="text-[10px] font-black uppercase tracking-widest">No previous clinical visits found.</p>
                                        </div>
                                    ) : (
                                        patientRecords.map((rec, idx) => (
                                            <div key={rec.id} className="bg-white rounded-[32px] border border-gray-100 shadow-sm overflow-hidden group">
                                                <div className="px-8 py-6 bg-gray-50/50 border-b border-gray-50 flex justify-between items-center group-hover:bg-gray-50 transition-colors">
                                                    <div className="flex items-center gap-4">
                                                        <span className="text-[10px] font-black text-white bg-gray-900 px-4 py-1.5 rounded-full uppercase tracking-widest">
                                                            {new Date(rec.createdAt).toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}
                                                        </span>
                                                        <p className="text-xs font-black text-gray-400 uppercase tracking-widest">By Dr. {rec.doctor?.username || 'Unknown'}</p>
                                                    </div>
                                                    <div className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${rec.urgency === 'Emergency' ? 'bg-red/10 text-red' : 'bg-gray-100 text-gray-500'}`}>
                                                        {rec.urgency || 'Routine'}
                                                    </div>
                                                </div>
                                                <div className="p-8 space-y-8">
                                                    {/* Primary Info */}
                                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                                        <div className="space-y-6">
                                                            <div>
                                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                                                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                                                                    Chief Complaint
                                                                </p>
                                                                <p className="text-sm font-bold text-gray-800 leading-relaxed">{rec.chiefComplaint || rec.description || 'Not documented'}</p>
                                                            </div>
                                                            <div>
                                                                <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-2 flex items-center gap-2">
                                                                    <span className="w-1 h-1 bg-gray-400 rounded-full"></span>
                                                                    Clinical Observations
                                                                </p>
                                                                <p className="text-xs font-semibold text-gray-600 leading-relaxed">{rec.historyOfPresentIllness || 'No detailed observations found.'}</p>
                                                            </div>
                                                        </div>
                                                        <div className="p-6 bg-gray-50/50 rounded-2xl border border-gray-100 space-y-4">
                                                            <div className="flex items-center gap-2 mb-2">
                                                                <ActivityIcon size={12} className="text-gray-400" />
                                                                <span className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Diagnostic Findings</span>
                                                            </div>
                                                            <div className="grid grid-cols-1 gap-4">
                                                                <div>
                                                                    <p className="text-[8px] font-black text-gray-300 uppercase mb-1">Intra-Oral Exam</p>
                                                                    <p className="text-[11px] font-bold text-gray-600 line-clamp-2">{rec.intraOralExamination || "—"}</p>
                                                                </div>
                                                                <div>
                                                                    <p className="text-[8px] font-black text-gray-300 uppercase mb-1">Extra-Oral Exam</p>
                                                                    <p className="text-[11px] font-bold text-gray-600 line-clamp-2">{rec.extraOralExamination || "—"}</p>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    {/* Prescriptions */}
                                                    {rec.medications && rec.medications.length > 0 && (
                                                        <div className="pt-6 border-t border-gray-50">
                                                            <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                                                                <PillIcon size={12} /> Prescribed Medications
                                                            </p>
                                                            <div className="flex flex-wrap gap-2">
                                                                {rec.medications.map((m: any, i: number) => (
                                                                    <div key={i} className="px-4 py-2 bg-gray-50 border border-gray-100 rounded-xl">
                                                                        <p className="text-[11px] font-black text-gray-800">{m.drug}</p>
                                                                        <p className="text-[9px] font-bold text-gray-400 uppercase mt-0.5">{m.dosage}</p>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {/* Vitals */}
                                                    {rec.vitalSigns && (
                                                        <div className="pt-6 border-t border-gray-50 grid grid-cols-4 md:grid-cols-8 gap-4">
                                                            {Object.entries(rec.vitalSigns).map(([label, val]: any) => val ? (
                                                                <div key={label} className="text-center">
                                                                    <p className="text-[8px] font-black text-gray-300 uppercase mb-1">{label}</p>
                                                                    <p className="text-xs font-black text-gray-800">{val}</p>
                                                                </div>
                                                            ) : null)}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
