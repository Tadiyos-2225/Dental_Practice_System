'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'
import { PlusIcon, Trash2Icon } from 'lucide-react'

interface Service {
    id: number
    name: string
    price: number
    serviceType?: "Treatment" | "Lab"
}

interface ProceduresTabProps {
    services: Service[]
}

export default function ProceduresTab({ services }: ProceduresTabProps) {
    const { formData, setFormData, activeSubSection, setActiveSubSection } = useConsultation()

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex flex-col gap-6">
                <div className="space-y-1">
                    <h3 className="text-2xl font-black text-gray-900">Clinical Work & Planning</h3>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Manage procedures performed today and plan future treatments</p>
                </div>

                <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
                    <button
                        type="button"
                        onClick={() => setActiveSubSection("today")}
                        className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubSection === "today" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                    >
                        Performed Today
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSubSection("plan")}
                        className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubSection === "plan" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                    >
                        Future Treatment Plan
                    </button>
                </div>
            </div>

            {activeSubSection === "today" ? (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Procedures Completed This Session</h4>
                        <button
                            type="button"
                            onClick={() => setFormData({
                                ...formData,
                                procedures: [...formData.procedures, { name: "", notes: "", cost: 0, date: new Date().toISOString() }]
                            })}
                            className="px-5 py-2.5 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                        >
                            <PlusIcon size={14} /> Add Procedure
                        </button>
                    </div>

                    <div className="space-y-4">
                        {formData.procedures.map((p, idx) => (
                            <div key={idx} className="p-6 bg-gray-50 border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-6 relative group">
                                <button
                                    type="button"
                                    onClick={() => {
                                        const newProcs = [...formData.procedures];
                                        newProcs.splice(idx, 1);
                                        setFormData({ ...formData, procedures: newProcs });
                                    }}
                                    className="absolute -top-2 -right-2 bg-white h-8 w-8 rounded-full border border-gray-100 text-gray-400 hover:text-gray-900 transition-all shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100"
                                >
                                    <Trash2Icon size={14} />
                                </button>

                                <div className="md:col-span-4 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Select From Catalog</label>
                                    <select
                                        className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold appearance-none"
                                        value={services.find(s => s.name === p.name)?.id || ""}
                                        onChange={e => {
                                            const service = services.find(s => s.id === parseInt(e.target.value));
                                            const newProcs = [...formData.procedures];
                                            newProcs[idx] = {
                                                ...newProcs[idx],
                                                name: service?.name || "",
                                                cost: service?.price || 0
                                            };
                                            setFormData({ ...formData, procedures: newProcs });
                                        }}
                                    >
                                        <option value="">Custom Procedure...</option>
                                        {services.filter(s => s.serviceType === 'Treatment').map(s => (
                                            <option key={s.id} value={s.id}>{s.name} — Birr {s.price}</option>
                                        ))}
                                    </select>
                                </div>

                                <div className="md:col-span-4 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Procedure Name (Custom)</label>
                                    <input
                                        placeholder="Name..."
                                        value={p.name || ""}
                                        onChange={e => {
                                            const newProcs = [...formData.procedures];
                                            newProcs[idx].name = e.target.value;
                                            setFormData({ ...formData, procedures: newProcs });
                                        }}
                                        className="w-full p-3 bg-white border border-gray-100 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                                    />
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Net Cost (Birr)</label>
                                    <div className="relative">
                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-black">Br</span>
                                        <input
                                            type="number"
                                            value={p.cost ?? 0}
                                            onChange={e => {
                                                const newProcs = [...formData.procedures];
                                                newProcs[idx].cost = parseFloat(e.target.value) || 0;
                                                setFormData({ ...formData, procedures: newProcs });
                                            }}
                                            className="w-full p-3 pl-6 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                        />
                                    </div>
                                </div>

                                <div className="md:col-span-12 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Clinical Notes</label>
                                    <input
                                        placeholder="Additional details..."
                                        value={p.notes || ""}
                                        onChange={e => {
                                            const newProcs = [...formData.procedures];
                                            newProcs[idx].notes = e.target.value;
                                            setFormData({ ...formData, procedures: newProcs });
                                        }}
                                        className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Proposed Future Interventions</h4>
                        <button
                            type="button"
                            onClick={() => setFormData({
                                ...formData,
                                treatmentPlan: [...formData.treatmentPlan, { plannedProcedure: "", estimatedCost: 0, priority: "Medium" }]
                            })}
                            className="px-5 py-2.5 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                        >
                            <PlusIcon size={14} /> Add Planning Item
                        </button>
                    </div>

                    <div className="space-y-4">
                        {formData.treatmentPlan.map((item, idx) => {
                            const matchedService = services.find(s => s.name === item.plannedProcedure);
                            const total = (item.estimatedCost || 0) - (item.discount || 0);

                            return (
                                <div key={idx} className="p-6 bg-white border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-6 relative group shadow-sm">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newPlan = [...formData.treatmentPlan];
                                            newPlan.splice(idx, 1);
                                            setFormData({ ...formData, treatmentPlan: newPlan });
                                        }}
                                        className="absolute -top-2 -right-2 bg-gray-50 h-8 w-8 rounded-full border border-gray-100 text-gray-400 hover:text-red transition-all flex items-center justify-center opacity-0 group-hover:opacity-100"
                                    >
                                        <Trash2Icon size={14} />
                                    </button>

                                    <div className="md:col-span-4 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Planned Service</label>
                                        <select
                                            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold appearance-none"
                                            value={matchedService?.id || ""}
                                            onChange={e => {
                                                const service = services.find(s => s.id === parseInt(e.target.value));
                                                const newPlan = [...formData.treatmentPlan];
                                                newPlan[idx] = {
                                                    ...newPlan[idx],
                                                    plannedProcedure: service?.name || "",
                                                    estimatedCost: service?.price || 0,
                                                    serviceId: service?.id
                                                };
                                                setFormData({ ...formData, treatmentPlan: newPlan });
                                            }}
                                        >
                                            <option value="">Custom Plan...</option>
                                            {services.filter(s => s.serviceType === 'Treatment').map(s => (
                                                <option key={s.id} value={s.id}>{s.name} — Birr {s.price}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="md:col-span-4 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Estimated Cost (Birr)</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-black">Br</span>
                                            <input
                                                type="number"
                                                value={item.estimatedCost}
                                                onChange={e => {
                                                    const newPlan = [...formData.treatmentPlan];
                                                    newPlan[idx].estimatedCost = parseFloat(e.target.value);
                                                    setFormData({ ...formData, treatmentPlan: newPlan });
                                                }}
                                                className="w-full p-3 pl-6 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                            />
                                        </div>
                                    </div>

                                    <div className="md:col-span-2 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Discount (Birr)</label>
                                        <div className="relative">
                                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-black">Br</span>
                                            <input
                                                type="number"
                                                value={item.discount || 0}
                                                onChange={e => {
                                                    const newPlan = [...formData.treatmentPlan];
                                                    newPlan[idx].discount = parseFloat(e.target.value) || 0;
                                                    setFormData({ ...formData, treatmentPlan: newPlan });
                                                }}
                                                className="w-full p-3 pl-6 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                            />
                                        </div>
                                    </div>

                                    <div className="md:col-span-2 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Priority</label>
                                        <select
                                            value={item.priority}
                                            onChange={e => {
                                                const newPlan = [...formData.treatmentPlan];
                                                newPlan[idx].priority = e.target.value as any;
                                                setFormData({ ...formData, treatmentPlan: newPlan });
                                            }}
                                            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-[10px] font-black uppercase tracking-widest"
                                        >
                                            <option value="Low">Low</option>
                                            <option value="Medium">Medium</option>
                                            <option value="High">High</option>
                                        </select>
                                    </div>

                                    <div className="md:col-span-2 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Planned Total</label>
                                        <div className="w-full p-3 bg-gray-100 border border-gray-200 rounded-xl text-xs font-black text-gray-900 text-center">
                                            Birr {total}
                                        </div>
                                    </div>

                                    <div className="md:col-span-2 space-y-2 flex items-end">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Taken</label>
                                        <div className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={!!item.taken}
                                                onChange={e => {
                                                    const newPlan = [...formData.treatmentPlan];
                                                    newPlan[idx].taken = e.target.checked;
                                                    setFormData({ ...formData, treatmentPlan: newPlan });
                                                }}
                                            />
                                            <span className="text-[10px] font-bold text-gray-600">{item.taken ? "Taken" : "Not Taken"}</span>
                                        </div>
                                    </div>

                                    <div className="md:col-span-12 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Plan Description</label>
                                        <input
                                            placeholder="Specific instructions..."
                                            value={item.plannedProcedure || ""}
                                            onChange={e => {
                                                const newPlan = [...formData.treatmentPlan];
                                                newPlan[idx].plannedProcedure = e.target.value;
                                                setFormData({ ...formData, treatmentPlan: newPlan });
                                            }}
                                            className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
