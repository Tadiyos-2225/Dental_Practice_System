'use client'

import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react'
import { ToothData } from '@/components/DentalCharting/Odontogram'

// ── Types ──
export interface VitalSigns {
    bp: string
    pulse: string
    temp: string
    rr: string
    spo2: string
    weight: string
    height: string
    bmi: string
}

export interface Procedure {
    name: string
    notes?: string
    cost?: number
    quantity?: number
    date: string
}

export interface TreatmentPlanItem {
    plannedProcedure: string
    estimatedCost?: number
    priority?: string
    serviceId?: number
    discount?: number
    taken?: boolean
}

export interface ConsultationFormData {
    description: string
    medicine: string
    dosage: string
    selectedServices: number[]
    discounts: Record<number, number>
    serviceQuantities: Record<number, number>
    files: File[]
    urgency: 'Routine' | 'Urgent' | 'Emergency'
    followUpDate: string
    followUpServiceId: string
    toothData: ToothData
    chiefComplaint: string
    historyOfPresentIllness: string
    pastMedicalHistory: string
    pastDentalHistory: string
    extraOralExamination: string
    intraOralExamination: string
    medications: { drug: string, dosage: string }[]
    vitalSigns: VitalSigns
    procedures: Procedure[]
    treatmentPlan: TreatmentPlanItem[]
    mobilityGrading?: "G1" | "G2" | "G3"
}

interface ConsultationContextType {
    formData: ConsultationFormData
    setFormData: React.Dispatch<React.SetStateAction<ConsultationFormData>>
    resetForm: () => void
    activeSection: string
    setActiveSection: (section: string) => void
    activeSubSection: 'today' | 'plan'
    setActiveSubSection: (section: 'today' | 'plan') => void
    chartChecklist: string[]
    setChartChecklist: React.Dispatch<React.SetStateAction<string[]>>
}

const initialFormData: ConsultationFormData = {
    description: "",
    medicine: "",
    dosage: "",
    selectedServices: [],
    discounts: {},
    serviceQuantities: {},
    files: [],
    urgency: "Routine",
    followUpDate: "",
    followUpServiceId: "",
    toothData: {},
    chiefComplaint: "",
    historyOfPresentIllness: "",
    pastMedicalHistory: "",
    pastDentalHistory: "",
    extraOralExamination: "",
    intraOralExamination: "",
    medications: [],
    vitalSigns: { bp: "", pulse: "", temp: "", rr: "", spo2: "", weight: "", height: "", bmi: "" },
    procedures: [],
    treatmentPlan: [],
}

const ConsultationContext = createContext<ConsultationContextType | undefined>(undefined)

export function ConsultationProvider({ children }: { children: ReactNode }) {
    const [formData, setFormData] = useState<ConsultationFormData>(initialFormData)
    const [activeSection, setActiveSection] = useState<string>("diagnostic")
    const [activeSubSection, setActiveSubSection] = useState<"today" | "plan">("today")
    const [chartChecklist, setChartChecklist] = useState<string[]>([])

    const resetForm = useCallback(() => {
        setFormData(initialFormData)
        setActiveSection("diagnostic")
        setActiveSubSection("today")
        setChartChecklist([])
    }, [])

    return (
        <ConsultationContext.Provider value={{
            formData, setFormData, resetForm,
            activeSection, setActiveSection,
            activeSubSection, setActiveSubSection,
            chartChecklist, setChartChecklist
        }}>
            {children}
        </ConsultationContext.Provider>
    )
}

export function useConsultation() {
    const context = useContext(ConsultationContext)
    if (context === undefined) {
        throw new Error('useConsultation must be used within a ConsultationProvider')
    }
    return context
}
