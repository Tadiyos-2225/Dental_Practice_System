'use client'

import { useState, useRef, useEffect } from 'react'
import { useConsultation } from './ConsultationContext'
import { PlusIcon, Trash2Icon, Search, Check } from 'lucide-react'

interface Service {
    id: number
    name: string
    price: number
    serviceType?: "Treatment" | "Lab"
    isPerUnit?: boolean
    unit?: string
}

interface ProceduresTabProps {
    services: Service[]
}

export default function ProceduresTab({ services }: ProceduresTabProps) {
    const { formData, setFormData, activeSubSection, setActiveSubSection } = useConsultation()

    // Refs for dropdowns
    const dropdownRefs = useRef<Record<number, HTMLDivElement | null>>({})

    // Search and dropdown state for today's procedures
    const [procedureSearchStates, setProcedureSearchStates] = useState<Record<number, { search: string; showDropdown: boolean }>>({})

    // Search and dropdown state for treatment plan
    const [planSearchStates, setPlanSearchStates] = useState<Record<number, { search: string; showDropdown: boolean }>>({})

    // Close dropdowns when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            // Close procedure dropdowns
            Object.entries(dropdownRefs.current).forEach(([key, ref]) => {
                const idx = parseInt(key)
                if (ref && !ref.contains(event.target as Node)) {
                    if (procedureSearchStates[idx]?.showDropdown) {
                        setProcedureSearchStates({
                            ...procedureSearchStates,
                            [idx]: { ...procedureSearchStates[idx], showDropdown: false }
                        })
                    }
                    if (planSearchStates[idx]?.showDropdown) {
                        setPlanSearchStates({
                            ...planSearchStates,
                            [idx]: { ...planSearchStates[idx], showDropdown: false }
                        })
                    }
                }
            })
        }

        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [procedureSearchStates, planSearchStates])

    // Batch selection
    const [selectedProcedureIds, setSelectedProcedureIds] = useState<number[]>([])
    const [selectedPlanIds, setSelectedPlanIds] = useState<number[]>([])
    // Multi select services for each section
    const [selectedMultiProcedures, setSelectedMultiProcedures] = useState<number[]>([])
    const [selectedMultiPlans, setSelectedMultiPlans] = useState<number[]>([])
    const [procedureMultiSearch, setProcedureMultiSearch] = useState("")
    const [planMultiSearch, setPlanMultiSearch] = useState("")

    const toggleProcedureSelection = (idx: number) => {
        setSelectedProcedureIds(prev => 
            prev.includes(idx) ? prev.filter(id => id !== idx) : [...prev, idx]
        )
    }

    const togglePlanSelection = (idx: number) => {
        setSelectedPlanIds(prev => 
            prev.includes(idx) ? prev.filter(id => id !== idx) : [...prev, idx]
        )
    }

    const selectAllProcedures = () => {
        setSelectedProcedureIds(formData.procedures.map((_, idx) => idx))
    }

    const deselectAllProcedures = () => {
        setSelectedProcedureIds([])
    }

    const selectAllPlans = () => {
        setSelectedPlanIds(formData.treatmentPlan.map((_, idx) => idx))
    }

    const deselectAllPlans = () => {
        setSelectedPlanIds([])
    }

    const deleteSelectedProcedures = () => {
        if (selectedProcedureIds.length === 0) return
        const newProcs = formData.procedures.filter((_, idx) => !selectedProcedureIds.includes(idx))
        setFormData({ ...formData, procedures: newProcs })
        setSelectedProcedureIds([])
    }

    const deleteSelectedPlans = () => {
        if (selectedPlanIds.length === 0) return
        const newPlans = formData.treatmentPlan.filter((_, idx) => !selectedPlanIds.includes(idx))
        setFormData({ ...formData, treatmentPlan: newPlans })
        setSelectedPlanIds([])
    }

    const filterServices = (query: string) => {
        if (!query) return services.filter(s => s.serviceType === 'Treatment')
        const lowerQ = query.toLowerCase()
        return services.filter(s => 
            s.serviceType === 'Treatment' && 
            s.name.toLowerCase().includes(lowerQ)
        )
    }

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="flex flex-col gap-4 sm:gap-6">
                <div className="space-y-1">
                    <h3 className="text-xl sm:text-2xl font-black text-gray-900">Clinical Work & Planning</h3>
                    <p className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-widest">Manage procedures performed today and plan future treatments</p>
                </div>

                <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
                    <button
                        type="button"
                        onClick={() => setActiveSubSection("today")}
                        className={`px-4 sm:px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubSection === "today" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                    >
                        Performed Today
                    </button>
                    <button
                        type="button"
                        onClick={() => setActiveSubSection("plan")}
                        className={`px-4 sm:px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeSubSection === "plan" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                    >
                        Future Treatment Plan
                    </button>
                </div>
            </div>

            {activeSubSection === "today" ? (
                <div className="space-y-4 sm:space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Procedures Completed This Session</h4>
                            {selectedProcedureIds.length > 0 && (
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold text-brand-blue">
                                        {selectedProcedureIds.length} selected
                                    </span>
                                    <button
                                        type="button"
                                        onClick={deleteSelectedProcedures}
                                        className="px-3 py-1 bg-red-50 text-red-600 rounded-lg text-[10px] font-black hover:bg-red-100 transition-all"
                                    >
                                        Delete Selected
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {selectedProcedureIds.length === 0 && formData.procedures.length > 0 ? (
                                <button
                                    type="button"
                                    onClick={selectAllProcedures}
                                    className="px-3 py-1 bg-gray-200 text-gray-700 rounded-lg text-[10px] font-black hover:bg-gray-300 transition-all"
                                >
                                    Select All
                                </button>
                            ) : formData.procedures.length > 0 && selectedProcedureIds.length === formData.procedures.length ? (
                                <button
                                    type="button"
                                    onClick={deselectAllProcedures}
                                    className="px-3 py-1 bg-gray-200 text-gray-700 rounded-lg text-[10px] font-black hover:bg-gray-300 transition-all"
                                >
                                    Deselect All
                                </button>
                            ) : null}
                            <button
                                type="button"
                                onClick={() => setFormData({
                                    ...formData,
                                    procedures: [...formData.procedures, { name: "", notes: "", cost: 0, date: new Date().toISOString() }]
                                })}
                                className="px-4 sm:px-5 py-2 sm:py-2.5 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                            >
                                <PlusIcon size={14} /> Add Procedure
                            </button>
                        </div>
                    </div>

                    {/* Multi-selection for adding multiple services at once */}
                    <div className="p-4 sm:p-6 bg-gray-50 border border-gray-200 rounded-2xl space-y-4">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Multiple Services to Add</h4>
                            <button
                                type="button"
                                onClick={() => {
                                    // Get selected services from the checkboxes
                                    const searchLower = procedureMultiSearch.toLowerCase();
                                    const filtered = services.filter(s => 
                                        s.serviceType === 'Treatment' && 
                                        s.name.toLowerCase().includes(searchLower) && 
                                        selectedMultiProcedures.includes(s.id)
                                    );
                                    const newProcItems = filtered.map(s => ({
                                        name: s.name,
                                        notes: "",
                                        cost: s.isPerUnit ? s.price : 0,
                                        quantity: s.isPerUnit ? 1 : undefined,
                                        date: new Date().toISOString()
                                    }));
                                    setFormData({
                                        ...formData,
                                        procedures: [...formData.procedures, ...newProcItems]
                                    });
                                    setSelectedMultiProcedures([]);
                                }}
                                className="px-4 py-2 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                            >
                                <PlusIcon size={14} /> Add Selected Procedures
                            </button>
                        </div>
                        <div className="relative">
                            <input
                                type="text"
                                placeholder="Search procedures..."
                                value={procedureMultiSearch}
                                onChange={(e) => setProcedureMultiSearch(e.target.value)}
                                className="w-full p-2.5 sm:p-3 pl-8 sm:pl-10 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                            />
                            <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1">
                            {services.filter(s => 
                                s.serviceType === 'Treatment' && 
                                s.name.toLowerCase().includes(procedureMultiSearch.toLowerCase())
                            ).map(service => (
                                <div key={service.id} className="flex items-center gap-2 p-2 border border-gray-100 rounded-lg bg-white hover:bg-gray-50 transition-all">
                                    <input
                                        type="checkbox"
                                        checked={selectedMultiProcedures.includes(service.id)}
                                        onChange={(e) => {
                                            if (e.target.checked) {
                                                setSelectedMultiProcedures(prev => [...prev, service.id]);
                                            } else {
                                                setSelectedMultiProcedures(prev => prev.filter(id => id !== service.id));
                                            }
                                        }}
                                        className="h-4 w-4"
                                    />
                                    <span className="text-xs font-bold text-gray-700">{service.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-4">
                        {formData.procedures.map((p, idx) => {
                            const searchState = procedureSearchStates[idx] || { search: "", showDropdown: false }
                            const filteredServices = filterServices(searchState.search)

                            return (
                                <div key={idx} className={`p-4 sm:p-6 bg-gray-50 border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 relative group ${selectedProcedureIds.includes(idx) ? 'border-brand-blue bg-blue-50' : ''}`}>
                                    <button
                                        type="button"
                                        onClick={() => toggleProcedureSelection(idx)}
                                        className="absolute -top-2 -left-2 bg-white h-7 w-7 sm:h-8 sm:w-8 rounded-full border border-gray-200 text-gray-400 hover:text-brand-blue transition-all shadow-sm flex items-center justify-center"
                                    >
                                        {selectedProcedureIds.includes(idx) ? <Check size={12} className="text-brand-blue" /> : null}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newProcs = [...formData.procedures];
                                            newProcs.splice(idx, 1);
                                            setFormData({ ...formData, procedures: newProcs });
                                            if (selectedProcedureIds.includes(idx)) {
                                                setSelectedProcedureIds(prev => prev.filter(id => id !== idx));
                                            }
                                        }}
                                        className="absolute -top-2 -right-2 bg-white h-7 w-7 sm:h-8 sm:w-8 rounded-full border border-gray-100 text-gray-400 hover:text-red-500 transition-all shadow-sm flex items-center justify-center"
                                    >
                                        <Trash2Icon size={12} />
                                    </button>

                                   

                                    <div className="md:col-span-6 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Procedure Name (Custom)</label>
                                        <input
                                            placeholder="Name..."
                                            value={p.name || ""}
                                            onChange={e => {
                                                const newProcs = [...formData.procedures];
                                                newProcs[idx].name = e.target.value;
                                                setFormData({ ...formData, procedures: newProcs });
                                            }}
                                            className="w-full p-2.5 sm:p-3 bg-black text-white border border-gray-100 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                                        />
                                    </div>

                                                                  </div>
                            )
                        })}
                    </div>
                </div>
            ) : (
                <div className="space-y-4 sm:space-y-6">
                    <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Proposed Future Interventions</h4>
                            {selectedPlanIds.length > 0 && (
                                <div className="flex items-center gap-2">
                                    <span className="text-[10px] font-bold text-brand-blue">
                                        {selectedPlanIds.length} selected
                                    </span>
                                    <button
                                        type="button"
                                        onClick={deleteSelectedPlans}
                                        className="px-3 py-1 bg-red-50 text-red-600 rounded-lg text-[10px] font-black hover:bg-red-100 transition-all"
                                    >
                                        Delete Selected
                                    </button>
                                </div>
                            )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            {selectedPlanIds.length === 0 && formData.treatmentPlan.length > 0 ? (
                                <button
                                    type="button"
                                    onClick={selectAllPlans}
                                    className="px-3 py-1 bg-gray-200 text-gray-700 rounded-lg text-[10px] font-black hover:bg-gray-300 transition-all"
                                >
                                    Select All
                                </button>
                            ) : formData.treatmentPlan.length > 0 && selectedPlanIds.length === formData.treatmentPlan.length ? (
                                <button
                                    type="button"
                                    onClick={deselectAllPlans}
                                    className="px-3 py-1 bg-gray-200 text-gray-700 rounded-lg text-[10px] font-black hover:bg-gray-300 transition-all"
                                >
                                    Deselect All
                                </button>
                            ) : null}
                            <button
                                type="button"
                                onClick={() => setFormData({
                                    ...formData,
                                    treatmentPlan: [...formData.treatmentPlan, { plannedProcedure: "", estimatedCost: 0, priority: "Medium" }]
                                })}
                                className="px-4 sm:px-5 py-2 sm:py-2.5 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                            >
                                <PlusIcon size={14} /> Add Planning Item
                            </button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {/* Multi-selection for adding multiple services at once */}
                        <div className="p-4 sm:p-6 bg-white border border-gray-200 rounded-2xl space-y-4">
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                                <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Multiple Services to Add</h4>
                                <button
                                    type="button"
                                    onClick={() => {
                                        // Get selected services from the checkboxes
                                        const searchLower = planMultiSearch.toLowerCase();
                                        const filtered = services.filter(s => 
                                            s.serviceType === 'Treatment' && 
                                            s.name.toLowerCase().includes(searchLower) && 
                                            selectedMultiPlans.includes(s.id)
                                        );
                                        const newPlanItems = filtered.map(s => ({
                                            plannedProcedure: s.name,
                                            priority: "Medium" as const,
                                            serviceId: s.id
                                        }));
                                        setFormData({
                                            ...formData,
                                            treatmentPlan: [...formData.treatmentPlan, ...newPlanItems]
                                        });
                                        setSelectedMultiPlans([]);
                                    }}
                                    className="px-4 py-2 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                                >
                                    <PlusIcon size={14} /> Add Selected Services
                                </button>
                            </div>
                            <div className="relative">
                                <input
                                    type="text"
                                    placeholder="Search services..."
                                    value={planMultiSearch}
                                    onChange={(e) => setPlanMultiSearch(e.target.value)}
                                    className="w-full p-2.5 sm:p-3 pl-8 sm:pl-10 bg-gray-50 border border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                                />
                                <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-64 overflow-y-auto p-1">
                                {services.filter(s => 
                                    s.serviceType === 'Treatment' && 
                                    s.name.toLowerCase().includes(planMultiSearch.toLowerCase())
                                ).map(service => (
                                    <div key={service.id} className="flex items-center gap-2 p-2 border border-gray-100 rounded-lg hover:bg-gray-50 transition-all">
                                        <input
                                            type="checkbox"
                                            checked={selectedMultiPlans.includes(service.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedMultiPlans(prev => [...prev, service.id]);
                                                } else {
                                                    setSelectedMultiPlans(prev => prev.filter(id => id !== service.id));
                                                }
                                            }}
                                            className="h-4 w-4"
                                        />
                                        <span className="text-xs font-bold text-gray-700">{service.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {formData.treatmentPlan.map((item, idx) => {
                            const searchState = planSearchStates[idx] || { search: "", showDropdown: false }
                            const filteredServices = filterServices(searchState.search)

                            // Get color classes for priority badge
                            const getPriorityStyle = () => {
                                switch(item.priority) {
                                    case "High":
                                        return "bg-red-100 text-red-700 border border-red-200";
                                    case "Medium":
                                        return "bg-yellow-100 text-yellow-700 border border-yellow-200";
                                    case "Low":
                                        return "bg-green-100 text-green-700 border border-green-200";
                                    default:
                                        return "bg-gray-100 text-gray-700 border border-gray-200";
                                }
                            };

                            return (
                                <div key={idx} className={`p-4 sm:p-6 bg-white border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-6 relative group shadow-sm ${selectedPlanIds.includes(idx) ? 'border-brand-blue bg-blue-50' : ''}`}>
                                    <button
                                        type="button"
                                        onClick={() => togglePlanSelection(idx)}
                                        className="absolute -top-2 -left-2 bg-gray-50 h-7 w-7 sm:h-8 sm:w-8 rounded-full border border-gray-200 text-gray-400 hover:text-brand-blue transition-all shadow-sm flex items-center justify-center"
                                    >
                                        {selectedPlanIds.includes(idx) ? <Check size={12} className="text-brand-blue" /> : null}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const newPlan = [...formData.treatmentPlan];
                                            newPlan.splice(idx, 1);
                                            setFormData({ ...formData, treatmentPlan: newPlan });
                                            if (selectedPlanIds.includes(idx)) {
                                                setSelectedPlanIds(prev => prev.filter(id => id !== idx))
                                            }
                                        }}
                                        className="absolute -top-2 -right-2 bg-gray-50 h-7 w-7 sm:h-8 sm:w-8 rounded-full border border-gray-100 text-gray-400 hover:text-red-500 transition-all flex items-center justify-center"
                                    >
                                        <Trash2Icon size={12} />
                                    </button>

                                    <div className="md:col-span-6 space-y-2 relative" ref={(el) => { dropdownRefs.current[idx] = el }}>
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Planned Service</label>
                                        <div className="relative">
                                            <input
                                                type="text"
                                                placeholder="Search services..."
                                                value={searchState.search}
                                                onChange={(e) => setPlanSearchStates({
                                                    ...planSearchStates,
                                                    [idx]: { ...searchState, search: e.target.value }
                                                })}
                                                onFocus={() => setPlanSearchStates({
                                                    ...planSearchStates,
                                                    [idx]: { ...searchState, showDropdown: true }
                                                })}
                                                className="w-full p-2.5 sm:p-3 pl-8 sm:pl-10 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                            />
                                            <Search className="absolute left-2.5 sm:left-3 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
                                        </div>

                                        {searchState.showDropdown && (
                                            <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-xl shadow-lg max-h-48 overflow-y-auto">
                                                <button
                                                    onClick={() => {
                                                        const newPlan = [...formData.treatmentPlan];
                                                        newPlan[idx] = { ...newPlan[idx], plannedProcedure: "", serviceId: undefined };
                                                        setFormData({ ...formData, treatmentPlan: newPlan });
                                                        setPlanSearchStates({
                                                            ...planSearchStates,
                                                            [idx]: { search: "", showDropdown: false }
                                                        });
                                                    }}
                                                    className="w-full px-3 sm:px-4 py-2 text-left text-xs font-bold text-gray-600 hover:bg-gray-50 transition-colors"
                                                >
                                                    Custom Plan...
                                                </button>
                                                {filteredServices.map((service) => (
                                                    <button
                                                        key={service.id}
                                                        onClick={() => {
                                                            const newPlan = [...formData.treatmentPlan];
                                                            newPlan[idx] = { 
                                                                ...newPlan[idx], 
                                                                plannedProcedure: service.name, 
                                                                serviceId: service.id 
                                                            };
                                                            setFormData({ ...formData, treatmentPlan: newPlan });
                                                            setPlanSearchStates({
                                                                ...planSearchStates,
                                                                [idx]: { search: "", showDropdown: false }
                                                            });
                                                        }}
                                                        className={`w-full px-3 sm:px-4 py-2 text-left text-xs font-bold hover:bg-gray-50 transition-colors ${item.plannedProcedure === service.name ? 'bg-brand-blue/5 text-brand-blue' : 'text-gray-900'}`}
                                                    >
                                                        {service.name}
                                                    </button>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="md:col-span-3 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Priority</label>
                                        <div className="flex items-center gap-2">
                                            <select
                                                value={item.priority}
                                                onChange={e => {
                                                    const newPlan = [...formData.treatmentPlan];
                                                    newPlan[idx].priority = e.target.value as any;
                                                    setFormData({ ...formData, treatmentPlan: newPlan });
                                                }}
                                                className="w-full p-2.5 sm:p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-[10px] font-black uppercase tracking-widest"
                                            >
                                                <option value="Low">Low</option>
                                                <option value="Medium">Medium</option>
                                                <option value="High">High</option>
                                            </select>
                                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase border ${getPriorityStyle()}`}>
                                                {item.priority}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="md:col-span-3 space-y-2 flex items-end">
                                        <div className="w-full flex items-center gap-2">
                                            <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Taken</label>
                                            <input
                                                type="checkbox"
                                                checked={!!item.taken}
                                                onChange={e => {
                                                    const newPlan = [...formData.treatmentPlan];
                                                    newPlan[idx].taken = e.target.checked;
                                                    setFormData({ ...formData, treatmentPlan: newPlan });
                                                }}
                                                className="h-4 w-4"
                                            />
                                        </div>
                                    </div>

                                    <div className="md:col-span-12 space-y-2">
                                        <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Plan Description</label>
                                        <input
                                            placeholder="Specific instructions..."
                                            value={item.plannedProcedure || ""}
                                            onChange={e => {
                                                const newPlan = [...formData.treatmentPlan];
                                                newPlan[idx].plannedProcedure = e.target.value;
                                                setFormData({ ...formData, treatmentPlan: newPlan });
                                            }}
                                            className="w-full p-2.5 sm:p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    )
}
