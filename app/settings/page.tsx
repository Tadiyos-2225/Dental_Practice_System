"use client";

import { useEffect, useState } from "react";
import { User, Shield, Bell, Palette, Save, UserCog, Mail, ShieldCheck, Clock } from "lucide-react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";

export default function SettingsPage() {
    const [user, setUser] = useState<any>(null);
    const [activeTab, setActiveTab] = useState("profile");

    const handleSavePreferences = () => {
        toast.success("Preferences saved successfully!");
    };

    useEffect(() => {
        const storedUser = localStorage.getItem("user");
        if (storedUser) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                toast.error("User session corrupted.");
            }
        }
    }, []);

    const tabs = [
        { id: "profile", name: "My Profile", icon: <User size={18} /> },
        { id: "security", name: "Security", icon: <Shield size={18} /> },
        { id: "notifications", name: "Notifications", icon: <Bell size={18} /> },
        { id: "appearance", name: "Appearance", icon: <Palette size={18} /> },
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
            {/* Header */}
            <div>
                <h1 className="text-3xl font-extrabold text-brand-dark flex items-center gap-3">
                    <UserCog className="text-brand-blue" size={32} /> Account Settings
                </h1>
                <p className="text-gray-500 mt-2 font-medium">Manage your personal information and clinical preferences.</p>
            </div>

            <div className="flex flex-col md:flex-row gap-8">
                {/* Sidebar Tabs */}
                <div className="w-full md:w-64 space-y-1">
                    {tabs.map((tab) => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold transition-all ${activeTab === tab.id
                                ? "bg-brand-blue text-white shadow-lg shadow-brand-blue/20"
                                : "text-gray-500 hover:bg-white hover:text-brand-dark border border-transparent hover:border-gray-100"
                                }`}
                        >
                            {tab.icon}
                            {tab.name}
                        </button>
                    ))}
                </div>

                {/* Content Area */}
                <div className="flex-1 bg-white rounded-3xl border border-gray-100 shadow-sm overflow-hidden min-h-[500px]">
                    <div className="p-8">
                        {activeTab === "profile" && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-8">
                                <div className="flex items-center gap-6">
                                    <div className="w-24 h-24 bg-brand-dark rounded-3xl flex items-center justify-center text-white text-3xl font-black ring-4 ring-brand-blue/10 border-4 border-white shadow-xl">
                                        {user?.username?.charAt(0).toUpperCase() || "S"}
                                    </div>
                                    <div>
                                        <h2 className="text-2xl font-black text-brand-dark">{user?.username}</h2>
                                        <p className="text-brand-blue font-bold uppercase tracking-widest text-xs mt-1">{user?.role}</p>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4">
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-1">Full Name</label>
                                        <div className="relative">
                                            <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                            <input
                                                type="text"
                                                readOnly
                                                value={user?.username || "N/A"}
                                                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-100 text-brand-dark font-bold focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-xs font-black uppercase tracking-widest text-gray-400 ml-1">Email Address</label>
                                        <div className="relative">
                                            <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" size={18} />
                                            <input
                                                type="email"
                                                readOnly
                                                value={user?.email || "staff@daliandental.com"}
                                                className="w-full pl-12 pr-4 py-3.5 rounded-2xl bg-gray-50 border border-gray-100 text-brand-dark font-bold focus:outline-none"
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="p-6 rounded-3xl bg-brand-yellow/30 border border-brand-yellow flex items-start gap-4">
                                    <div className="p-2 bg-brand-yellow rounded-xl text-brand-dark/60">
                                        <ShieldCheck size={20} />
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-brand-dark">Clinical Authorization</h4>
                                        <p className="text-sm text-gray-600 mt-1 leading-relaxed">
                                            Your account is authorized as **{user?.role}** at Dalian Specialty Dental Clinic. If you believe your permissions are incorrect, please contact your IT administrator.
                                        </p>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === "security" && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                                <h3 className="text-lg font-black text-brand-dark">Security Settings</h3>
                                <div className="space-y-4">
                                    <div className="p-6 rounded-3xl border border-gray-100 flex items-center justify-between hover:bg-gray-50 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-red-50 text-brand-red rounded-2xl">
                                                <Shield size={20} />
                                            </div>
                                            <div>
                                                <p className="font-bold text-brand-dark">Change Password</p>
                                                <p className="text-xs text-gray-500 mt-0.5">Recommended every 90 days for safety.</p>
                                            </div>
                                        </div>
                                        <button className="text-brand-blue font-black uppercase tracking-widest text-[10px] hover:underline">Update Now</button>
                                    </div>

                                    <div className="p-6 rounded-3xl border border-gray-100 flex items-center justify-between hover:bg-gray-50 transition-colors">
                                        <div className="flex items-center gap-4">
                                            <div className="p-3 bg-blue-50 text-blue rounded-2xl">
                                                <Clock size={20} />
                                            </div>
                                            <div>
                                                <p className="font-bold text-brand-dark">Login Session</p>
                                                <p className="text-xs text-gray-500 mt-0.5">You are currently logged in from this browser.</p>
                                            </div>
                                        </div>
                                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">Active</span>
                                    </div>
                                </div>
                            </motion.div>
                        )}

                        {activeTab === "notifications" && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex flex-col items-center justify-center py-12 text-center space-y-4">
                                <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center text-gray-400">
                                    <Bell size={32} />
                                </div>
                                <h3 className="text-lg font-black text-brand-dark">Notification Center</h3>
                                <p className="text-gray-500 max-w-xs mx-auto text-sm">Real-time alerts for lab completions and appointment updates are currently managed globally.</p>
                            </motion.div>
                        )}

                        {activeTab === "appearance" && (
                            <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="space-y-6">
                                <h3 className="text-lg font-black text-brand-dark">Theme & Branding</h3>
                                <p className="text-sm text-gray-500 leading-relaxed">
                                    Your interface is optimized for the **Dalian Specialty Dental Clinic** corporate identity.
                                </p>
                                <div className="grid grid-cols-2 gap-4">
                                    <div className="p-4 rounded-2xl border-2 border-brand-blue bg-brand-dark text-white">
                                        <p className="text-[10px] font-black uppercase tracking-widest">Dark Mode (Default)</p>
                                        <div className="mt-4 flex gap-2">
                                            <div className="w-4 h-4 rounded-full bg-brand-blue" />
                                            <div className="w-4 h-4 rounded-full bg-brand-yellow" />
                                        </div>
                                    </div>
                                    <div className="p-4 rounded-2xl border border-gray-100 opacity-50 cursor-not-allowed">
                                        <p className="text-[10px] font-black uppercase tracking-widest">Light Mode</p>
                                        <div className="mt-4 flex gap-2">
                                            <div className="w-4 h-4 rounded-full bg-gray-300" />
                                            <div className="w-4 h-4 rounded-full bg-gray-200" />
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        )}
                    </div>

                    <div className="px-8 py-5 bg-gray-50 border-t border-gray-100 flex justify-end">
                        <button
                            onClick={handleSavePreferences}
                            className="flex items-center gap-2 bg-brand-dark text-white px-6 py-2.5 rounded-xl font-bold text-sm shadow-xl shadow-brand-dark/10 hover:bg-opacity-90 active:scale-95 transition-all"
                        >
                            <Save size={18} /> Save Preferences
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
