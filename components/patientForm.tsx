"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import {
  ChevronLeft, Save, Loader2, User, MapPin, ClipboardList, HeartPulse,
  Plus, X, UploadCloud, CheckCircle2, Stethoscope, Info, AlertCircle, Calendar,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../lib/api";

/* ------------------------------------------------------------------ */
/*  CONSTANTS                                                           */
/* ------------------------------------------------------------------ */

const DISEASE_FIELDS = [
  { id: "highBloodPressure",      label: "High Blood Pressure" },
  { id: "asthma",                 label: "Asthma" },
  { id: "cancer",                 label: "Cancer" },
  { id: "diabetes",               label: "Diabetes" },
  { id: "epilepsy",               label: "Epilepsy" },
  { id: "gastrointestinalDisease",label: "Gastrointestinal Disease" },
  { id: "heartMurmur",            label: "Heart Murmur" },
  { id: "heartProblems",          label: "Heart Problems" },
  { id: "hepatitisA_B_C",         label: "Hepatitis A/B/C" },
  { id: "aids_hiv",               label: "HIV / AIDS" },
  { id: "jaundice",               label: "Jaundice" },
  { id: "kidneyDisease",          label: "Kidney Disease" },
  { id: "mentalIllness",          label: "Mental Illness" },
  { id: "rheumaticFever",         label: "Rheumatic Fever" },
  { id: "stroke",                 label: "Stroke" },
  { id: "tuberculosis",           label: "Tuberculosis" },
  { id: "thyroidDisease",         label: "Thyroid Disease" },
  { id: "ulcers",                 label: "Ulcers" },
];

const DENTAL_SYMPTOMS = [
  { id: "painSensitivity",         label: "Pain / Sensitivity" },
  { id: "jawJointProblems",        label: "Jaw Joint Problems" },
  { id: "bleedingGums",            label: "Bleeding Gums" },
  { id: "badBreath",               label: "Bad Breath" },
  { id: "headaches",               label: "Headaches" },
  { id: "grindTeeth",              label: "Grind Teeth" },
  { id: "happyWithSmile",          label: "Happy With Smile" },
  { id: "difficultiesPastTreatment", label: "Difficulties Past Treatment" },
];

const REASON_OPTIONS = ["Check-up", "Cleaning", "Toothache", "Other"];
const REFERRAL_OPTIONS = ["Facebook", "TikTok", "Instagram", "TV/Radio", "Previous Patient", "Outside Sign", "Mail", "Neighbor", "Other"];
const CONTACT_OPTIONS  = ["Call", "Text", "Email"];
const MARITAL_OPTIONS  = ["Single", "Married", "Divorced", "Widowed"];

/* ------------------------------------------------------------------ */
/*  DEFAULT STATE                                                       */
/* ------------------------------------------------------------------ */

const defaultIntake = {
  /* Personal */
  preferredName:            "",
  maritalStatus:            "",
  homePhone:                "",
  workPhone:                "",
  cellPhone:                "",
  reasonForVisit:           "Check-up",
  /* Marketing */
  referredBy:               "",
  preferredContact:         "Call",
  consentPromotions:        false,
  /* Medical History */
  everBeenHospitalized:     false,
  hospitalizationReason:    "",
  hospitalizationYear:      "",
  currentMedications:       "",
  useTobacco:               false,
  anyAllergies:             false,
  allergyDetails:           "",
  anemiaOrBleedAbnormally:  false,
  isPregnant:               false,
  otherMedicalProblems:     false,
  otherMedicalProblemDetails: "",
  /* Disease Checklist */
  highBloodPressure: false, asthma: false, cancer: false, diabetes: false,
  epilepsy: false, gastrointestinalDisease: false, heartMurmur: false,
  heartProblems: false, hepatitisA_B_C: false, aids_hiv: false,
  jaundice: false, kidneyDisease: false, mentalIllness: false,
  rheumaticFever: false, stroke: false, tuberculosis: false,
  thyroidDisease: false, ulcers: false,
  medicalNotes: "",
  /* Dental History */
  difficultiesPastTreatment: false,
  anxietyScale:              5,
  lastDentalVisit:           "",
  lastVisitTreatment:        "",
  painSensitivity:           false,
  jawJointProblems:          false,
  bleedingGums:              false,
  badBreath:                 false,
  headaches:                 false,
  grindTeeth:                false,
  happyWithSmile:            false,
  smileRating:               8,
};

/* ================================================================== */
/*  MAIN COMPONENT                                                      */
/* ================================================================== */

export default function PatientFullFormPage() {
  const router    = useRouter();
  const params    = useParams();
  const patientId = params?.id as string | undefined;

  const [loading,              setLoading]              = useState(false);
  const [fetching,             setFetching]             = useState(false);
  const [showIntake,           setShowIntake]           = useState(false);
  const [doctors,              setDoctors]              = useState<any[]>([]);
  const [services,             setServices]             = useState<{ id: number; name: string; price: number }[]>([]);
  const [patientAppointments,  setPatientAppointments]  = useState<any[]>([]);
  const [attachments,          setAttachments]          = useState<File[]>([]);
  const [errors,               setErrors]               = useState<Record<string, string>>({});
  const [apptData,             setApptData]             = useState({ serviceId: "", appointmentDate: "", notes: "" });

  const [formData, setFormData] = useState({
    firstName:        "",
    lastName:         "",
    gender:           "Male",
    age:              "",
    phoneNumber:      "",
    email:            "",
    cardNumber:       "",
    city:             "Addis Ababa",
    subcity:          "",
    houseNumber:      "",
    allergies:        "",
    medicalHistory:   "",
    dentalHistory:    "",
    assignedDoctorId: "",
    intake: { ...defaultIntake },
  });

  /* ---------------------------------------------------------------- */
  /*  Init — fetch doctors + patient + intake                          */
  /* ---------------------------------------------------------------- */

  useEffect(() => {
    const init = async () => {
      try {
        const [docRes, svcRes] = await Promise.all([
          api.get(`/users/doctors`),
          api.get(`/services`),
        ]);
        setDoctors(docRes.data);
        setServices(svcRes.data);

        if (patientId) {
          setFetching(true);
          const [patRes, intakeRes, apptRes] = await Promise.allSettled([
            api.get(`/patients/${patientId}`),
            api.get(`/intake/patient/${patientId}`),
            api.get(`/appointments/patient/${patientId}`),
          ]);

          if (patRes.status === "fulfilled") {
            const p = patRes.value.data;
            setFormData(prev => ({
              ...prev,
              firstName:        p.firstName        ?? "",
              lastName:         p.lastName         ?? "",
              gender:           p.gender           ?? "Male",
              age:              p.age?.toString()  ?? "",
              phoneNumber:      p.phoneNumber      ?? "",
              email:            p.email            ?? "",
              cardNumber:       p.cardNumber       ?? "",
              city:             p.city             ?? "Addis Ababa",
              subcity:          p.subcity          ?? "",
              houseNumber:      p.houseNumber      ?? "",
              // allergies may come back as array from TypeORM simple-array
              allergies: Array.isArray(p.allergies)
                ? p.allergies.join(", ")
                : p.allergies ?? "",
              medicalHistory:   p.medicalHistory   ?? "",
              dentalHistory:    p.dentalHistory    ?? "",
              assignedDoctorId: p.assignedDoctor?.id ?? "",
            }));
          }

          if (intakeRes.status === "fulfilled") {
            setFormData(prev => ({
              ...prev,
              intake: { ...prev.intake, ...intakeRes.value.data },
            }));
          }

          if (apptRes.status === "fulfilled") {
            setPatientAppointments(apptRes.value.data || []);
          }
        }
      } catch {
        toast.error("Failed to sync with server");
      } finally {
        setFetching(false);
      }
    };
    init();
  }, [patientId]);

  /* ---------------------------------------------------------------- */
  /*  Handlers                                                          */
  /* ---------------------------------------------------------------- */

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData(prev => ({ ...prev, [name]: type === "checkbox" ? checked : value }));
    if (errors[name]) setErrors(prev => ({ ...prev, [name]: "" }));
  };

  const handleIntakeChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;
    setFormData(prev => ({
      ...prev,
      intake: { ...prev.intake, [name]: type === "checkbox" ? checked : value },
    }));
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    if (!formData.firstName.trim())   newErrors.firstName   = "First name is required";
    if (!formData.lastName.trim())    newErrors.lastName    = "Last name is required";
    if (!formData.phoneNumber.trim()) {
      newErrors.phoneNumber = "Phone number is required";
    } else if (!/^\d{10,15}$/.test(formData.phoneNumber.trim().replace(/\s/g, ""))) {
      newErrors.phoneNumber = "Invalid phone number format (10-15 digits)";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) {
      toast.error("Please fill in all required fields");
      return;
    }

    setLoading(true);

    /* Step 1 — Patient core data */
    const data = new FormData();
    const skip = new Set(["intake"]);
    Object.entries(formData).forEach(([key, val]) => {
      if (!skip.has(key)) data.append(key, val as string);
    });
    // Files use "files" to match multer .array("files") middleware
    attachments.forEach(file => data.append("files", file));

    try {
      let pid = patientId;
      const config = { headers: { "Content-Type": "multipart/form-data" } };

      if (patientId) {
        await api.put(`/patients/${patientId}`, data, config);
      } else {
        const res = await api.post(`/patients`, data, config);
        pid = res.data?.patient?.id;
      }

      /* Step 2 — Intake data (separate endpoint) */
      if (pid) {
        try {
          await api.post(`/intake`, {
            patientId: pid,
            ...formData.intake,
            // Normalize empty strings to null for date/year fields
            lastDentalVisit:      formData.intake.lastDentalVisit      || null,
            hospitalizationYear:  formData.intake.hospitalizationYear  || null,
          });
        } catch {
          // Intake save failure is non-blocking
          toast.error("Patient saved but intake data could not be saved");
        }
      }

      /* Step 3 — Schedule Appointment if date provided */
      if (pid && apptData.appointmentDate) {
        try {
          await api.post(`/appointments`, {
            patientId: pid,
            ...(apptData.serviceId && { serviceId: Number(apptData.serviceId) }),
            appointmentDate: apptData.appointmentDate,
            notes:           apptData.notes || undefined,
            status:          "Pending",
            checkInStatus:   "Scheduled",
          });
          toast.success("Appointment scheduled successfully");
        } catch {
          toast.error("Patient saved but appointment could not be scheduled");
        }
      }

      toast.success(patientId ? "Patient record updated" : "Patient registered successfully");
      router.push("/patients");
    } catch (err: any) {
      toast.error(err.response?.data?.message || "Submission failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  /* ---------------------------------------------------------------- */
  /*  Loading state                                                     */
  /* ---------------------------------------------------------------- */

  if (fetching) {
    return (
      <div className="h-screen flex items-center justify-center">
        <Loader2 className="animate-spin text-red-600" size={48} />
      </div>
    );
  }

  /* ---------------------------------------------------------------- */
  /*  Render                                                            */
  /* ---------------------------------------------------------------- */

  return (
    <div className="min-h-screen w-full bg-slate-50 pb-20 font-sans">
      <form onSubmit={handleSubmit} noValidate>

        {/* ── HEADER ──────────────────────────────────────────────── */}
        <header className="w-full bg-white border-b px-10 py-6 flex justify-between items-center sticky top-0 z-10 shadow-sm">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => router.back()}
              className="p-3 border rounded-2xl hover:bg-slate-50 transition-all cursor-pointer"
            >
              <ChevronLeft />
            </button>
            <div>
              <h1 className="text-xl font-black uppercase tracking-tighter">Seben Dental Management</h1>
              <p className="text-[10px] font-bold text-red-600 uppercase tracking-widest">Medical Record System</p>
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-3 bg-red-600 text-white px-10 py-4 rounded-2xl font-black uppercase text-xs hover:bg-red-700 transition-all shadow-lg cursor-pointer disabled:opacity-60"
          >
            {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
            {patientId ? "Update Patient" : "Register Patient"}
          </button>
        </header>

        {/* ── BODY ────────────────────────────────────────────────── */}
        <main className="max-w-[1600px] mx-auto px-10 py-10 grid grid-cols-12 gap-10">

          {/* ── LEFT COL ── */}
          <div className="col-span-12 lg:col-span-8 space-y-8">

            {/* Patient Profile */}
            <Card title="Patient Profile" icon={<User size={18} />}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <Input
                  label="First Name *"
                  name="firstName"
                  value={formData.firstName}
                  onChange={handleInputChange}
                  error={errors.firstName}
                />
                <Input
                  label="Last Name *"
                  name="lastName"
                  value={formData.lastName}
                  onChange={handleInputChange}
                  error={errors.lastName}
                />
                <Input
                  label="Card Number"
                  name="cardNumber"
                  value={formData.cardNumber}
                  onChange={handleInputChange}
                />
                <Input
                  label="Age"
                  name="age"
                  value={formData.age}
                  onChange={handleInputChange}
                  type="number"
                />
                <Input
                  label="Phone Number *"
                  name="phoneNumber"
                  value={formData.phoneNumber}
                  onChange={handleInputChange}
                  error={errors.phoneNumber}
                  type="tel"
                />
                <Input
                  label="Email Address"
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  type="email"
                />
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Gender</label>
                  <select
                    name="gender"
                    value={formData.gender}
                    onChange={handleInputChange}
                    className="border-2 border-slate-100 p-4 rounded-2xl bg-white text-sm font-bold outline-none focus:border-red-500 transition-all"
                  >
                    <option>Male</option>
                    <option>Female</option>
                  </select>
                </div>
              </div>
            </Card>

            {/* Clinical Summary */}
            <Card title="Clinical Summary" icon={<HeartPulse size={18} />}>
              <div className="space-y-6">
                <TextArea
                  label="Known Allergies (comma-separated)"
                  name="allergies"
                  value={formData.allergies}
                  onChange={handleInputChange}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <TextArea label="Medical History" name="medicalHistory" value={formData.medicalHistory} onChange={handleInputChange} />
                  <TextArea label="Dental History"  name="dentalHistory"  value={formData.dentalHistory}  onChange={handleInputChange} />
                </div>
              </div>
            </Card>

            {/* Intake trigger */}
            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => setShowIntake(true)}
                className="bg-black text-white px-16 py-6 rounded-[32px] font-black uppercase text-xs flex items-center gap-4 hover:scale-105 transition-all shadow-2xl cursor-pointer"
              >
                <ClipboardList size={24} className="text-red-500" />
                Start Comprehensive Intake
              </button>
            </div>
          </div>

          {/* ── RIGHT COL ── */}
          <div className="col-span-12 lg:col-span-4 space-y-8">

            {/* Assign Practitioner */}
            <Card title="Assign Practitioner" icon={<Stethoscope size={18} />}>
              <select
                name="assignedDoctorId"
                value={formData.assignedDoctorId}
                onChange={handleInputChange}
                className="border-2 border-slate-100 p-4 rounded-2xl w-full text-sm font-bold bg-white outline-none focus:border-red-500"
              >
                <option value="">Select Doctor</option>
                {doctors.map(d => (
                  <option key={d.id} value={d.id}>{d.username}</option>
                ))}
              </select>
            </Card>

            {/* Location — now includes houseNumber */}
            <Card title="Location" icon={<MapPin size={18} />}>
              <div className="space-y-4">
                <Input label="City"         name="city"        value={formData.city}        onChange={handleInputChange} />
                <Input label="Subcity"      name="subcity"     value={formData.subcity}     onChange={handleInputChange} />
                <Input label="House Number" name="houseNumber" value={formData.houseNumber} onChange={handleInputChange} />
              </div>
            </Card>

            {/* Patient Files */}
            <Card title="Patient Files" icon={<UploadCloud size={18} />}>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-red-200 rounded-2xl cursor-pointer hover:bg-red-50 group">
                <Plus className="text-red-300 group-hover:text-red-600 mb-1" size={24} />
                <p className="text-[10px] font-black uppercase text-slate-400">Add Clinical Scans / ID</p>
                <input
                  type="file"
                  className="hidden"
                  multiple
                  onChange={e => {
                    if (e.target.files) setAttachments(prev => [...prev, ...Array.from(e.target.files!)]);
                  }}
                />
              </label>
              {attachments.length > 0 && (
                <div className="mt-3 space-y-1">
                  {attachments.map((f, i) => (
                    <div key={i} className="flex items-center justify-between text-[11px] font-bold text-slate-500 bg-slate-50 rounded-xl px-3 py-2">
                      <span className="truncate">{f.name}</span>
                      <button
                        type="button"
                        onClick={() => setAttachments(prev => prev.filter((_, j) => j !== i))}
                        className="ml-2 text-red-400 hover:text-red-600 shrink-0"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </Card>

            {/* ── Appointment Scheduling ── */}
            <Card title="Schedule Appointment" icon={<Calendar size={18} />}>
              {/* Upcoming appointments list */}
              {patientAppointments.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase text-slate-400 ml-1">Upcoming / Recent</p>
                  {patientAppointments.slice(0, 4).map((a: any) => (
                    <div
                      key={a.id}
                      className="flex items-center justify-between bg-slate-50 rounded-2xl px-4 py-3 gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-700 truncate">
                          {a.service?.name || "General Visit"}
                        </p>
                        <p className="text-[10px] text-slate-400 font-medium">
                          {new Date(a.appointmentDate).toLocaleString("en-US", {
                            month: "short", day: "numeric",
                            hour: "2-digit", minute: "2-digit",
                          })}
                        </p>
                        {a.notes && (
                          <p className="text-[9px] text-slate-400 italic mt-0.5 truncate">{a.notes}</p>
                        )}
                      </div>
                      <span
                        className={`shrink-0 text-[9px] font-black px-3 py-1 rounded-full uppercase tracking-wider ${
                          a.status === "Completed"  ? "bg-green-50 text-green-600" :
                          a.status === "Cancelled"  ? "bg-red-50 text-red-500"    :
                          a.status === "InProgress" ? "bg-yellow-50 text-yellow-600" :
                          "bg-blue-50 text-blue-600"
                        }`}
                      >
                        {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {/* New appointment form */}
              <div className="space-y-4 pt-2">
                <p className="text-[10px] font-black uppercase text-slate-400 ml-1">
                  {apptData.appointmentDate ? "✓ Will be scheduled on save" : "New appointment (optional)"}
                </p>

                {/* Service */}
                <div className="flex flex-col gap-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Service</label>
                  <select
                    value={apptData.serviceId}
                    onChange={e => setApptData(prev => ({ ...prev, serviceId: e.target.value }))}
                    className="border-2 border-slate-100 p-4 rounded-2xl bg-white text-sm font-bold outline-none focus:border-red-500 transition-all"
                  >
                    <option value="">Select Service (optional)</option>
                    {services.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Date & Time */}
                <Input
                  label="Date & Time"
                  name="appt_date"
                  value={apptData.appointmentDate}
                  type="datetime-local"
                  onChange={e => setApptData(prev => ({ ...prev, appointmentDate: e.target.value }))}
                />

                {/* Notes */}
                <TextArea
                  label="Appointment Notes"
                  name="appt_notes"
                  value={apptData.notes}
                  onChange={e => setApptData(prev => ({ ...prev, notes: e.target.value }))}
                  rows={2}
                />

                {apptData.appointmentDate && (
                  <button
                    type="button"
                    onClick={() => setApptData({ serviceId: "", appointmentDate: "", notes: "" })}
                    className="flex items-center gap-2 text-[10px] font-black uppercase text-slate-400 hover:text-red-500 transition-colors"
                  >
                    <X size={12} /> Clear appointment
                  </button>
                )}
              </div>
            </Card>
          </div>
        </main>

        {/* ================================================================ */}
        {/* INTAKE MODAL                                                      */}
        {/* ================================================================ */}
        {showIntake && (
          <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xl flex items-center justify-center p-6">
            <div className="bg-white w-full max-w-6xl h-[92vh] rounded-[48px] shadow-2xl overflow-hidden flex flex-col">

              {/* Modal Header */}
              <div className="p-10 border-b flex justify-between items-center bg-white shrink-0">
                <h2 className="text-lg font-black uppercase tracking-tighter flex items-center gap-4 text-red-600">
                  <Info size={20} /> Detailed Patient Intake
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIntake(false)}
                  className="p-4 bg-slate-100 rounded-full hover:bg-red-50 cursor-pointer"
                >
                  <X />
                </button>
              </div>

              {/* Modal Body — scrollable */}
              <div className="flex-1 overflow-y-auto p-12 space-y-12 bg-slate-50/20">

                {/* ─────────────────────────────────────── */}
                {/* SECTION I — Personal Info               */}
                {/* ─────────────────────────────────────── */}
                <IntakeSection label="I. Personal Information">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <Input
                      label="Preferred Name"
                      name="preferredName"
                      value={formData.intake.preferredName}
                      onChange={handleIntakeChange}
                    />
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Marital Status</label>
                      <select
                        name="maritalStatus"
                        value={formData.intake.maritalStatus}
                        onChange={handleIntakeChange}
                        className="border-2 border-slate-100 p-4 rounded-2xl bg-white text-sm font-bold outline-none focus:border-red-500"
                      >
                        <option value="">Select</option>
                        {MARITAL_OPTIONS.map(o => <option key={o}>{o}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Reason for Visit</label>
                      <select
                        name="reasonForVisit"
                        value={formData.intake.reasonForVisit}
                        onChange={handleIntakeChange}
                        className="border-2 border-slate-100 p-4 rounded-2xl bg-white text-sm font-bold outline-none focus:border-red-500"
                      >
                        {REASON_OPTIONS.map(o => <option key={o}>{o}</option>)}
                      </select>
                    </div>
                    <Input label="Home Phone"  name="homePhone"  value={formData.intake.homePhone}  onChange={handleIntakeChange} type="tel" />
                    <Input label="Work Phone"  name="workPhone"  value={formData.intake.workPhone}  onChange={handleIntakeChange} type="tel" />
                    <Input label="Cell Phone"  name="cellPhone"  value={formData.intake.cellPhone}  onChange={handleIntakeChange} type="tel" />
                  </div>
                </IntakeSection>

                {/* ─────────────────────────────────────── */}
                {/* SECTION II — Marketing & Consent        */}
                {/* ─────────────────────────────────────── */}
                <IntakeSection label="II. Marketing &amp; Consent">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Referral Source</label>
                      <select
                        name="referredBy"
                        value={formData.intake.referredBy}
                        onChange={handleIntakeChange}
                        className="border-2 border-slate-100 p-4 rounded-2xl bg-white text-sm font-bold w-full outline-none focus:border-red-500"
                      >
                        <option value="">Select Option</option>
                        {REFERRAL_OPTIONS.map(o => <option key={o}>{o}</option>)}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">Preferred Contact</label>
                      <select
                        name="preferredContact"
                        value={formData.intake.preferredContact}
                        onChange={handleIntakeChange}
                        className="border-2 border-slate-100 p-4 rounded-2xl bg-white text-sm font-bold w-full outline-none focus:border-red-500"
                      >
                        {CONTACT_OPTIONS.map(o => <option key={o}>{o}</option>)}
                      </select>
                    </div>
                  </div>
                  <Checkbox
                    label="Consent to receive information & promotions"
                    name="consentPromotions"
                    checked={formData.intake.consentPromotions}
                    onChange={handleIntakeChange}
                  />
                </IntakeSection>

                {/* ─────────────────────────────────────── */}
                {/* SECTION III — Medical History Details   */}
                {/* ─────────────────────────────────────── */}
                <IntakeSection label="III. Medical History">
                  <div className="space-y-6">
                    {/* Hospitalization */}
                    <Checkbox
                      label="Have you ever been hospitalized?"
                      name="everBeenHospitalized"
                      checked={formData.intake.everBeenHospitalized}
                      onChange={handleIntakeChange}
                    />
                    {formData.intake.everBeenHospitalized && (
                      <div className="ml-9 grid grid-cols-1 md:grid-cols-2 gap-6 border-l-4 border-red-100 pl-6">
                        <TextArea
                          label="Hospitalization Reason"
                          name="hospitalizationReason"
                          value={formData.intake.hospitalizationReason}
                          onChange={handleIntakeChange}
                          rows={2}
                        />
                        <Input
                          label="Year of Hospitalization"
                          name="hospitalizationYear"
                          value={formData.intake.hospitalizationYear}
                          onChange={handleIntakeChange}
                          type="number"
                        />
                      </div>
                    )}

                    <TextArea
                      label="Current Medications"
                      name="currentMedications"
                      value={formData.intake.currentMedications}
                      onChange={handleIntakeChange}
                      rows={2}
                    />

                    {/* Quick toggles row */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-y-5 gap-x-8 pt-2">
                      <Checkbox label="Uses Tobacco"             name="useTobacco"             checked={formData.intake.useTobacco}             onChange={handleIntakeChange} />
                      <Checkbox label="Anemia / Bleeds Abnormally" name="anemiaOrBleedAbnormally" checked={formData.intake.anemiaOrBleedAbnormally} onChange={handleIntakeChange} />
                      <Checkbox label="Is Pregnant"              name="isPregnant"             checked={formData.intake.isPregnant}             onChange={handleIntakeChange} />
                      <Checkbox label="Has Allergies"            name="anyAllergies"           checked={formData.intake.anyAllergies}           onChange={handleIntakeChange} />
                    </div>

                    {formData.intake.anyAllergies && (
                      <div className="ml-9 border-l-4 border-red-100 pl-6">
                        <TextArea
                          label="Allergy Details"
                          name="allergyDetails"
                          value={formData.intake.allergyDetails}
                          onChange={handleIntakeChange}
                          rows={2}
                        />
                      </div>
                    )}

                    <Checkbox label="Other Medical Problems"     name="otherMedicalProblems"   checked={formData.intake.otherMedicalProblems}   onChange={handleIntakeChange} />
                    {formData.intake.otherMedicalProblems && (
                      <div className="ml-9 border-l-4 border-red-100 pl-6">
                        <TextArea
                          label="Please Describe"
                          name="otherMedicalProblemDetails"
                          value={formData.intake.otherMedicalProblemDetails}
                          onChange={handleIntakeChange}
                          rows={2}
                        />
                      </div>
                    )}
                  </div>
                </IntakeSection>

                {/* ─────────────────────────────────────── */}
                {/* SECTION IV — Disease Checklist          */}
                {/* ─────────────────────────────────────── */}
                <IntakeSection label="IV. Disease Checklist">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-8">
                    {DISEASE_FIELDS.map(d => (
                      <Checkbox
                        key={d.id}
                        label={d.label}
                        name={d.id}
                        checked={(formData.intake as any)[d.id]}
                        onChange={handleIntakeChange}
                      />
                    ))}
                  </div>
                  <TextArea
                    label="Medical Notes"
                    name="medicalNotes"
                    value={formData.intake.medicalNotes}
                    onChange={handleIntakeChange}
                  />
                </IntakeSection>

                {/* ─────────────────────────────────────── */}
                {/* SECTION V — Dental History              */}
                {/* ─────────────────────────────────────── */}
                <IntakeSection label="V. Dental History">
                  <div className="space-y-8">
                    {/* Last visit */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <Input
                        label="Last Dental Visit (Date)"
                        name="lastDentalVisit"
                        value={formData.intake.lastDentalVisit}
                        onChange={handleIntakeChange}
                        type="date"
                      />
                      <TextArea
                        label="Last Visit Treatment"
                        name="lastVisitTreatment"
                        value={formData.intake.lastVisitTreatment}
                        onChange={handleIntakeChange}
                        rows={2}
                      />
                    </div>

                    {/* Dental symptom checkboxes */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-8">
                      {DENTAL_SYMPTOMS.map(s => (
                        <Checkbox
                          key={s.id}
                          label={s.label}
                          name={s.id}
                          checked={(formData.intake as any)[s.id]}
                          onChange={handleIntakeChange}
                        />
                      ))}
                    </div>

                    {/* Anxiety Scale */}
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                        Dental Anxiety Level —&nbsp;
                        <span className="text-red-600">{formData.intake.anxietyScale} / 10</span>
                      </label>
                      <input
                        type="range"
                        name="anxietyScale"
                        min={1}
                        max={10}
                        step={1}
                        value={formData.intake.anxietyScale}
                        onChange={handleIntakeChange}
                        className="w-full h-2 rounded-full appearance-none bg-slate-100 accent-red-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] font-black text-slate-300 uppercase">
                        <span>1 — Very Calm</span>
                        <span>10 — Very Anxious</span>
                      </div>
                    </div>

                    {/* Smile Rating */}
                    <div className="space-y-3">
                      <label className="text-[10px] font-black uppercase text-slate-400 ml-1">
                        Smile Satisfaction —&nbsp;
                        <span className="text-red-600">{formData.intake.smileRating} / 10</span>
                      </label>
                      <input
                        type="range"
                        name="smileRating"
                        min={1}
                        max={10}
                        step={1}
                        value={formData.intake.smileRating}
                        onChange={handleIntakeChange}
                        className="w-full h-2 rounded-full appearance-none bg-slate-100 accent-red-600 cursor-pointer"
                      />
                      <div className="flex justify-between text-[9px] font-black text-slate-300 uppercase">
                        <span>1 — Very Unhappy</span>
                        <span>10 — Very Happy</span>
                      </div>
                    </div>
                  </div>
                </IntakeSection>

              </div>{/* end modal body */}

              {/* Modal Footer */}
              <div className="p-10 border-t bg-white flex justify-between items-center shrink-0">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                  All intake fields will be saved with the patient record
                </p>
                <button
                  type="button"
                  onClick={() => setShowIntake(false)}
                  className="bg-red-600 text-white px-16 py-5 rounded-3xl font-black uppercase text-xs shadow-xl cursor-pointer hover:bg-red-700 transition-all"
                >
                  Confirm &amp; Close
                </button>
              </div>
            </div>
          </div>
        )}

      </form>
    </div>
  );
}

/* ================================================================== */
/*  REUSABLE SUB-COMPONENTS                                             */
/* ================================================================== */

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-[40px] border border-slate-50 p-10 space-y-8 shadow-sm">
      <div className="flex items-center gap-3 font-black text-[12px] uppercase tracking-widest text-red-600">
        <span className="p-3 bg-red-50 rounded-2xl">{icon}</span>
        {title}
      </div>
      {children}
    </div>
  );
}

function IntakeSection({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <section className="bg-white p-10 rounded-[40px] border border-slate-50 shadow-sm space-y-8">
      <h3
        className="text-xs font-black text-red-600 uppercase tracking-widest border-l-8 border-red-600 pl-4"
        dangerouslySetInnerHTML={{ __html: label }}
      />
      {children}
    </section>
  );
}

interface InputProps {
  label: string;
  name: string;
  value: string | number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  error?: string;
}

function Input({ label, name, value, onChange, placeholder, type = "text", error }: InputProps) {
  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-[10px] font-black uppercase text-slate-400 ml-2">{label}</label>
      <input
        name={name}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        type={type}
        className={`border-2 p-4 rounded-[20px] bg-white text-sm font-bold outline-none transition-all
          ${error ? "border-red-400 focus:border-red-600" : "border-slate-100 focus:border-red-500"}`}
      />
      {error && (
        <span className="text-[10px] font-bold text-red-500 ml-2 flex items-center gap-1">
          <AlertCircle size={10} /> {error}
        </span>
      )}
    </div>
  );
}

interface TextAreaProps {
  label: string;
  name: string;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
  rows?: number;
}

function TextArea({ label, name, value, onChange, rows = 3 }: TextAreaProps) {
  return (
    <div className="flex flex-col gap-1 w-full">
      <label className="text-[10px] font-black uppercase text-slate-400 ml-2">{label}</label>
      <textarea
        name={name}
        value={value ?? ""}
        onChange={onChange}
        rows={rows}
        className="border-2 border-slate-100 p-5 rounded-[24px] bg-white text-sm font-bold outline-none focus:border-red-500 transition-all resize-none"
      />
    </div>
  );
}

interface CheckboxProps {
  label: string;
  name: string;
  checked: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

function Checkbox({ label, name, checked, onChange }: CheckboxProps) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group">
      <input type="checkbox" name={name} checked={checked} onChange={onChange} className="hidden" />
      <div className={`w-6 h-6 rounded-xl border-2 flex items-center justify-center transition-all shrink-0
        ${checked ? "bg-red-600 border-red-600 shadow-lg" : "border-slate-100 group-hover:border-red-300"}`}
      >
        {checked && <CheckCircle2 size={14} className="text-white" />}
      </div>
      <span className="text-[11px] font-bold text-slate-600 uppercase tracking-tight leading-tight">{label}</span>
    </label>
  );
}
