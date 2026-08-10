"use client";

import "../styles/globals.css";
import SidebarClient from "@/components/SidebarClient";
import NavbarClient from "@/components/NavbarClient";
import { ReactNode, useState, useEffect } from "react";
import toast, { Toaster } from "react-hot-toast";
import { usePathname, useRouter } from "next/navigation";

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();

  const isAuthPage = pathname === "/login";

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // --------------------------
  //  Load User & Auth Guard
  // --------------------------
  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser && !isAuthPage) {
      router.replace("/login");
    } else if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        toast.error("User session corrupted.");
        router.replace("/login");
      }
    }
    setLoading(false);
  }, [isAuthPage, router]);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (mobile) setSidebarOpen(false);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // --------------------------
  //  Role Permissions
  // --------------------------
  const allowedRoutes: Record<string, string[]> = {
    Admin: ["", "patients", "appointments", "reports", "waiting-room", "users", "services", "payments", "lab", "settings", "case-review"],
    Super_admin: ["", "patients", "appointments", "reports", "waiting-room", "users", "services", "payments", "lab", "settings", "case-review"],
    Doctor: ["", "patients", "appointments", "waiting-room", "case-review"],
    Reception: ["", "patients", "appointments", "waiting-room","payments"],
    "Lab Technician": ["", "patients", "waiting-room", "case-review","lab"],
    Pharmacist: ["", "patients", "billing", "waiting-room"],
    Cashier: ["","patients","appointments", "payments", "reports"],
  };

  const currentModule = pathname.split("/")[1] || "";
  // Fix: Extracting name if role is an object, else using string
  const roleName = user?.role?.name || user?.role || "";

  // Fix: Logic to prevent sidebar from disappearing on base dashboard or authorized routes
  const isAllowed =
    isAuthPage ||
    (user && (pathname === "/" || allowedRoutes[roleName]?.includes(currentModule))) ||
    currentModule === "unauthorized";

  return (
    <html lang="en">
      <body className="bg-white h-screen w-screen overflow-hidden text-gray-900 print:overflow-visible print:h-auto">
        {isAuthPage ? (
          <div className="flex items-center justify-center h-full w-full print:h-auto">{children}</div>
        ) : loading ? (
          <div className="flex items-center justify-center h-full w-full bg-white">
            <div className="flex flex-col items-center gap-2">
              <div className="w-8 h-8 border-4 border-brand-blue border-t-transparent rounded-full animate-spin" />
              <p className="text-sm font-medium text-gray-500">Loading Dashboard...</p>
            </div>
          </div>
        ) : isAllowed ? (
          <div className="flex h-full w-full overflow-hidden print:overflow-visible print:h-auto print:block">
            <SidebarClient
              sidebarOpen={sidebarOpen}
              setSidebarOpen={setSidebarOpen}
              collapsed={sidebarCollapsed}
              isMobile={isMobile}
              userRole={roleName}
            />
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden bg-white print:overflow-visible print:block">
              <NavbarClient
                sidebarOpen={sidebarOpen}
                toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
                toggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
              />
              <main className="flex-1 overflow-auto bg-gray-50 p-4 md:p-6 print:p-0 print:overflow-visible">
                {children}
              </main>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-full w-full bg-white text-center">
            <div>
              <h2 className="text-xl font-bold">Access Denied</h2>
              <p className="text-gray-500">You don't have permission for this module ({currentModule}).</p>
              <button onClick={() => router.push("/")} className="mt-4 text-blue-600 underline">Back to Dashboard</button>
            </div>
          </div>
        )}
        <Toaster position="top-right" />
      </body>
    </html>
  );
}