'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'
import { Search, XIcon } from 'lucide-react'

interface Service {
    id: number
    name: string
    price: number
    serviceType?: "Treatment" | "Lab"
    isPerUnit?: boolean
}

interface LabTabProps {
    services: Service[]
}

export default function LabTab({ services }: LabTabProps) {
    const { formData, setFormData } = useConsultation()

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-1">
                <h3 className="text-2xl font-black text-gray-900">Lab Diagnostics</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">View recent lab results and investigations</p>
            </div>

            <div className="space-y-6">
                <div className="flex flex-col gap-4">
                    <div className="space-y-1">
                        <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Request Lab Investigation</h4>
                        <p className="text-[10px] font-bold text-gray-400 capitalize">Select services to request from the laboratory</p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <select
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-bold appearance-none"
                                onChange={(e) => {
                                    if (e.target.value) {
                                        const serviceId = parseInt(e.target.value);
                                        if (!formData.selectedServices.includes(serviceId)) {
                                            setFormData({
                                                ...formData,
                                                selectedServices: [...formData.selectedServices, serviceId]
                                            });
                                        }
                                        e.target.value = "";
                                    }
                                }}
                            >
                                <option value="">Select Lab Service...</option>
                                {(() => {
                                    const hasType = services.some(s => s.serviceType);
                                    const labServices = hasType
                                        ? services.filter(s => s.serviceType === "Lab")
                                        : services.filter(s => {
                                            const n = s.name.toLowerCase();
                                            return n.includes("lab") || n.includes("blood") || n.includes("x-ray") || n.includes("urine") || n.includes("culture") || n.includes("biopsy");
                                        });
                                    return labServices.map(s => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ));
                                })()}
                            </select>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {formData.selectedServices.map(sid => {
                                const service = services.find(s => s.id === sid);
                                const isPerUnit = service?.isPerUnit;
                                const qty = formData.serviceQuantities[sid] || 1;
                                return (
                                    <div key={sid} className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 border border-gray-200 rounded-full text-[10px] font-black text-gray-700 animate-in zoom-in-95">
                                        {service?.name}
                                        {isPerUnit && (
                                            <span className="flex items-center gap-1">
                                                x
                                                <input
                                                    type="number"
                                                    min="1"
                                                    step="1"
                                                    value={qty}
                                                    onChange={e => {
                                                        const newQty = Math.max(Number(e.target.value) || 1, 1);
                                                        setFormData({
                                                            ...formData,
                                                            serviceQuantities: { ...formData.serviceQuantities, [sid]: newQty }
                                                        });
                                                    }}
                                                    className="w-10 bg-white border border-gray-200 rounded px-1 py-0.5 text-[10px] font-bold text-center"
                                                />
                                            </span>
                                        )}
                                        <button
                                            type="button"
                                            onClick={() => setFormData({
                                                ...formData,
                                                selectedServices: formData.selectedServices.filter(id => id !== sid),
                                                serviceQuantities: Object.fromEntries(
                                                    Object.entries(formData.serviceQuantities).filter(([k]) => Number(k) !== sid)
                                                ) as Record<number, number>
                                            })}
                                            className="hover:text-gray-900 transition-colors"
                                        >
                                            <XIcon size={12} />
                                        </button>
                                    </div>
                                );
                            })}
                            {formData.selectedServices.length === 0 && (
                                <p className="text-[10px] font-bold text-gray-300 italic py-2">No services selected for request</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
