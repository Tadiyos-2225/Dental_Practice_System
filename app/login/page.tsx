"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  LogIn,
  Moon,
  Sun,
  Loader2,
  Stethoscope,
} from "lucide-react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { BASE_API_URL } from "@/lib/api";
import Image from "next/image";

export default function LoginPage() {
  const router = useRouter();

  // Form state
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  // Theme state
  const [darkMode, setDarkMode] = useState(false);

  // Load theme from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("darkMode");
    if (saved === "true") setDarkMode(true);
  }, []);

  // Apply theme to document
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("darkMode", String(darkMode));
  }, [darkMode]);

  // Handle login request
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return toast.error("Please fill in all fields.");
    setLoading(true);

    try {
      const res = await fetch(`${BASE_API_URL}/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message || "Invalid credentials");

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      toast.success("Welcome back!");
      router.replace("/");
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Check CapsLock state
  const checkCapsLock = (e: React.KeyboardEvent) => {
    setCapsLockOn(e.getModifierState("CapsLock"));
  };

  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950 transition-colors duration-500 overflow-hidden">

      {/* Left Side Illustration */}
      <div className="hidden lg:flex lg:w-1/2 bg-black/85 relative overflow-hidden items-center justify-center border-r border-white/5">
        <div className="absolute inset-0 opacity-10">
          <svg className="h-full w-full" fill="currentColor" viewBox="0 0 100 100" preserveAspectRatio="none">
            <path d="M0 0 L100 0 L100 100 Z" />
          </svg>
        </div>
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="relative z-10 text-center text-white p-12"
        >
          <div className="inline-flex p-3 bg-white backdrop-blur-md rounded-2xl mb-8 border border-white/20 shadow-2xl shadow-red/20">
            <Image
              src="/logo.png"
              alt="Dalian Specialty Dental Clinic logo"
              width={180}
              height={180}
              priority
              className="h-44 w-44 object-contain"
            />
          </div>
          <h2 className="text-4xl font-extrabold mb-4 tracking-tight">Dalian Specialty Dental Clinic</h2>
          <p className="text-gray-400 text-lg max-w-md mx-auto leading-relaxed">
            Experience the future of clinical operations with our state-of-the-art management system.
          </p>
        </motion.div>
      </div>

      {/* Right Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 relative">


        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="w-full max-w-lg"
        >
          {/* Mobile Logo */}
          <div className="mb-10 lg:hidden flex flex-col items-center">
            <div className="bg-white p-2 rounded-2xl mb-4 shadow-lg border border-gray-100">
              <Image
                src="/logo.png"
                alt="Dalian Specialty Dental Clinic logo"
                width={88}
                height={88}
                priority
                className="h-20 w-20 object-contain"
              />
            </div>
            <h1 className="text-3xl font-bold text-brand-dark tracking-tight">Dalian Dental</h1>
          </div>

          {/* Form Header */}
          <div className="mb-8">
            <h2 className="text-3xl font-extrabold text-gray-900 dark:text-white mb-2">Sign In</h2>
            <p className="text-gray-500 dark:text-gray-400 font-medium">Please enter your credentials.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-6" autoComplete="on">
            {/* Email Field */}
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-semibold text-gray-700 dark:text-gray-300 ml-1">Email Address</label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-blue transition-colors" size={20} />
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@dentist.com"
                  className="w-full pl-12 pr-4 py-4 rounded-2xl border border-gray-100 bg-white text-brand-dark focus:ring-4 focus:ring-brand-blue/10 focus:border-brand-blue outline-none transition-all font-medium placeholder:text-gray-300"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label htmlFor="password" className="text-sm font-semibold text-gray-700 ml-1">Password</label>
                <a href="#" className="text-sm font-bold text-brand-blue hover:text-brand-dark transition-opacity">Forgot password?</a>
              </div>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-brand-blue transition-colors" size={20} />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyUp={checkCapsLock}
                  placeholder="••••••••"
                  className="w-full pl-12 pr-12 py-4 rounded-2xl border border-gray-100 bg-white text-brand-dark focus:ring-4 focus:ring-brand-blue/10 focus:border-brand-blue outline-none transition-all font-medium placeholder:text-gray-300"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {capsLockOn && (
                <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-1 text-amber-600 dark:text-amber-500 text-xs font-bold mt-2 ml-1">
                  Caps Lock is ON
                </motion.div>
              )}
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-4 bg-brand-blue hover:bg-brand-dark text-white font-extrabold rounded-xl shadow-xl shadow-brand-blue/20 transition-all active:scale-[0.98] disabled:opacity-50 flex justify-center items-center gap-3 text-lg border border-white/5"
            >
              {loading ? <Loader2 className="w-6 h-6 animate-spin text-white/50" /> : <>Sign In <LogIn size={20} className="text-white/80" /></>}
            </button>
          </form>

          {/* Footer */}
          <p className="text-center mt-10 text-gray-500 dark:text-gray-500 text-sm">
            © 2026 Dalian Specialty Dental Clinic. All rights reserved.
          </p>
        </motion.div>
      </div>
    </div>
  );
}
