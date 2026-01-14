"use client";

import "../styles/globals.css";
import SidebarClient from "@/components/SidebarClient";
import NavbarClient from "@/components/NavbarClient";
import { ReactNode, useState, useEffect } from "react";
import { Toaster } from "react-hot-toast";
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
  //  Load User
  // --------------------------
  useEffect(() => {
    const storedUser = localStorage.getItem("user");

    if (!storedUser && !isAuthPage) {
      router.replace("/login");
    } else if (storedUser) {
      setUser(JSON.parse(storedUser));
    }

    setLoading(false);
  }, [isAuthPage, router]);

  // --------------------------
  //  Screen Resize Listener
  // --------------------------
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
    Admin: ["", "patients", "appointments", "reports", "users", "services", "payments", "settings"],
    Doctor: ["", "patients", "appointments", "reports"],
    Reception: ["", "patients", "appointments"],
    "Lab Technician": ["", "reports", "patients"],
    Pharmacist: ["", "patients", "billing"],
  };

  const currentModule = pathname.split("/")[1];
  const role = user?.role?.name;

  const isAllowed =
    role &&
    (allowedRoutes[role]?.includes(currentModule) || currentModule === "unauthorized");

  // --------------------------
  //  Return Layout
  // --------------------------
  return (
    <html lang="en">
      <body className="bg-gray-50 h-screen w-screen overflow-hidden">

        {/* -------------------------
            LOGIN PAGE (Centered)
        -------------------------- */}
        {isAuthPage && (
          <div className="flex items-center justify-center h-full w-full p-4">
            {children}
          </div>
        )}

        {/* -------------------------
            LOADING SCREEN
        -------------------------- */}
        {!isAuthPage && loading && (
          <div className="flex items-center justify-center h-full w-full text-gray-600">
            Loading...
          </div>
        )}

        {/* -------------------------
            PERMISSION CHECK
        -------------------------- */}
        {!isAuthPage && !loading && !isAllowed && (
          <div className="flex items-center justify-center h-full w-full">
            Redirecting...
          </div>
        )}

        {/* -------------------------
            MAIN APPLICATION LAYOUT
        -------------------------- */}
        {!isAuthPage && !loading && isAllowed && (
          <div className="flex h-full w-full">
            <SidebarClient
              sidebarOpen={sidebarOpen}
              setSidebarOpen={setSidebarOpen}
              collapsed={sidebarCollapsed}
              isMobile={isMobile}
              userRole={role}
            />

            <div className="flex-1 flex flex-col overflow-hidden">
              <NavbarClient
                sidebarOpen={sidebarOpen}
                toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
                toggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
              />
              <main className="p-4 md:p-6 flex-1 overflow-auto">{children}</main>
            </div>
          </div>
        )}

        {/* -------------------------
            Toast Notifications
        -------------------------- */}
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              borderRadius: "8px",
              background: "#333",
              color: "#fff",
              fontSize: "14px",
            },
          }}
        />
      </body>
    </html>
  );
}
