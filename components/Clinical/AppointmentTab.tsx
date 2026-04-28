'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'

export default function AppointmentTab() {
    const { formData, setFormData } = useConsultation()

    return (
        <div className="max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-1">
                <h3 className="text-2xl font-black text-gray-900">Schedule Follow-up</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Book the next visit for this patient</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-8 bg-gray-50 border border-gray-100 rounded-3xl">
                <div className="space-y-3">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Appointment Date</label>
                    <input
                        type="datetime-local"
                        className="w-full p-4 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none font-bold text-sm"
                        value={formData.followUpDate}
                        onChange={e => setFormData({ ...formData, followUpDate: e.target.value })}
                    />
                </div>
            </div>
        </div>
    )
}
