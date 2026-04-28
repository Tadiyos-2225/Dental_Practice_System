'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'
import { ActivityIcon } from 'lucide-react'

export default function UrgencyTab() {
    const { formData, setFormData } = useConsultation()

    const options = [
        { value: 'Routine', label: 'Routine', desc: 'Standard appointment, no immediate risk', color: 'gray-400', bg: 'bg-gray-50', border: 'border-gray-200' },
        { value: 'Urgent', label: 'Urgent', desc: 'Requires prompt attention within hours', color: 'gray-600', bg: 'bg-gray-100', border: 'border-gray-400' },
        { value: 'Emergency', label: 'Emergency', desc: 'Immediate treatment required', color: 'gray-900', bg: 'bg-gray-200', border: 'border-gray-900' },
    ] as const

    return (
        <div className="max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-1">
                <h3 className="text-2xl font-black text-gray-900">Visit Urgency</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Classify the clinical priority of this visit</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {options.map(opt => (
                    <button
                        key={opt.value}
                        type="button"
                        onClick={() => setFormData({ ...formData, urgency: opt.value })}
                        className={`p-6 rounded-2xl border-2 text-left transition-all ${formData.urgency === opt.value ? `${opt.bg} ${opt.border} shadow-lg scale-105` : 'bg-white border-gray-100 hover:border-gray-200'}`}
                    >
                        <div className={`h-3 w-3 rounded-full mb-4 ${formData.urgency === opt.value ? `bg-${opt.color}` : 'bg-gray-200'}`} />
                        <p className={`font-black text-sm uppercase tracking-wider mb-2 ${formData.urgency === opt.value ? `text-${opt.color}` : 'text-gray-500'}`}>{opt.label}</p>
                        <p className="text-[10px] font-bold text-gray-400 leading-relaxed">{opt.desc}</p>
                    </button>
                ))}
            </div>
            <div className={`p-4 rounded-2xl border flex items-center gap-4 transition-all ${formData.urgency === 'Emergency' ? 'bg-gray-100 border-gray-300' :
                formData.urgency === 'Urgent' ? 'bg-gray-50 border-gray-200' :
                    'bg-white border-gray-100'
                }`}>
                <ActivityIcon size={20} className="text-gray-400" />
                <p className="text-xs font-bold text-gray-600">
                    Currently set to: <strong className="text-gray-900">{formData.urgency}</strong>. This is stored with the medical record.
                </p>
            </div>
        </div>
    )
}
