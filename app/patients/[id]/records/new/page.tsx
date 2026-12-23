"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { BASE_API_URL, authFetch } from "@/lib/api";
import { toast } from "react-hot-toast";
import {
    ChevronLeft, Save, Loader2, ClipboardList, HeartPulse,
    Pill, Activity, FlaskConical, Plus, X, Calendar,
  } from "lucide-react";

/* ── Brand tokens ── */
const C = { primary: "#36475B", accent: "#DE183A", emerald: "#059669", amber: "#D97706" };

interface Service {
  id: number;
  name: string;
  price: number;
  serviceType: "Treatment" | "Lab";
  description?: string;
  isPerUnit?: boolean;
  unit?: string;
}

type Medication = { drug: string; dosage: string };

type VitalKey = "bp" | "pulse" | "temp" | "rr" | "spo2" | "weight" | "height" | "bmi";
const VITAL_LABELS: Record<VitalKey, string> = {
  bp: "Blood Pressure", pulse: "Pulse (bpm)", temp: "Temperature", rr: "Resp. Rate",
  spo2: "SpO₂ (%)", weight: "Weight (kg)", height: "Height (cm)", bmi: "BMI",
};

export default function NewRecordPage() {
  const params    = useParams();
  const router    = useRouter();
  const patientId = params?.id as string;

  const [services,  setServices]  = useState<Service[]>([]);
  const [loading,   setLoading]   = useState(false);
  const [doctorId,  setDoctorId]  = useState("");
  const [isFirstVisit, setIsFirstVisit] = useState(true);

  const [form, setForm] = useState({
    chiefComplaint:          "",
    description:             "",
    historyOfPresentIllness: "",
    pastMedicalHistory:      "",
    pastDentalHistory:       "",
    extraOralExamination:    "",
    intraOralExamination:    "",
    prescribedMedicine:      "",
    dosage:                  "",
    followUpDate:            "",
    urgency:                 "Routine" as "Routine" | "Urgent" | "Emergency",
  });

  const [vitalSigns, setVitalSigns] = useState<Record<VitalKey, string>>({
    bp: "", pulse: "", temp: "", rr: "", spo2: "", weight: "", height: "", bmi: "",
  });

  const [medications,      setMedications]      = useState<Medication[]>([]);
  const [selectedServices, setSelectedServices] = useState<number[]>([]);
  const [discounts,        setDiscounts]        = useState<Record<number, string>>({});
  const [serviceQuantities, setServiceQuantities] = useState<Record<number, string>>({});
  const [files,            setFiles]            = useState<File[]>([]);

  /* ── Load doctor from localStorage + services ── */
  useEffect(() => {
    const stored = localStorage.getItem("user");
    if (stored) {
      try { setDoctorId(JSON.parse(stored).id || ""); } catch {}
    }
    authFetch(`${BASE_API_URL}/services`)
      .then(r => r.ok ? r.json() : [])
      .then(setServices)
      .catch(() => {});

    if (patientId) {
      authFetch(`${BASE_API_URL}/patients/${patientId}`)
        .then(r => r.ok ? r.json() : null)
        .then(data => {
          if (data && data.medicalRecords && data.medicalRecords.length > 0) {
            setIsFirstVisit(false);
          }
        })
        .catch(() => {});
    }
  }, [patientId]);

  /* ── Handlers ── */
  const field = (key: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm(prev => ({ ...prev, [key]: e.target.value }));

  const toggleService = (id: number) =>
    setSelectedServices(prev =>
      prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]
    );

  const addMed = () => setMedications(prev => [...prev, { drug: "", dosage: "" }]);
  const removeMed = (i: number) => setMedications(prev => prev.filter((_, j) => j !== i));
  const updateMed = (i: number, key: keyof Medication, val: string) =>
    setMedications(prev => prev.map((m, j) => j === i ? { ...m, [key]: val } : m));

  const handleSubmit = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (isFirstVisit && !form.chiefComplaint.trim()) { toast.error("Chief Complaint is required"); return; }
    if (!doctorId) { toast.error("Doctor session not found — please log in again"); return; }

    setLoading(true);
    try {
      const fd = new FormData();
      fd.append("patientId", patientId);
      fd.append("doctorId",  doctorId);

      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v); });

      const vitalsWithValues: Record<string, string> = {};
      (Object.keys(vitalSigns) as VitalKey[]).forEach(k => {
        if (vitalSigns[k]) vitalsWithValues[k] = vitalSigns[k];
      });
      if (Object.keys(vitalsWithValues).length) fd.append("vitalSigns", JSON.stringify(vitalsWithValues));

      if (medications.filter(m => m.drug).length)
        fd.append("medications", JSON.stringify(medications.filter(m => m.drug)));

      const cleanedServiceIds = selectedServices
        .map((id) => Number(id))
        .filter((n) => !Number.isNaN(n));

      if (cleanedServiceIds.length) {
        fd.append("serviceIds", JSON.stringify(cleanedServiceIds));
        fd.append("discounts", JSON.stringify(discounts));
        const quantitiesToSend = cleanedServiceIds.reduce((acc, id) => {
          acc[id] = Number(serviceQuantities[id]) || 1;
          return acc;
        }, {} as Record<number, number>);
        fd.append("serviceQuantities", JSON.stringify(quantitiesToSend));
      }

      files.forEach(f => fd.append("files", f));

      const res = await authFetch(`${BASE_API_URL}/record`, { method: "POST", body: fd });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || "Failed to create record");
      }

      toast.success("Medical record created successfully");
      router.push(`/patients/${patientId}`);
    } catch (err: any) {
      toast.error(err.message || "Submission failed");
    } finally {
      setLoading(false);
    }
  }, [form, vitalSigns, medications, selectedServices, discounts, files, patientId, doctorId]);

  /* ── Split services by type ── */
  const treatmentServices = services.filter(s => s.serviceType === "Treatment");
  const labServices       = services.filter(s => s.serviceType === "Lab");

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <form onSubmit={handleSubmit} noValidate>

        {/* Header */}
        <header className="bg-white border-b px-8 py-5 flex justify-between items-center sticky top-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="p-2.5 border border-slate-200 rounded-xl hover:bg-slate-50 transition-colors"
            >
              <ChevronLeft size={20} style={{ color: C.primary }} />
            </button>
            <div>
              <h1 className="text-lg font-black uppercase tracking-tight" style={{ color: C.primary }}>
                New Medical Record
              </h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Patient ID · {patientId.slice(0, 8)}…</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 px-8 py-3 rounded-xl text-white text-xs font-black uppercase shadow-sm hover:opacity-90 disabled:opacity-50 transition-all"
            style={{ backgroundColor: C.accent }}
          >
            {loading ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
            Save Record
          </button>
        </header>

        <div className="max-w-[1400px] mx-auto px-8 py-8 grid grid-cols-12 gap-8">

          {/* ── LEFT COLUMN ── */}
          <div className="col-span-12 lg:col-span-8 space-y-6">

            {/* Section 1: Clinical Assessment */}
            <Section icon={<ClipboardList size={16} />} title="Clinical Assessment" color={C.accent}>
              <div className="space-y-6">
                
                {/* Chief Complaint */}
                <FormField label="Chief Complaint *" required={isFirstVisit}>
                  <input
                    value={form.chiefComplaint}
                    onChange={field("chiefComplaint")}
                    required={isFirstVisit}
                    placeholder="Primary reason for visit…"
                    className="w-full border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-red-400 outline-none"
                  />
                </FormField>

                {/* Vitals */}
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-black uppercase text-emerald-600 tracking-widest mb-3 flex items-center gap-2">
                    <Activity size={12} /> Vital Signs
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {(Object.keys(VITAL_LABELS) as VitalKey[]).map(k => (
                      <FormField key={k} label={VITAL_LABELS[k]}>
                        <input
                          value={vitalSigns[k]}
                          onChange={e => setVitalSigns(prev => ({ ...prev, [k]: e.target.value }))}
                          placeholder="—"
                          className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold focus:border-emerald-400 outline-none transition-colors"
                        />
                      </FormField>
                    ))}
                  </div>
                </div>

                {/* Clinical Notes */}
                <FormField label="Description / Clinical Observations">
                  <textarea
                    value={form.description}
                    onChange={field("description")}
                    rows={3}
                    placeholder="General observations and clinical findings..."
                    className="w-full border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-red-400 outline-none resize-none"
                  />
                </FormField>
              </div>
            </Section>

            {/* Section 2: Patient History */}
            <Section icon={<ClipboardList size={16} />} title="Patient History" color={C.primary}>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="col-span-1 md:col-span-2">
                    <FormField label="History of Present Illness">
                      <textarea value={form.historyOfPresentIllness} onChange={field("historyOfPresentIllness")} rows={2}
                        className="w-full border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-slate-400 outline-none resize-none" />
                    </FormField>
                  </div>
                  <FormField label="Past Medical History">
                    <textarea value={form.pastMedicalHistory} onChange={field("pastMedicalHistory")} rows={2}
                      className="w-full border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-slate-400 outline-none resize-none" />
                  </FormField>
                  <FormField label="Past Dental History">
                    <textarea value={form.pastDentalHistory} onChange={field("pastDentalHistory")} rows={2}
                      className="w-full border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-slate-400 outline-none resize-none" />
                  </FormField>
                </div>
            </Section>

            {/* Section 3: Examination */}
            <Section icon={<ClipboardList size={16} />} title="Examination" color={C.primary}>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <FormField label="Extra-Oral Examination">
                    <textarea value={form.extraOralExamination} onChange={field("extraOralExamination")} rows={3}
                      className="w-full border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-slate-400 outline-none resize-none" />
                  </FormField>
                  <FormField label="Intra-Oral Examination">
                    <textarea value={form.intraOralExamination} onChange={field("intraOralExamination")} rows={3}
                      className="w-full border-2 border-slate-100 rounded-2xl px-4 py-3 text-sm font-bold focus:border-slate-400 outline-none resize-none" />
                  </FormField>
               </div>
            </Section>

          </div>

          {/* ── RIGHT COLUMN ── */}
          <div className="col-span-12 lg:col-span-4 space-y-6">

            {/* Urgency */}
            <Section icon={<HeartPulse size={16} />} title="Urgency" color={C.primary}>
              <div className="grid grid-cols-3 gap-2">
                {(["Routine", "Urgent", "Emergency"] as const).map(u => (
                  <button
                    key={u} type="button"
                    onClick={() => setForm(prev => ({ ...prev, urgency: u }))}
                    className={`py-2.5 rounded-xl text-xs font-black uppercase transition-all ${
                      form.urgency === u
                        ? u === "Emergency" ? "bg-red-600 text-white"
                          : u === "Urgent"    ? "bg-amber-500 text-white"
                          : "bg-slate-700 text-white"
                        : "bg-slate-100 text-slate-400 hover:bg-slate-200"
                    }`}
                  >
                    {u}
                  </button>
                ))}
              </div>
            </Section>

            {/* Follow-up Appointment */}
            <Section icon={<Calendar size={16} />} title="Follow-up Appointment" color={C.emerald}>
              <div className="space-y-3">
                <p className="text-[10px] font-bold text-slate-400">Schedule next visit (optional)</p>
                <input
                  type="datetime-local"
                  value={form.followUpDate}
                  onChange={field("followUpDate")}
                  className="w-full border-2 border-slate-100 rounded-xl px-4 py-3 text-sm font-bold focus:border-emerald-400 outline-none"
                />
              </div>
            </Section>

            {/* Treatment Services */}
            {treatmentServices.length > 0 && (
              <Section icon={<ClipboardList size={16} />} title="Treatment Services" color={C.primary}>
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {treatmentServices.map(s => {
                    const checked = selectedServices.includes(s.id);
                    return (
                      <div key={s.id} className={`rounded-xl border-2 transition-all ${checked ? "border-slate-400 bg-slate-50" : "border-slate-100"}`}>
                        <label className="flex items-center gap-3 cursor-pointer p-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleService(s.id)}
                            className="accent-slate-700 w-4 h-4"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-black text-slate-700 truncate">{s.name}</p>
                            <p className="text-[10px] text-slate-400">ETB {s.price}</p>
                          </div>
                        </label>
                        {checked && (
                          <div className="px-3 pb-3 space-y-2">
                            {s.isPerUnit && (
                              <div className="flex items-center gap-2">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest whitespace-nowrap">Qty:</label>
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={serviceQuantities[s.id] || "1"}
                                  onChange={e => setServiceQuantities(prev => ({ ...prev, [s.id]: e.target.value }))}
                                  className="w-20 border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-slate-400"
                                />
                                <span className="text-[10px] text-slate-400">x Birr {s.price} = Birr {(s.price * (Number(serviceQuantities[s.id]) || 1)).toFixed(2)}</span>
                              </div>
                            )}
                            <input
                              type="number"
                              placeholder="Discount (ETB)"
                              value={discounts[s.id] || ""}
                              onChange={e => setDiscounts(prev => ({ ...prev, [s.id]: e.target.value }))}
                              className="w-full border border-slate-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-slate-400"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Section>
            )}

            {/* Prescriptions (Moved from Left) */}
            <Section icon={<Pill size={16} />} title="Prescriptions" color={C.amber}>
              <div className="space-y-3">
                <div className="grid grid-cols-1 gap-4">
                  <FormField label="Prescribed Medicine">
                    <input value={form.prescribedMedicine} onChange={field("prescribedMedicine")}
                      className="w-full border-2 border-slate-100 rounded-xl px-3 py-2.5 text-sm font-bold focus:border-amber-400 outline-none" />
                  </FormField>
                  <FormField label="Dosage">
                    <input value={form.dosage} onChange={field("dosage")}
                      className="w-full border-2 border-slate-100 rounded-xl px-3 py-2.5 text-sm font-bold focus:border-amber-400 outline-none" />
                  </FormField>
                </div>
                {/* Medication list */}
                <div>
                  <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-2">Medication List</p>
                  <div className="space-y-2">
                    {medications.map((m, i) => (
                      <div key={i} className="flex gap-2 items-center">
                        <input
                          value={m.drug}
                          onChange={e => updateMed(i, "drug", e.target.value)}
                          placeholder="Drug"
                          className="flex-1 border-2 border-slate-100 rounded-xl px-3 py-2 text-xs font-bold focus:border-amber-400 outline-none"
                        />
                        <input
                          value={m.dosage}
                          onChange={e => updateMed(i, "dosage", e.target.value)}
                          placeholder="Dosage"
                          className="w-20 border-2 border-slate-100 rounded-xl px-3 py-2 text-xs font-bold focus:border-amber-400 outline-none"
                        />
                        <button type="button" onClick={() => removeMed(i)} className="text-red-400 hover:text-red-600">
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={addMed}
                    className="mt-2 flex items-center gap-2 text-[11px] font-black uppercase text-amber-600 hover:text-amber-800"
                  >
                    <Plus size={14} /> Add Medication
                  </button>
                </div>
              </div>
            </Section>

            {/* Lab Services */}
            {labServices.length > 0 && (
              <Section icon={<FlaskConical size={16} />} title="Lab Services" color="#7C3AED">
                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {labServices.map(s => {
                    const checked = selectedServices.includes(s.id);
                    return (
                      <div key={s.id} className={`rounded-xl border-2 transition-all ${checked ? "border-purple-400 bg-purple-50" : "border-slate-100"}`}>
                        <label className="flex items-center gap-3 cursor-pointer p-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleService(s.id)}
                            className="accent-purple-600 w-4 h-4"
                          />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-black text-slate-700 truncate">{s.name}</p>
                            <p className="text-[10px] text-slate-400">ETB {s.price}</p>
                          </div>
                        </label>
                        {checked && (
                          <div className="px-3 pb-3 space-y-2">
                            {s.isPerUnit && (
                              <div className="flex items-center gap-2">
                                <label className="text-[10px] font-black text-purple-400 uppercase tracking-widest whitespace-nowrap">Qty:</label>
                                <input
                                  type="number"
                                  min="1"
                                  step="1"
                                  value={serviceQuantities[s.id] || "1"}
                                  onChange={e => setServiceQuantities(prev => ({ ...prev, [s.id]: e.target.value }))}
                                  className="w-20 border border-purple-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-purple-400"
                                />
                                <span className="text-[10px] text-purple-400">x Birr {s.price} = Birr {(s.price * (Number(serviceQuantities[s.id]) || 1)).toFixed(2)}</span>
                              </div>
                            )}
                            <input
                              type="number"
                              placeholder="Discount (ETB)"
                              value={discounts[s.id] || ""}
                              onChange={e => setDiscounts(prev => ({ ...prev, [s.id]: e.target.value }))}
                              className="w-full border border-purple-200 rounded-lg px-2 py-1.5 text-xs focus:outline-none focus:border-purple-400"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                {selectedServices.some(id => labServices.find(s => s.id === id)) && (
                  <p className="text-[10px] font-bold text-purple-600 mt-2 flex items-center gap-1">
                    <FlaskConical size={10} /> Selected lab services will appear in the Lab module
                  </p>
                )}
              </Section>
            )}

            {/* Attachments */}
            <Section icon={<ClipboardList size={16} />} title="Attachments" color={C.amber}>
              <label className="flex flex-col items-center justify-center h-24 border-2 border-dashed border-slate-200 rounded-2xl cursor-pointer hover:border-amber-300 hover:bg-amber-50 transition-all">
                <Plus size={20} className="text-slate-300 mb-1" />
                <p className="text-[10px] font-black uppercase text-slate-400">Add Files</p>
                <input
                  type="file" multiple className="hidden"
                  onChange={e => { if (e.target.files) setFiles(prev => [...prev, ...Array.from(e.target.files!)]); }}
                />
              </label>
              {files.map((f, i) => (
                <div key={i} className="flex items-center justify-between text-[11px] font-bold text-slate-500 bg-slate-50 rounded-xl px-3 py-2">
                  <span className="truncate">{f.name}</span>
                  <button type="button" onClick={() => setFiles(prev => prev.filter((_, j) => j !== i))} className="text-red-400 ml-2">
                    <X size={14} />
                  </button>
                </div>
              ))}
            </Section>

          </div>
        </div>
      </form>
    </div>
  );
}

/* ── Section card ── */
function Section({ icon, title, color, children }: { icon: React.ReactNode; title: string; color: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-[28px] border border-slate-100 shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-50 flex items-center gap-2">
        <span style={{ color }}>{icon}</span>
        <h3 className="text-xs font-black uppercase tracking-[0.2em]" style={{ color }}>{title}</h3>
      </div>
      <div className="p-6">{children}</div>
    </div>
  );
}

/* ── Form field ── */
function FormField({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-[10px] font-black uppercase text-slate-400 tracking-widest mb-1.5">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}
