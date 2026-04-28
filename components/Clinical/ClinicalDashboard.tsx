'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'
import {
    ClipboardCheck,
    ClipboardListIcon,
    HeartPulse,
    Syringe,
    PillIcon,
    UploadCloudIcon,
    ActivityIcon,
    CalendarCheckIcon,
    FlaskConical,
    SaveIcon,
    Loader2
} from 'lucide-react'

// Import Tabs
import DiagnosticTab from './DiagnosticTab'
import ToothChartTab from './ToothChartTab'
import VitalSignsTab from './VitalSignsTab'
import ProceduresTab from './ProceduresTab'
import PrescriptionsTab from './PrescriptionsTab'
import AttachmentsTab from './AttachmentsTab'
import UrgencyTab from './UrgencyTab'
import AppointmentTab from './AppointmentTab'
import LabTab from './LabTab'

interface ClinicalDashboardProps {
    services: any[]
    patients: any[]
    viewingPatient: any
    editingRecord: any
    submitting: boolean
    onCancel: () => void
    onSubmit: (e: React.FormEvent) => void
}

export default function ClinicalDashboard({
    services,
    viewingPatient,
    editingRecord,
    submitting,
    onCancel,
    onSubmit
}: ClinicalDashboardProps) {
    const {
        formData,
        setFormData,
        activeSection,
        setActiveSection,
        resetForm
    } = useConsultation()

    const tabs = [
        { id: 'diagnostic', label: 'Diagnostic', icon: ClipboardCheck, Component: DiagnosticTab },
        { id: 'chart', label: 'Patient Chart', icon: ClipboardListIcon, Component: ToothChartTab },
        { id: 'vitals', label: 'Vital Signs', icon: HeartPulse, Component: VitalSignsTab },
        { id: 'procedures', label: 'Procedures & Planning', icon: Syringe, Component: ProceduresTab },
        { id: 'prescriptions', label: 'Prescriptions', icon: PillIcon, Component: PrescriptionsTab },
        { id: 'attachments', label: 'Attachments', icon: UploadCloudIcon, Component: AttachmentsTab },
        { id: 'urgency', label: 'Visit Urgency', icon: ActivityIcon, Component: UrgencyTab },
        { id: 'appointment', label: 'Set Appointment', icon: CalendarCheckIcon, Component: AppointmentTab },
        { id: 'lab', label: 'Lab Requests', icon: FlaskConical, Component: LabTab },
    ]

    const ActiveTab = tabs.find(t => t.id === activeSection)?.Component || DiagnosticTab

    return (
        <form onSubmit={onSubmit} className="flex-1 flex flex-col overflow-hidden h-full">
            <div className="flex-1 flex overflow-hidden">
                {/* Side Navigation */}
                <div className="w-64 bg-gray-50 border-r border-gray-100 flex flex-col shrink-0">
                    <div className="p-6">
                        <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Clinical Actions</h3>
                        <div className="space-y-1">
                            {tabs.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => setActiveSection(item.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${activeSection === item.id ? 'bg-gray-900 text-white shadow-lg shadow-black/10 scale-105' : 'text-gray-500 hover:bg-gray-100'}`}
                                >
                                    <item.icon size={16} />
                                    {item.label}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Main Content Area */}
                <div className="flex-1 overflow-y-auto p-12 custom-scrollbar scroll-smooth">
                    <ActiveTab services={services} medicalRecords={viewingPatient?.medicalRecords} doctorUsername={viewingPatient?.doctorUsername} />
                </div>
            </div>

            {/* Footer Actions */}
            <div className="p-8 bg-gray-50 border-t border-gray-100 flex items-center justify-between shrink-0">
                <div className="flex-1 max-w-2xl mr-8">
                    <textarea
                        placeholder="Clinical conclusions and final diagnosis summary..."
                        className="w-full p-4 bg-white border border-gray-200 rounded-xl text-sm focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none transition-all min-h-[60px]"
                        value={formData.description || ""}
                        onChange={e => setFormData({ ...formData, description: e.target.value })}
                    />
                </div>
                <div className="flex gap-4 items-center">
                    <button
                        type="button"
                        onClick={() => { onCancel(); resetForm(); }}
                        className="px-6 py-3 font-bold text-sm text-gray-400 hover:text-gray-600 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        disabled={submitting}
                        type="submit"
                        className="bg-gray-900 text-white px-10 py-4 rounded-xl font-black text-sm shadow-xl shadow-black/10 hover:opacity-90 active:scale-95 transition-all flex items-center gap-2 disabled:bg-gray-300"
                    >
                        {submitting ? <Loader2 className="animate-spin h-5 w-5" /> : <SaveIcon size={20} />}
                        {editingRecord ? 'Save Changes' : 'Submit Consultation'}
                    </button>
                </div>
            </div>
        </form>
    )
}
