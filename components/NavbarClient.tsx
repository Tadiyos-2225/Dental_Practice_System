"use client";

import { useEffect, useState } from "react";
import {
  UserCircle2,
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

  const primaryColor = "#1ABC9C"; // Accent color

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
      const res = await fetch("http://localhost:9000/auth/change_password", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`, 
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
      <header className="flex justify-between items-center px-4 py-4 bg-gray-700 text-white border-b shadow-sm">
        <div className="flex items-center gap-3">
          <button className="md:hidden p-2 hover:bg-gray-600 rounded-lg transition-colors" onClick={toggleSidebar} aria-label="Open sidebar">
            <Menu size={22} />
          </button>
          <button className="hidden md:block p-2 hover:bg-gray-600 rounded-lg transition-colors" onClick={toggleCollapse} aria-label="Toggle sidebar collapse">
            {sidebarOpen ? <ChevronsLeft size={20} /> : <ChevronsRight size={20} />}
          </button>
          <h1 className="font-bold text-lg tracking-tight">Dental PMS</h1>
        </div>

        <div className="relative">
          <button onClick={() => setOpen(!open)} className="flex items-center gap-3 p-1.5 pr-3 rounded-xl hover:bg-gray-600 border border-transparent hover:border-gray-500 transition-all" aria-label="User menu">
            <div className="bg-gray-500 p-1.5 rounded-lg text-white">
              <UserCircle2 size={24} />
            </div>
            <div className="hidden sm:flex flex-col leading-tight items-start">
              <span className="font-bold text-sm">{user?.name}</span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[rgba(26,188,156,1)]">{user?.role}</span>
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
                  className="absolute right-0 mt-2 w-56 bg-gray-700 text-white border border-gray-600 rounded-2xl shadow-xl z-30 overflow-hidden"
                >
                  <div className="p-3 border-b border-gray-600 bg-gray-600/50">
                    <p className="text-xs font-semibold uppercase px-2 text-gray-300">Account Settings</p>
                  </div>
                  <button onClick={() => { setShowPwdModal(true); setOpen(false); }} className="w-full text-left flex items-center gap-3 px-4 py-3 text-sm hover:bg-[rgba(26,188,156,0.1)] hover:text-[rgba(26,188,156,1)] transition-colors">
                    <Key size={16} /> Change Password
                  </button>
                  <button onClick={logout} className="w-full text-left flex items-center gap-3 px-4 py-3 text-red-500 hover:bg-red-600 hover:text-white transition-colors">
                    <LogOut size={16} /> Logout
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
            
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="relative w-full max-w-sm bg-gray-700 text-white rounded-3xl shadow-2xl p-8 z-10 border border-gray-600">
              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-[rgba(26,188,156,0.1)] rounded-xl">
                    <ShieldCheck className="text-[rgba(26,188,156,1)]" size={24} />
                  </div>
                  <h2 className="text-xl font-extrabold">Security</h2>
                </div>
                <button onClick={() => setShowPwdModal(false)} className="p-2 hover:bg-gray-600 rounded-full transition-colors" aria-label="Close modal"><X size={20} /></button>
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
                        className="w-full px-4 py-3 rounded-xl border border-gray-600 focus:border-[rgba(26,188,156,1)] focus:ring-4 focus:ring-[rgba(26,188,156,0.1)] outline-none transition-all bg-gray-700 text-white" 
                      />
                      <button type="button" onClick={() => field.setShow(!field.show)} className="absolute right-3 top-3.5 text-gray-300 hover:text-[rgba(26,188,156,1)] transition-colors" aria-label={`Toggle ${field.label}`}>
                        {field.show ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>
                ))}

                <button
                  type="submit"
                  disabled={pwdLoading}
                  className="w-full py-4 bg-[rgba(26,188,156,1)] hover:bg-[rgba(26,188,156,0.9)] text-white font-bold rounded-2xl shadow-lg shadow-[rgba(26,188,156,0.2)] transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-50 disabled:shadow-none active:scale-95"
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
