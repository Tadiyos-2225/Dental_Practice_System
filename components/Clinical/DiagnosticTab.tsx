'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'

export default function DiagnosticTab() {
    const { formData, setFormData } = useConsultation()

    const labels: { label: string; key: string; placeholder: string; minHeight: string; required?: boolean }[] = [
        { label: 'Chief Complaint', key: 'chiefComplaint', placeholder: "Patient's primary reason for visiting...", minHeight: '120px', required: true },
        { label: 'History of Present Illness (HPI)', key: 'historyOfPresentIllness', placeholder: "Details about the current illness...", minHeight: '120px', required: true },
        { label: 'Past Medical History', key: 'pastMedicalHistory', placeholder: "Relevant past medical conditions...", minHeight: '100px' },
        { label: 'Past Dental History', key: 'pastDentalHistory', placeholder: "Previous dental treatments/issues...", minHeight: '100px' },
        { label: 'Extra-Oral Examination', key: 'extraOralExamination', placeholder: "Findings from external examination...", minHeight: '100px' },
        { label: 'Intra-Oral Examination', key: 'intraOralExamination', placeholder: "Findings from internal oral examination...", minHeight: '100px' },
    ]

    return (
        <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {labels.slice(0, 2).map((field) => (
                    <div key={field.key} className="space-y-3">
                        <label className="text-xs font-black text-gray-500 uppercase tracking-widest flex items-center gap-2">
                            {field.label}
                            {field.required && (
                                <span className="px-2 py-0.5 rounded-md bg-red text-white text-[9px] font-black tracking-widest">REQUIRED</span>
                            )}
                        </label>
                        <textarea
                            placeholder={field.placeholder}
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[120px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            required={field.required}
                            value={(formData as any)[field.key] || ""}
                            onChange={e => setFormData({ ...formData, [field.key]: e.target.value })}
                        />
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-gray-50">
                {labels.slice(2, 4).map((field) => (
                    <div key={field.key} className="space-y-3">
                        <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                        <textarea
                            placeholder={field.placeholder}
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[100px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            value={(formData as any)[field.key] || ""}
                            onChange={e => setFormData({ ...formData, [field.key]: e.target.value })}
                        />
                    </div>
                ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-gray-50">
                {labels.slice(4, 6).map((field) => (
                    <div key={field.key} className="space-y-3">
                        <label className="text-xs font-black text-gray-500 uppercase tracking-widest">{field.label}</label>
                        <textarea
                            placeholder={field.placeholder}
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[100px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            value={(formData as any)[field.key] || ""}
                            onChange={e => setFormData({ ...formData, [field.key]: e.target.value })}
                        />
                    </div>
                ))}
            </div>
        </div>
    )
}
