'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'

export default function VitalSignsTab() {
    const { formData, setFormData } = useConsultation()

    const vitals = [
        { label: 'Blood Pressure', key: 'bp', placeholder: '120/80', unit: 'mmHg' },
        { label: 'Pulse Rate', key: 'pulse', placeholder: '72', unit: 'bpm' },
        { label: 'Temperature', key: 'temp', placeholder: '36.5', unit: '°C' },
        { label: 'Respiration Rate', key: 'rr', placeholder: '16', unit: 'bpm' },
        { label: 'SpO2', key: 'spo2', placeholder: '98', unit: '%' },
        { label: 'Weight', key: 'weight', placeholder: '70', unit: 'kg' },
        { label: 'Height', key: 'height', placeholder: '175', unit: 'cm' },
        { label: 'BMI', key: 'bmi', placeholder: '22.9', unit: '' },
    ]

    return (
        <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-1">
                <h3 className="text-2xl font-black text-gray-900">Vital Signs</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Record current physical baseline</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                {vitals.map(vital => (
                    <div key={vital.key} className="space-y-2">
                        <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex justify-between">
                            {vital.label} <span className="text-gray-400">{vital.unit}</span>
                        </label>
                        <input
                            type="text"
                            placeholder={vital.placeholder}
                            value={(formData.vitalSigns as any)[vital.key]}
                            onChange={e => setFormData({
                                ...formData,
                                vitalSigns: { ...formData.vitalSigns, [vital.key]: e.target.value }
                            })}
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-black transition-all"
                        />
                    </div>
                ))}
            </div>
        </div>
    )
}
