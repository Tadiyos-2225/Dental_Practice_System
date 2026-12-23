'use client'

import React from 'react'
import { useConsultation } from './ConsultationContext'
import { ActivityIcon, AlertTriangleIcon, CheckCircle2Icon, AlertCircleIcon } from 'lucide-react'

const MOBILITY_GRADES = [
    {
        val: 'G1' as const,
        label: 'G1',
        desc: 'Slight mobility — 1st degree',
        severity: 'MILD',
        bgColor: '#f0fdf4',
        borderColor: '#22c55e',
        textColor: '#15803d',
        dotColor: '#22c55e',
        ringColor: 'rgba(34,197,94,0.35)',
        shadowColor: 'rgba(34,197,94,0.25)',
    },
    {
        val: 'G2' as const,
        label: 'G2',
        desc: 'Moderate mobility — 2nd degree',
        severity: 'MODERATE',
        bgColor: '#fff7ed',
        borderColor: '#f97316',
        textColor: '#c2410c',
        dotColor: '#f97316',
        ringColor: 'rgba(249,115,22,0.35)',
        shadowColor: 'rgba(249,115,22,0.25)',
    },
    {
        val: 'G3' as const,
        label: 'G3',
        desc: 'Severe mobility — 3rd degree',
        severity: 'SEVERE',
        bgColor: '#fef2f2',
        borderColor: '#ef4444',
        textColor: '#b91c1c',
        dotColor: '#ef4444',
        ringColor: 'rgba(239,68,68,0.4)',
        shadowColor: 'rgba(239,68,68,0.3)',
    },
]

export default function UrgencyTab() {
    const { formData, setFormData } = useConsultation()

    const options = [
        { value: 'Routine', label: 'Routine', desc: 'Standard appointment, no immediate risk', color: 'gray-400', bg: 'bg-gray-50', border: 'border-gray-200' },
        { value: 'Urgent', label: 'Urgent', desc: 'Requires prompt attention within hours', color: 'gray-600', bg: 'bg-gray-100', border: 'border-gray-400' },
        { value: 'Emergency', label: 'Emergency', desc: 'Immediate treatment required', color: 'gray-900', bg: 'bg-gray-200', border: 'border-gray-900' },
    ] as const

    const selectedGrade = MOBILITY_GRADES.find(g => g.val === formData.mobilityGrading)

    return (
        <div className="max-w-4xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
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

            {/* ═══════════ Mobility Grading ═══════════ */}
            <div className="pt-10 border-t border-gray-200 space-y-8">
                <div className="space-y-2">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-1.5 rounded-full bg-gradient-to-b from-green-500 via-orange-500 to-red-500" />
                        <div>
                            <h3 className="text-2xl font-black text-gray-900 leading-none">Mobility Grading</h3>
                            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Tooth mobility assessment — one selection is saved per record</p>
                        </div>
                    </div>
                </div>

                {/* ── Grade buttons ── */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {MOBILITY_GRADES.map(g => {
                        const isSelected = formData.mobilityGrading === g.val
                        const SeverityIcon = g.val === 'G1' ? CheckCircle2Icon : g.val === 'G2' ? AlertCircleIcon : AlertTriangleIcon
                        return (
                            <button
                                key={g.val}
                                type="button"
                                onClick={() => setFormData({ ...formData, mobilityGrading: g.val })}
                                style={{
                                    backgroundColor: isSelected ? g.bgColor : '#ffffff',
                                    borderColor: isSelected ? g.borderColor : '#e5e7eb',
                                    boxShadow: isSelected
                                        ? `0 0 0 5px ${g.ringColor}, 0 14px 30px -10px ${g.shadowColor}`
                                        : '0 1px 3px rgba(0,0,0,0.04)',
                                    transform: isSelected ? 'scale(1.03)' : 'scale(1)',
                                }}
                                className="relative p-7 rounded-3xl border-[2.5px] transition-all duration-300 text-left group hover:scale-[1.01]"
                            >
                                {/* Left accent stripe */}
                                <div
                                    className="absolute left-0 top-5 bottom-5 w-1.5 rounded-r-full transition-all"
                                    style={{
                                        backgroundColor: isSelected ? g.dotColor : '#e5e7eb',
                                        boxShadow: isSelected ? `0 0 10px ${g.dotColor}80` : 'none',
                                    }}
                                />

                                <div className="pl-4 flex flex-col items-start gap-4">
                                    {/* Row: dot + severity */}
                                    <div className="w-full flex items-center justify-between">
                                        <div
                                            className="rounded-full transition-all duration-300 flex items-center justify-center"
                                            style={{
                                                width: isSelected ? 46 : 26,
                                                height: isSelected ? 46 : 26,
                                                backgroundColor: isSelected ? g.dotColor : '#f3f4f6',
                                                boxShadow: isSelected ? `0 0 18px ${g.dotColor}99, inset 0 0 0 3px rgba(255,255,255,0.5)` : 'none',
                                            }}
                                        >
                                            {isSelected && (
                                                <SeverityIcon
                                                    size={g.val === 'G3' ? 26 : 22}
                                                    className="text-white"
                                                    strokeWidth={2.5}
                                                />
                                            )}
                                        </div>
                                        <span
                                            className="px-3 py-1 rounded-full text-[9px] font-black tracking-[0.15em] transition-colors"
                                            style={{
                                                backgroundColor: isSelected ? `${g.dotColor}18` : '#f9fafb',
                                                color: isSelected ? g.textColor : '#9ca3af',
                                                border: `1px solid ${isSelected ? `${g.dotColor}40` : '#f3f4f6'}`,
                                            }}
                                        >
                                            {g.severity}
                                        </span>
                                    </div>

                                    {/* Grade label huge */}
                                    <div className="space-y-0.5">
                                        <span
                                            className="block leading-none transition-colors"
                                            style={{
                                                color: isSelected ? g.textColor : '#9ca3af',
                                                fontSize: isSelected ? '64px' : '48px',
                                                fontWeight: 900,
                                                letterSpacing: '-0.04em',
                                                textShadow: isSelected ? `0 2px 12px ${g.shadowColor}` : 'none',
                                            }}
                                        >
                                            {g.label}
                                        </span>
                                    </div>

                                    {/* Description */}
                                    <p
                                        className="text-[11px] font-bold leading-snug transition-colors"
                                        style={{ color: isSelected ? g.textColor : '#9ca3af' }}
                                    >
                                        {g.desc}
                                    </p>
                                </div>

                                {/* Selected check badge */}
                                {isSelected && (
                                    <div
                                        className="absolute -top-2 -right-2 w-9 h-9 rounded-full flex items-center justify-center text-white shadow-lg"
                                        style={{
                                            backgroundColor: g.dotColor,
                                            boxShadow: `0 6px 16px ${g.shadowColor}`,
                                        }}
                                    >
                                        <CheckCircle2Icon size={20} strokeWidth={3} />
                                    </div>
                                )}
                            </button>
                        )
                    })}
                </div>

                {/* ── Live Status Banner (MEGA PROMINENT) ── */}
                {selectedGrade ? (
                    <div
                        className="rounded-3xl border-[2.5px] overflow-hidden transition-all"
                        style={{
                            backgroundColor: selectedGrade.bgColor,
                            borderColor: selectedGrade.borderColor,
                            boxShadow: `0 18px 40px -18px ${selectedGrade.shadowColor}, 0 0 0 1px ${selectedGrade.ringColor}`,
                        }}
                    >
                        {/* Top gradient accent bar */}
                        <div
                            className="h-2 w-full"
                            style={{
                                background: `linear-gradient(90deg, ${selectedGrade.dotColor}, ${selectedGrade.dotColor}cc, ${selectedGrade.dotColor})`,
                            }}
                        />

                        <div className="p-6 flex flex-col md:flex-row md:items-center gap-5">
                            {/* Huge grade circle */}
                            <div
                                className="h-20 w-20 rounded-full shrink-0 flex items-center justify-center text-white font-black"
                                style={{
                                    backgroundColor: selectedGrade.dotColor,
                                    fontSize: '38px',
                                    boxShadow: `0 0 0 6px ${selectedGrade.ringColor}, 0 10px 24px ${selectedGrade.shadowColor}`,
                                    letterSpacing: '-0.04em',
                                }}
                            >
                                {selectedGrade.label}
                            </div>

                            <div className="flex-1 space-y-1">
                                <p
                                    className="text-xs font-black uppercase tracking-[0.2em]"
                                    style={{ color: selectedGrade.textColor }}
                                >
                                    ⚠ Mobility Grade Selected — Will be Saved
                                </p>
                                <p className="text-xl font-black text-gray-900 leading-tight">
                                    {selectedGrade.label} — <span style={{ color: selectedGrade.textColor }}>{selectedGrade.severity}</span>
                                </p>
                                <p className="text-sm font-semibold text-gray-700">
                                    {selectedGrade.desc}. This grade is permanently recorded with this clinical visit.
                                </p>
                            </div>

                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, mobilityGrading: undefined })}
                                className="shrink-0 px-5 py-3 rounded-2xl text-[11px] font-black uppercase tracking-widest text-white transition-all hover:opacity-85 active:scale-95"
                                style={{
                                    backgroundColor: selectedGrade.dotColor,
                                    boxShadow: `0 6px 14px ${selectedGrade.shadowColor}`,
                                }}
                            >
                                ✕ Clear Grade
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="p-6 rounded-3xl border-2 border-dashed border-gray-200 bg-gray-50/70 flex flex-col md:flex-row items-center gap-5">
                        <div className="h-20 w-20 rounded-full bg-gray-100 shrink-0 flex items-center justify-center">
                            <AlertCircleIcon size={32} className="text-gray-300" strokeWidth={1.8} />
                        </div>
                        <div className="flex-1 space-y-1 text-center md:text-left">
                            <p className="text-xs font-black uppercase tracking-[0.2em] text-gray-400">
                                No Mobility Grade Selected
                            </p>
                            <p className="text-lg font-black text-gray-500">
                                Select G1 / G2 / G3 above if the patient has tooth mobility.
                            </p>
                            <p className="text-xs font-semibold text-gray-400">
                                Leaving blank means no mobility assessment was recorded for this visit.
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
