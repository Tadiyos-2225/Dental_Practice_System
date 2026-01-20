"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, User, Calendar, FileText, X, Layers, Users } from "lucide-react";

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

  const navItems = [
    { name: "Dashboard", href: "/", icon: <Home size={20} /> },
    { name: "Services", href: "/services", icon: <Layers size={20} />, roles: ["Admin", "Super_admin"] },
    { name: "Patients", href: "/patients", icon: <User size={20} />, roles: ["Admin", "Super_admin", "Doctor", "Reception"] },
    { name: "Appointments", href: "/appointments", icon: <Calendar size={20} />, roles: ["Admin", "Super_admin", "Doctor", "Reception"] },
    { name: "Payments", href: "/payments", icon: <FileText size={20} />, roles: ["Admin", "Super_admin"] },
    { name: "Reports", href: "/reports", icon: <FileText size={20} />, roles: ["Admin", "Super_admin", "Doctor"] },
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
          ${collapsed ? "w-20" : "w-64"} md:static md:translate-x-0 md:flex md:flex-col shadow-sm`}
      >
        <div className="flex items-center justify-between p-5 text-xl font-bold text-blue-700 border-b border-gray-50">
          {!collapsed && <span className="truncate">Dental PMS</span>}
          {isMobile && <button onClick={() => setSidebarOpen(false)}><X size={20} /></button>}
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
                    ? "bg-blue-50 text-blue-700 font-semibold" 
                    : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"}`}
              >
                <span className={`${active ? "text-blue-700" : "text-gray-400"}`}>
                  {item.icon}
                </span>
                {!collapsed && <span className="text-sm">{item.name}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}