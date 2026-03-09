"use client";

import { useEffect, useState } from "react";
import {
  UserCircle2,
  User,
  Menu,
  ChevronsLeft,
  ChevronsRight,
  LogOut,
  Key,
  X,
  Loader2,
  ShieldCheck,
  Eye,
  EyeOff,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { BASE_API_URL, authFetch } from "@/lib/api";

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
  const [user, setUser] = useState<{ name?: string; role?: string } | null>(null);
  const [open, setOpen] = useState(false);

  const primaryColor = "#DE183B"; // New primary brand red

  // Modal & Loading States
  const [showPwdModal, setShowPwdModal] = useState(false);
  const [pwdLoading, setPwdLoading] = useState(false);

  // Password Fields
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Visibility States
  const [showOld, setShowOld] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  // Load User Data
  useEffect(() => {
    const data = localStorage.getItem("user");
    if (data) {
      try {
        const u = JSON.parse(data);
        setUser({
          name: u.username || u.name || "User",
          role: u.role?.name || u.role || "No Role",
        });
      } catch (err) {
        console.error("Invalid user data in localStorage");
      }
    }
  }, []);

  const logout = () => {
    localStorage.clear();
    router.push("/login");
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword !== confirmPassword) return toast.error("New passwords do not match");
    if (newPassword.length < 6) return toast.error("New password must be at least 6 characters long");

    const token = localStorage.getItem("token");
    if (!token) return toast.error("Session expired. Please login again.");

    setPwdLoading(true);
    try {
      const res = await authFetch(`${BASE_API_URL}/auth/change_password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ oldPassword, newPassword, confirmPassword }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data?.message || `Server error: ${res.status}`);

      toast.success(data?.message || "Password updated successfully!");
      setShowPwdModal(false);
      setOldPassword(""); setNewPassword(""); setConfirmPassword("");
    } catch (err: any) {
      console.error("Change Password Error:", err);
      toast.error(err.message || "Network error. Check if backend is running.");
    } finally {
      setPwdLoading(false);
    }
  };

  const passwordFields = [
    { label: "Current Password", value: oldPassword, setValue: setOldPassword, show: showOld, setShow: setShowOld },
    { label: "New Password", value: newPassword, setValue: setNewPassword, show: showNew, setShow: setShowNew },
    { label: "Confirm Password", value: confirmPassword, setValue: setConfirmPassword, show: showConfirm, setShow: setShowConfirm },
  ];

  return (
    <>
      {/* Navbar */}
      <header className="flex justify-between items-center px-6 py-4 bg-brand-dark text-white border-b border-white/5 shadow-md print:hidden">
        <div className="flex items-center gap-4">
          <button className="md:hidden p-2 hover:bg-white/10 rounded-lg transition-colors" onClick={toggleSidebar} aria-label="Open sidebar">
            <Menu size={22} />
          </button>
          <button className="hidden md:block p-2 hover:bg-white/10 rounded-lg transition-colors text-gray-400 hover:text-white" onClick={toggleCollapse} aria-label="Toggle sidebar collapse">
            <ChevronsLeft size={20} className={sidebarOpen ? "" : "rotate-180 transition-transform"} />
          </button>
          <div className="flex items-center gap-2">
            <div className="text-brand-blue">
              <ChevronsLeft size={24} className="-rotate-45" />
            </div>
            <h1 className="font-bold text-xl tracking-tight uppercase">Seben <span className="text-brand-blue">Dental Clinic</span></h1>
          </div>
        </div>

        <div className="relative">
          <button onClick={() => setOpen(!open)} className="flex items-center gap-3 p-1 rounded-full hover:bg-white/10 transition-all border border-transparent hover:border-white/10" aria-label="User menu">
            <div className="hidden sm:flex flex-col leading-tight items-end mr-1">
              <span className="font-bold text-sm text-white">{user?.name}</span>
              <span className="text-[10px] font-black uppercase tracking-wider text-brand-yellow/80">{user?.role}</span>
            </div>
            <div className="bg-white/10 p-1 rounded-full border-2 border-brand-blue ring-2 ring-brand-blue/20">
              <UserCircle2 size={32} className="text-gray-200" />
            </div>
          </button>

          <AnimatePresence>
            {open && (
              <>
                <div className="fixed inset-0 z-20" onClick={() => setOpen(false)} />
                <motion.div
                  initial={{ opacity: 0, y: 10, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 10, scale: 0.95 }}
                  className="absolute right-0 mt-2 w-56 bg-brand-dark text-white border border-white/10 rounded-lg shadow-2xl z-30 overflow-hidden"
                >
                  <div className="p-3 border-b border-white/5 bg-white/5">
                    <p className="text-[10px] font-black uppercase tracking-[0.2em] px-2 text-gray-400">Account Settings</p>
                  </div>
                  <button onClick={() => { setShowPwdModal(true); setOpen(false); }} className="w-full text-left flex items-center gap-3 px-4 py-3.5 text-sm hover:bg-brand-blue/10 hover:text-brand-blue transition-colors group">
                    <Key size={16} className="text-gray-400 group-hover:text-brand-blue transition-colors" /> Change Password
                  </button>
                  <button onClick={logout} className="w-full text-left flex items-center gap-3 px-4 py-3.5 text-brand-blue hover:bg-brand-blue hover:text-white transition-colors group">
                    <LogOut size={16} className="group-hover:text-white transition-colors" /> Logout
                  </button>
                </motion.div>
              </>
            )}
          </AnimatePresence>
        </div>
      </header>

      {/* Change Password Modal */}
      <AnimatePresence>
        {showPwdModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowPwdModal(false)} className="absolute inset-0 bg-black/40 backdrop-blur-sm" />

            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="relative w-full max-w-sm bg-brand-dark text-white rounded-3xl shadow-2xl p-8 z-10 border border-white/10">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[rgba(222,24,59,0.1)] rounded-xl">
                    <ShieldCheck className="text-[#DE183B]" size={24} />
                  </div>
                  <h2 className="text-xl font-extrabold uppercase tracking-tight">Security</h2>
                </div>
                <button onClick={() => setShowPwdModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors" aria-label="Close modal"><X size={20} /></button>
              </div>

              <form onSubmit={handleChangePassword} className="space-y-5">
                {passwordFields.map((field, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <label className="text-[11px] font-bold uppercase tracking-widest ml-1 text-gray-300">{field.label}</label>
                    <div className="relative group">
                      <input
                        type={field.show ? "text" : "password"}
                        required
                        value={field.value}
                        onChange={(e) => field.setValue(e.target.value)}
                        className="w-full px-4 py-3 rounded-xl border border-white/10 focus:border-brand-blue focus:ring-4 focus:ring-brand-blue/10 outline-none transition-all bg-brand-dark text-white"
                      />
                      <button type="button" onClick={() => field.setShow(!field.show)} className="absolute right-3 top-3.5 text-gray-300 hover:text-[#DE183B] transition-colors" aria-label={`Toggle ${field.label}`}>
                        {field.show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={pwdLoading}
                  className="w-full py-4 bg-[#DE183B] hover:bg-opacity-90 text-white font-bold rounded-2xl shadow-lg shadow-[#DE183B]/20 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:shadow-none active:scale-95"
                >
                  {pwdLoading ? <Loader2 size={20} className="animate-spin" /> : "Update Password"}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
