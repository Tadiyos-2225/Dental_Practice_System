"use client";

import { useEffect, useState } from "react";
import {
  UserCircle2,
  Menu,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

interface NavbarClientProps {
  sidebarOpen: boolean;
  toggleSidebar: () => void;
  toggleCollapse: () => void;
}

export default function NavbarClient({
  sidebarOpen,
  toggleSidebar,
  toggleCollapse,
}: NavbarClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<{ name?: string; role?: string } | null>();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const data = localStorage.getItem("user");
    if (data) {
      try {
        const u = JSON.parse(data);
        setUser({
          name: u.username || u.name,
          role: u.role?.name || u.role || "No Role",
        });
      } catch {
        console.error("Invalid user data in storage");
      }
    }
  }, []);

  const logout = () => {
    localStorage.clear();
    sessionStorage.clear();
    router.push("/login");
  };

  return (
    <header className="flex justify-between items-center px-4 py-4 bg-white border-b">
      <div className="flex items-center gap-3">
        <button className="md:hidden p-2" onClick={toggleSidebar}>
          <Menu size={22} />
        </button>

        <button className="hidden md:block p-2" onClick={toggleCollapse}>
          {sidebarOpen ? <ChevronsLeft size={20} /> : <ChevronsRight size={20} />}
        </button>

        <h1 className="font-bold text-lg">Dental PMS</h1>
      </div>

      <div className="relative">
        <button
          onClick={() => setOpen((prev) => !prev)}
          className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-100"
        >
          <UserCircle2 size={26} />
          <div className="hidden sm:flex flex-col leading-tight">
            <span className="font-medium text-sm">{user?.name || "User"}</span>
            <span className="text-xs text-gray-500">{user?.role}</span>
          </div>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={{ duration: 0.15 }}
              className="absolute right-0 mt-2 w-44 bg-white border rounded-xl shadow-lg z-30"
            >
              <div className="px-4 py-3 border-b text-sm">
                <div className="font-semibold">{user?.name}</div>
                <div className="text-gray-500 text-xs">{user?.role}</div>
              </div>

              <button
                onClick={logout}
                className="w-full text-left flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50"
              >
                <LogOut size={16} />
                Logout
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
