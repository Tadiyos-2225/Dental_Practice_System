"use client";

import { useEffect, useState } from "react";
import api from "../../lib/api";
import {
    Users,
    Clock,
    Stethoscope,
    RefreshCw,
    Search,
    CheckCircle2,
    Timer,
    Play
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

interface Patient {
    id: string;
    firstName: string;
    lastName: string;
    assignedDoctor?: {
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

export default function WaitingRoomPage() {
    const [appointments, setAppointments] = useState<Appointment[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [user, setUser] = useState<any>(null);
    const router = useRouter();
    const [statusFilter, setStatusFilter] = useState<string>("All"); // All | Waiting | In-Progress
    const [viewFilter, setViewFilter] = useState<string>("All"); // All | Mine

    const fetchAppointments = async () => {
        try {
            setLoading(true);
            const res = await api.get("/appointments");
            const data: Appointment[] = res.data;

            // Filter for appointments that are either waiting or in progress
            // We show them regardless of appointmentDate if they are currently checked in
            const waitingList = data.filter(a => {
                return ["Waiting", "In-Progress"].includes(a.checkInStatus);
            }).sort((a, b) => {
                // Sort by check-in time (earliest first)
                if (!a.checkInTime) return 1;
                if (!b.checkInTime) return -1;
                return new Date(a.checkInTime).getTime() - new Date(b.checkInTime).getTime();
            });

            setAppointments(waitingList);
        } catch (error) {
            console.error("Failed to fetch waiting room data", error);
            toast.error("Waiting room data failed to sync.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const savedUser = localStorage.getItem("user");
        if (savedUser) setUser(JSON.parse(savedUser));
        fetchAppointments();

        // Auto-refresh every 30 seconds
        const interval = setInterval(fetchAppointments, 30000);
        return () => clearInterval(interval);
    }, []);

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

    return (
        <div className="p-8 space-y-8 bg-[#FBFBFB] min-h-screen">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                <div>
                    <h1 className="text-3xl font-extrabold text-brand-dark flex items-center gap-3">
                        <Users className="text-brand-blue" size={32} /> Central Waiting Room
                    </h1>
                    <p className="text-gray-400 font-medium mt-1">Real-time patient flow and queue management</p>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                    {/* View Filter */}
                    <div className="flex bg-white p-1 rounded-xl border border-gray-100 shadow-sm">
                        <button
                            onClick={() => setViewFilter("All")}
                            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewFilter === "All" ? 'bg-black text-white' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            All Patients
                        </button>
                        <button
                            onClick={() => setViewFilter("Mine")}
                            className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${viewFilter === "Mine" ? 'bg-blue text-white' : 'text-gray-400 hover:text-gray-600'}`}
                        >
                            My patients
                        </button>
                    </div>

                    {/* Status Filter */}
                    <div className="flex bg-white p-1 rounded-xl border border-gray-100 shadow-sm">
                        {["All", "Waiting", "In-Progress"].map(s => (
                            <button
                                key={s}
                                onClick={() => setStatusFilter(s)}
                                className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-widest transition-all ${statusFilter === s ? 'bg-gray-100 text-gray-900' : 'text-gray-400 hover:text-gray-600'}`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>

                    <div className="relative">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search patient..."
                            className="pl-10 pr-4 py-2 bg-white border border-gray-100 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue/20 transition-all w-64 shadow-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <button
                        onClick={fetchAppointments}
                        className="p-2.5 bg-white border border-gray-100 rounded-xl hover:bg-gray-50 transition-all shadow-sm group"
                    >
                        <RefreshCw className={`text-gray-400 group-hover:text-blue transition-all ${loading ? 'animate-spin' : ''}`} size={20} />
                    </button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                {/* Summary Stats */}
                <div className="lg:col-span-1 space-y-6">
                    <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                        <h3 className="text-xs font-black uppercase tracking-widest text-gray-400 mb-6 font-blue">Queue Overview</h3>
                        <div className="space-y-4">
                            <div className="flex justify-between items-center bg-blue/5 p-4 rounded-2xl">
                                <span className="text-sm font-bold text-gray-600">Total Waiting</span>
                                <span className="text-2xl font-black text-blue">{appointments.filter(a => a.checkInStatus === "Waiting").length}</span>
                            </div>
                            <div className="flex justify-between items-center bg-green/5 p-4 rounded-2xl">
                                <span className="text-sm font-bold text-gray-600">In Progress</span>
                                <span className="text-2xl font-black text-green">{appointments.filter(a => a.checkInStatus === "In-Progress").length}</span>
                            </div>
                        </div>
                    </div>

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
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-50">
                                {loading && appointments.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-400 font-bold italic">
                                            Refreshing queue...
                                        </td>
                                    </tr>
                                ) : filteredAppointments.length === 0 ? (
                                    <tr>
                                        <td colSpan={6} className="px-6 py-12 text-center text-gray-400 font-bold italic">
                                            No patients in the queue right now.
                                        </td>
                                    </tr>
                                ) : (
                                    filteredAppointments.map((appt) => {
                                        const isMyPatient = user?.username === appt.patient.assignedDoctor?.username;
                                        return (
                                            <tr key={appt.id} className={`hover:bg-gray-50/50 transition-all ${isMyPatient ? 'bg-blue/5' : ''}`}>
                                                <td className="px-6 py-5">
                                                    <p className="font-bold text-gray-900 group-hover:text-blue transition-all">
                                                        {appt.patient.firstName} {appt.patient.lastName}
                                                        {isMyPatient && <span className="ml-2 text-[8px] bg-blue text-white px-1.5 py-0.5 rounded-full uppercase tracking-tighter">My Patient</span>}
                                                    </p>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <div className="flex items-center gap-2 text-gray-600 font-medium">
                                                        <Stethoscope size={14} className="text-gray-300" />
                                                        {appt.service.name}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-gray-500 font-bold">
                                                    {appt.checkInTime ? new Date(appt.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "-"}
                                                </td>
                                                <td className="px-6 py-5">
                                                    <span className={`flex items-center gap-1.5 font-black text-[11px] ${parseInt(getWaitTime(appt.checkInTime)) > 30 ? 'text-red' : 'text-green'
                                                        }`}>
                                                        <Timer size={14} />
                                                        {getWaitTime(appt.checkInTime)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-5">
                                                    <p className="text-gray-600 font-bold text-sm">Dr. {appt.patient.assignedDoctor?.username || "Pending"}</p>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    <div className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${appt.checkInStatus === "Waiting"
                                                        ? "bg-yellow-500 text-yellow-700 border border-yellow-200"
                                                        : "bg-green-50 text-green border border-green-200"
                                                        }`}>
                                                        <div className={`w-1.5 h-1.5 rounded-full ${appt.checkInStatus === "Waiting" ? 'bg-yellow-5000 animate-pulse' : 'bg-green'}`}></div>
                                                        {appt.checkInStatus}
                                                    </div>
                                                </td>
                                                <td className="px-6 py-5 text-right">
                                                    {isMyPatient && (
                                                        <button
                                                            onClick={() => router.push(`/patients/assigned/${user.id}?consult=${appt.patient.id}`)}
                                                            className="px-4 py-2 bg-blue text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-opacity-90 transition-all flex items-center gap-2 ml-auto shadow-lg shadow-blue/20 active:scale-95"
                                                        >
                                                            <Play size={14} fill="currentColor" /> Treat Now
                                                        </button>
                                                    )}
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
        </div>
    );
}
