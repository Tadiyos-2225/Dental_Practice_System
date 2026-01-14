"use client";

import { ReactNode, useState, useEffect } from "react";
import SidebarClient from "@/components/SidebarClient";
import NavbarClient from "@/components/NavbarClient";
import { Toaster } from "react-hot-toast";

interface SidebarLayoutProps {
  children: ReactNode;
}

export default function SidebarLayoutClient({ children }: SidebarLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return (
    <div className="flex h-screen bg-gray-50">
      <SidebarClient
        sidebarOpen={sidebarOpen}
        setSidebarOpen={setSidebarOpen}
        isMobile={isMobile}
        collapsed={sidebarCollapsed}
      />

      <div className="flex-1 flex flex-col overflow-auto transition-all duration-300">
        <NavbarClient
          sidebarOpen={sidebarOpen}
          toggleSidebar={() => setSidebarOpen((prev) => !prev)}
          toggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        />

        <main className="p-4 md:p-6">{children}</main>
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3500,
          style: {
            background: "#333",
            color: "#fff",
            borderRadius: "8px",
            fontSize: "14px",
          },
        }}
      />
    </div>
  );
}
