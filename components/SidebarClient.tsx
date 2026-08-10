"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, User, Calendar, FileText, X, Layers, Users, Clock, MessageSquareIcon, UserCog, FlaskConical, Stethoscope } from "lucide-react";
import { io, Socket } from "socket.io-client";
import toast from "react-hot-toast";
import { BASE_API_URL, authFetch } from "@/lib/api";

interface SidebarClientProps {
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;
  isMobile: boolean;
  collapsed?: boolean;
  userRole?: string;
}

export default function SidebarClient({
  sidebarOpen,
  setSidebarOpen,
  isMobile,
  collapsed = false,
  userRole = "Admin",
}: SidebarClientProps) {
  const pathname = usePathname();
  const [unviewedLabs, setUnviewedLabs] = useState(0);
  const [doctorId, setDoctorId] = useState<string | null>(null);

  // Read doctor ID from localStorage for the "My Patients" link
  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      try {
        const user = JSON.parse(savedUser);
        const roleName = user?.role?.name || user?.role || "";
        if (roleName.toLowerCase() === "doctor") {
          setDoctorId(user.id);
        }
      } catch (e) {}
    }
  }, []);

  useEffect(() => {
    const fetchUnviewedCount = async () => {
      const savedUser = localStorage.getItem("user");
      if (savedUser) {
        const user = JSON.parse(savedUser);
        const roleName = user?.role?.name || user?.role || "";
        if (roleName.toLowerCase() === "doctor") {
          try {
            const res = await authFetch(`${BASE_API_URL}/lab/stats/unviewed/${user.id}`);
            const data = await res.json();
            setUnviewedLabs(data.count || 0);
          } catch (e) {
            console.error("Failed to load notifications", e);
            // Don't show toast to avoid annoying users
          }
        }
      }
    };

    fetchUnviewedCount();

    let socket: Socket | null = null;
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      const user = JSON.parse(savedUser);
      const roleName = user?.role?.name || user?.role || "";
      if (roleName.toLowerCase() === "doctor") {
        socket = io(BASE_API_URL);
        socket.on("connect", () => {
          socket?.emit("register_user", user.id);
        });
        socket.on("lab_completed", (data: any) => {
          toast.success(data.message, { icon: "🧪" });
          setUnviewedLabs(prev => prev + 1);
        });
      }
    }

    return () => {
      if (socket) socket.disconnect();
    };
  }, []);

  const navItems = [
    { name: "Dashboard", href: "/", icon: <Home size={20} /> }, // All roles
    { name: "Services", href: "/services", icon: <Layers size={20} />, roles: ["Admin", "Super_admin"] },
    { name: "Patients", href: "/patients", icon: <User size={20} />, roles: ["Admin", "Super_admin", "Reception", "Cashier", "Lab Technician"] },
    // Doctor-specific: navigate directly to their assigned patients list
    { name: "My Patients", href: doctorId ? `/patients/assigned/${doctorId}` : "/patients", icon: <Stethoscope size={20} />, roles: ["Doctor"] },
    { name: "Appointments", href: "/appointments", icon: <Calendar size={20} />, roles: ["Admin", "Super_admin", "Reception", "Doctor", "Cashier"] },
    { name: "Waiting Room", href: "/waiting-room", icon: <Clock size={20} />, roles: ["Admin", "Super_admin", "Reception", "Doctor"] },
    { name: "Case Review", href: "/case-review", icon: <MessageSquareIcon size={20} />, roles: ["Admin", "Super_admin", "Doctor", "Lab Technician"] },
    { name: "Lab", href: "/lab", icon: <FlaskConical size={20} />, roles: ["Admin", "Super_admin", "Lab Technician"] },
    { name: "Payments", href: "/payments", icon: <FileText size={20} />, roles: ["Admin", "Super_admin", "Cashier"] },
    { name: "Reports", href: "/reports", icon: <FileText size={20} />, roles: ["Admin", "Super_admin", "Cashier"] },
    { name: "User Management", href: "/users", icon: <Users size={20} />, roles: ["Admin", "Super_admin"] },
  ];

  // Filter based on user role provided by Layout
  const filteredNavItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  const isRouteActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <>
      {isMobile && sidebarOpen && (
        <div className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm" onClick={() => setSidebarOpen(false)} />
      )}

      <aside
        className={`fixed inset-y-0 left-0 bg-white border-r border-gray-200 z-50 transform transition-all duration-300 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          ${collapsed ? "w-20" : "w-64"} md:static md:translate-x-0 md:flex md:flex-col shadow-sm print:hidden`}
      >
        <div className="flex items-center justify-between p-5 text-xl font-extrabold text-brand-dark border-b border-gray-100">
          {!collapsed && <span className="truncate tracking-tight uppercase">Seben <span className="text-brand-blue">Dental Clinic</span></span>}
          {isMobile && <button onClick={() => setSidebarOpen(false)} className="text-gray-400 hover:text-brand-dark transition-colors"><X size={20} /></button>}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const active = isRouteActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => isMobile && setSidebarOpen(false)}
                className={`flex items-center gap-3 p-3 rounded-lg transition-all
                  ${active
                    ? "bg-brand-blue/5 text-brand-dark font-bold border-l-4 border-brand-blue translate-x-1"
                    : "text-gray-600 hover:bg-gray-50 hover:text-brand-dark group"}`}
              >
                <span className={`${active ? "text-brand-blue" : "text-gray-400 group-hover:text-brand-blue transition-colors"}`}>
                  {item.icon}
                </span>
                {!collapsed && (
                  <div className="flex items-center justify-between w-full">
                    <span className="text-sm">{item.name}</span>
                    {item.name === "Lab" && unviewedLabs > 0 && (
                      <span className="bg-red text-white text-[8px] font-black px-1.5 py-0.5 rounded-full shadow-sm animate-bounce">
                        {unviewedLabs}
                      </span>
                    )}
                  </div>
                )}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}