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
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // 🌙 Dark Mode State
  const [darkMode, setDarkMode] = useState(false);

  // Load Mode From LocalStorage
  useEffect(() => {
    const saved = localStorage.getItem("darkMode");
    if (saved === "true") setDarkMode(true);
  }, []);

  // Apply Theme
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("darkMode", "true");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("darkMode", "false");
    }
  }, [darkMode]);

  // Login Handler
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim() || !password.trim()) {
      setError("Please enter both email and password");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("http://localhost:9000/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (res.ok) {
         localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));

      window.location.href = "/";
      } else {
        const errorMap: Record<number, string> = {
          400: "Email and password are required",
          404: "User not found",
          401: "Invalid credentials",
          405: "User is not active",
        };
        setError(errorMap[res.status] || data.message || "Login failed");
      }
    } catch (err) {
      console.error(err);
      setError("Server error. Please try again later.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 
      bg-gradient-to-br from-indigo-50 to-white 
      dark:from-gray-900 dark:to-gray-800 transition-all">

      {/* Dark Mode Toggle */}
      <button
        onClick={() => setDarkMode(!darkMode)}
        className="absolute top-6 right-6 p-2 rounded-full 
        bg-gray-200 dark:bg-gray-700 
        hover:scale-110 transition-all"
      >
        {darkMode ? (
          <Sun size={22} className="text-yellow-300" />
        ) : (
          <Moon size={22} className="text-gray-700" />
        )}
      </button>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md p-8 rounded-2xl border 
        bg-white/90 dark:bg-gray-900 dark:border-gray-700 
        backdrop-blur-xl shadow-2xl transition-all"
      >
        {/* Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="bg-indigo-100 dark:bg-indigo-900 p-3 rounded-full mb-3">
            <LogIn size={32} className="text-indigo-600 dark:text-indigo-300" />
          </div>
          <h2 className="text-3xl font-bold text-gray-800 dark:text-white">
            Welcome Back
          </h2>
          <p className="text-gray-500 dark:text-gray-300 text-sm mt-1">
            Please sign in to continue
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleLogin} className="space-y-5">
          {/* Email */}
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2 rounded-lg 
                border dark:border-gray-600 
                bg-white dark:bg-gray-800 
                text-gray-700 dark:text-gray-200
                focus:ring-2 focus:ring-indigo-400 
                focus:outline-none transition-all"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm text-gray-600 dark:text-gray-300 mb-1">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-3 text-gray-400" size={18} />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-2 
                rounded-lg border dark:border-gray-600 
                bg-white dark:bg-gray-800 
                text-gray-700 dark:text-gray-200
                focus:ring-2 focus:ring-indigo-400 
                focus:outline-none transition-all"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-3 text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <p className="text-red-500 text-sm text-center -mt-2">{error}</p>
          )}

          {/* Submit */}
          <motion.button
            type="submit"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            className="w-full py-2.5 mt-2 
            bg-indigo-600 hover:bg-indigo-700 
            dark:bg-indigo-500 dark:hover:bg-indigo-600 
            text-white font-semibold rounded-lg 
            transition-all disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login"}
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
