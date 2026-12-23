'use client'

import React, { useState } from 'react'
import { useConsultation } from './ConsultationContext'
import Odontogram from '@/components/DentalCharting/Odontogram'
import { ClipboardListIcon, ClipboardCheck, PlusIcon, XIcon, StethoscopeIcon } from 'lucide-react'

interface ToothChartTabProps {
    medicalRecords?: any[]
    doctorUsername?: string
}

export default function ToothChartTab({ medicalRecords = [], doctorUsername = 'Attending' }: ToothChartTabProps) {
    const { formData, setFormData, chartChecklist: checklist, setChartChecklist: setChecklist } = useConsultation()
    const [activeBookmark, setActiveBookmark] = useState<string | null>(null)
    const [checklistInput, setChecklistInput] = useState("")

    const bookmarks = ['BPA Free Fillings', '3M Clinpro Sealant', 'Fluoride Varnish', 'Stainless Steel Crowns']

    return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="space-y-1">
                <h3 className="text-2xl font-black text-gray-900">Electronic Odontogram</h3>
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Select teeth to record pathology or treatment</p>
            </div>

            <div className="flex gap-2 flex-wrap">
                {bookmarks.map(bm => (
                    <button
                        key={bm}
                        type="button"
                        onClick={() => setActiveBookmark(activeBookmark === bm ? null : bm)}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${activeBookmark === bm ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-black/10' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-900 hover:text-gray-900'}`}
                    >
                        {bm}
                    </button>
                ))}
                {activeBookmark && (
                    <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 animate-in fade-in">
                        📌 <strong>{activeBookmark}</strong> — This bookmark is active for the current session.
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-8 items-start">
                <div className="bg-white border border-gray-100 rounded-3xl shadow-sm p-6 xl:p-10 sticky top-0">
                    <Odontogram
                        data={formData.toothData}
                        onChange={(newData) => setFormData({ ...formData, toothData: newData })}
                    />
                </div>

                <div className="flex flex-col gap-6 w-full">
                    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col">
                        <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                            <ClipboardListIcon size={14} className="text-gray-400" />
                            <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Patient History</h4>
                        </div>
                        <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto custom-scrollbar">
                            {medicalRecords.length > 0 ? (
                                [...medicalRecords]
                                    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                                    .slice(0, 10)
                                    .map((rec) => {
                                        const mgColor = rec.mobilityGrading === 'G1' ? '#22c55e' 
                                            : rec.mobilityGrading === 'G2' ? '#f97316' 
                                            : rec.mobilityGrading === 'G3' ? '#ef4444' 
                                            : null;
                                        const mgBg = rec.mobilityGrading === 'G1' ? '#f0fdf4' 
                                            : rec.mobilityGrading === 'G2' ? '#fff7ed' 
                                            : rec.mobilityGrading === 'G3' ? '#fef2f2' 
                                            : null;
                                        return (
                                            <div key={rec.id} className="p-4 hover:bg-gray-50 transition-all cursor-default space-y-2">
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="text-xs font-bold text-gray-900 leading-snug">
                                                        {rec.description || rec.chiefComplaint || 'Clinical Visit'}
                                                    </p>
                                                    {rec.mobilityGrading && (
                                                        <span
                                                            className="shrink-0 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md"
                                                            style={{
                                                                backgroundColor: mgBg!,
                                                                color: mgColor!,
                                                                border: `1px solid ${mgColor}33`,
                                                            }}
                                                            title={`Mobility ${rec.mobilityGrading}`}
                                                        >
                                                            M-{rec.mobilityGrading}
                                                        </span>
                                                    )}
                                                </div>
                                                <div className="flex justify-between items-center gap-2">
                                                    <p className="text-[10px] font-bold text-gray-400">{new Date(rec.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                                                    <p className="text-[9px] font-black text-gray-900 uppercase bg-gray-100 px-2 py-0.5 rounded">Dr. {rec.doctor?.username || doctorUsername}</p>
                                                </div>
                                            </div>
                                        );
                                    })
                            ) : (
                                <div className="p-10 text-center flex flex-col items-center gap-3">
                                    <div className="h-10 w-10 bg-gray-50 rounded-full flex items-center justify-center">
                                        <StethoscopeIcon size={16} className="text-gray-300" />
                                    </div>
                                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">No prior history</p>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col flex-1">
                        <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <ClipboardCheck size={14} className="text-gray-400" />
                                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Treatment Check List</h4>
                            </div>
                            <span className="text-[9px] font-black text-gray-900 bg-gray-100 px-2.5 py-1 rounded-full">{checklist.length}</span>
                        </div>

                        <div className="flex-1 divide-y divide-gray-50 max-h-64 overflow-y-auto custom-scrollbar">
                            {checklist.length > 0 ? checklist.map((item, idx) => (
                                <div key={idx} className="p-4 flex items-start gap-3 group hover:bg-gray-50 transition-all">
                                    <div className="mt-0.5 w-4 h-4 rounded border-2 border-gray-300 flex-shrink-0 group-hover:border-gray-900 transition-colors cursor-pointer" onClick={() => setChecklist(checklist.filter((_, i) => i !== idx))} />
                                    <p className="flex-1 text-xs font-bold text-gray-700 leading-snug">{item}</p>
                                    <button
                                        type="button"
                                        onClick={() => setChecklist(checklist.filter((_, i) => i !== idx))}
                                        className="text-gray-300 hover:text-red transition-colors opacity-0 group-hover:opacity-100 p-1"
                                    >
                                        <XIcon size={14} />
                                    </button>
                                </div>
                            )) : (
                                <div className="p-10 text-center flex flex-col items-center gap-3">
                                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">List is empty</p>
                                </div>
                            )}
                        </div>

                        <div className="p-4 bg-gray-50/50 border-t border-gray-100 flex gap-2">
                            <input
                                type="text"
                                placeholder="Add new item..."
                                value={checklistInput}
                                onChange={e => setChecklistInput(e.target.value)}
                                onKeyDown={e => {
                                    if (e.key === 'Enter' && checklistInput.trim()) {
                                        setChecklist([...checklist, checklistInput.trim()]);
                                        setChecklistInput('');
                                        e.preventDefault();
                                    }
                                }}
                                className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:ring-4 focus:ring-brand-blue/10 focus:border-brand-blue transition-all"
                            />
                            <button
                                type="button"
                                onClick={() => {
                                    if (checklistInput.trim()) {
                                        setChecklist([...checklist, checklistInput.trim()]);
                                        setChecklistInput('');
                                    }
                                }}
                                className="px-4 py-2.5 bg-brand-blue text-white rounded-xl text-[10px] font-black hover:bg-opacity-90 transition-all hover:scale-105 shadow-sm shadow-brand-blue/20"
                            >
                                <PlusIcon size={14} />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
