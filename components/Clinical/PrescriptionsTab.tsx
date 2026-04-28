'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'
import { PlusIcon, Trash2Icon } from 'lucide-react'

export default function PrescriptionsTab() {
    const { formData, setFormData } = useConsultation()

    return (
        <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-1">
                <h3 className="text-2xl font-black text-gray-900">Prescriptions</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Add medications and dosage instructions</p>
            </div>
            <div className="space-y-4">
                {formData.medications.map((med, idx) => (
                    <div key={idx} className="p-6 bg-gray-50 border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-4 relative group animate-in slide-in-from-bottom-2 duration-200">
                        <button
                            type="button"
                            onClick={() => {
                                const newMeds = [...formData.medications];
                                newMeds.splice(idx, 1);
                                setFormData({ ...formData, medications: newMeds });
                            }}
                            className="absolute -top-2 -right-2 bg-white h-8 w-8 rounded-full border border-gray-100 text-gray-400 hover:text-gray-900 transition-all shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100"
                        >
                            <Trash2Icon size={14} />
                        </button>
                        <div className="md:col-span-5 space-y-2">
                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Drug / Medicine Name</label>
                            <input
                                placeholder="e.g. Amoxicillin 500mg"
                                value={med.drug || ""}
                                onChange={e => {
                                    const newMeds = [...formData.medications];
                                    newMeds[idx].drug = e.target.value;
                                    setFormData({ ...formData, medications: newMeds });
                                }}
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-red/10 focus:border-red outline-none text-xs font-bold transition-all"
                            />
                        </div>
                        <div className="md:col-span-7 space-y-2">
                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Dosage Instructions</label>
                            <input
                                placeholder="e.g. 500mg — 3 times daily for 7 days"
                                value={med.dosage || ""}
                                onChange={e => {
                                    const newMeds = [...formData.medications];
                                    newMeds[idx].dosage = e.target.value;
                                    setFormData({ ...formData, medications: newMeds });
                                }}
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-red/10 focus:border-red outline-none text-xs font-bold transition-all"
                            />
                        </div>
                    </div>
                ))}
                {formData.medications.length === 0 && (
                    <div className="py-12 text-center border-2 border-dashed border-gray-100 rounded-2xl text-[10px] font-bold text-gray-400">
                        No medications added yet. Click below to prescribe.
                    </div>
                )}
                <button
                    type="button"
                    onClick={() => setFormData({ ...formData, medications: [...formData.medications, { drug: "", dosage: "" }] })}
                    className="flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:opacity-90 transition-all hover:scale-105 shadow-sm"
                >
                    <PlusIcon size={14} /> Add Medication
                </button>
            </div>
        </div>
    )
}
