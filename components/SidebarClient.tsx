"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  User,
  Calendar,
  FileText,
  X,
  Layers,
  Users,
} from "lucide-react";

interface SidebarClientProps {
  sidebarOpen: boolean;
  setSidebarOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isMobile: boolean;
  collapsed?: boolean;
  userRole?: string; // Added role for access control
}

interface NavItem {
  name: string;
  href: string;
  icon: React.ReactNode;
  roles?: string[]; // Roles that can access this item
}

export default function SidebarClient({
  sidebarOpen,
  setSidebarOpen,
  isMobile,
  collapsed = false,
  userRole = "admin", // Default role
}: SidebarClientProps) {
  const pathname = usePathname();

  // ✅ Define navigation items and role-based visibility
  const navItems: NavItem[] = [
    { name: "Dashboard", href: "/", icon: <Home size={20} /> },
    { name: "Services", href: "/services", icon: <Layers size={20} />, roles: ["Admin", "Super_admin"] },
    { name: "Patients", href: "/patients", icon: <User size={20} />, roles: ["Admin", "Super_admin", "Doctor"] },
    { name: "Appointments", href: "/appointments", icon: <Calendar size={20} />},
    { name: "Payments", href: "/payments", icon: <FileText size={20} />, roles: ["Admin", "Super_admin"] },
    { name: "Reports", href: "/reports", icon: <FileText size={20} />,},
    { name: "User Management", href: "/users", icon: <Users size={20} />, roles: ["Admin", "Super_admin"] },
    // { name: "Assigned Patients", href: "/patients/assigned/:doctorId", icon: <Users size={20} />, roles: ["Doctor"] },
    
  ];

  // ✅ Filter based on role
  const filteredNavItems = navItems.filter(
    (item) => !item.roles || item.roles.includes(userRole)
  );

  const handleLinkClick = () => {
    if (isMobile) setSidebarOpen(false);
  };

  return (
    <>
      {/* Overlay for mobile */}
      {isMobile && sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-25 z-20"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 bg-white border-r border-gray-200 z-30 transform transition-all duration-300 ease-in-out
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          ${collapsed ? "w-20" : "w-64"} md:static md:flex md:flex-col shadow-sm`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 text-xl font-bold text-blue-800">
          {!collapsed && <span>Dental PMS</span>}
          {isMobile && (
            <button className="md:hidden" onClick={() => setSidebarOpen(false)}>
              <X size={20} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-2 py-2 overflow-y-auto">
          {filteredNavItems.map((item) => {
            const isActive = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={handleLinkClick}
                className={`flex items-center gap-3 p-3 mb-2 rounded-md transition-colors duration-150 ${
                  isActive
                    ? "bg-blue-50 text-blue-600 font-semibold"
                    : "text-gray-700 hover:bg-gray-100"
                }`}
              >
                {item.icon}
                {!collapsed && <span>{item.name}</span>}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
