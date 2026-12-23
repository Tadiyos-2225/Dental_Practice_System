"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { BASE_API_URL, authFetch } from "@/lib/api";
import { toast } from "react-hot-toast";

import {
  Download, Printer, FileText, AlertCircle, Loader2, ChevronLeft,
  Activity, ClipboardList, History, CreditCard, User, Scale, ExternalLink,
  Edit, Calendar, ChevronDown, ChevronUp, ChevronRight, Phone, Mail, MapPin,
  Pill, CheckCircle2, XCircle,
  Banknote, BadgeCheck, Image as ImageIcon, Stethoscope,
  Clock, FlaskConical, UserCog,
} from "lucide-react";
import Odontogram from "@/components/DentalCharting/Odontogram";

/* ================================================================== */
/*  BRAND TOKENS                                                        */
/* ================================================================== */

const C = {
  primary: "#111827",
  accent: "#374151",
  emerald: "#4B5563",
  amber: "#6B7280",
  bg: "#FBFBFB",
  white: "#FFFFFF",
};

/* ================================================================== */
/*  TYPE INTERFACES                                                     */
/* ================================================================== */

interface VitalSigns {
  bp?: string; pulse?: string; temp?: string; rr?: string;
  spo2?: string; weight?: string; height?: string; bmi?: string;
}
interface Medication { drug: string; dosage: string; }
interface Procedure { name: string; cost?: number; notes?: string; }
interface TreatmentPlanItem { plannedProcedure: string; estimatedCost?: number; priority?: "Low" | "Medium" | "High"; }
interface Attachment { filename: string; url: string; }
interface RequestedService {
  id: number;
  payment_status: string;
  status: string;
  paid_balance: number;
  due_balance: number;
  discount: number;
  baseService?: { name?: string; price?: number };
  urgency?: string;
  testName?: string;
  labResults?: any;
  createdAt?: string;
}
interface MedicalRecord {
  id: string;
  chiefComplaint?: string; description?: string;
  historyOfPresentIllness?: string; pastMedicalHistory?: string;
  pastDentalHistory?: string; extraOralExamination?: string;
  intraOralExamination?: string; prescribedMedicine?: string; dosage?: string;
  medications?: Medication[]; vitalSigns?: VitalSigns;
  procedures?: Procedure[]; treatmentPlan?: TreatmentPlanItem[];
  services?: RequestedService[];
  documents?: Attachment[]; files?: Attachment[];
  fileUrl?: string;
  toothData?: Record<string, any>;
  createdAt: string;
  doctor?: { username?: string };
  mobilityGrading?: 'G1' | 'G2' | 'G3';
}

interface DentalGap {
  teeth: number[];
  type: 'Single' | 'Multiple';
  location: string;
}
interface LabResult {
  id: number;
  testName: string;
  result?: string;
  laboratoryName?: string;
  fileUrl?: string;
  documents?: { filename: string; url: string }[];
  isViewedByDoctor: boolean;
  createdAt: string;
  labUser?: { id?: string; username?: string };
  medicalRecord?: { id: string };
  request?: { id: number; status?: string; baseService?: { name?: string; serviceType?: string } };
}
interface Payment {
  id: string; amountPaid: number | string; serviceCost: number | string;
  remainingBalance: number | string; method: string; bankName?: string;
  createdAt: string;
  requestedService?: { baseService?: { name?: string } };
}
interface Appointment {
  id: number; appointmentDate: string; status: string;
  checkInStatus: string; createdAt: string;
  service?: { id: number; name: string; };
  duration?: number;
}
interface MedicalCertificate {
  id: string;
  type:  "Medical Fitness" | "Sick Leave" | "Referral" | "Prescription";
  medications?: { drug: string; dosage: string }[];
  startDate?: string;
  endDate?: string;
  diagnosis?: string;
  recommendations?: string;
  referralTo?: string;
  restDays?: number;
  patient?: any;
  doctor?: any;
  createdAt: string;
  updatedAt: string;
}
interface PatientIntake {
  preferredName?: string; maritalStatus?: string; reasonForVisit?: string;
  homePhone?: string; workPhone?: string; cellPhone?: string;
  referredBy?: string; preferredContact?: string; consentPromotions?: boolean;
  everBeenHospitalized?: boolean; hospitalizationReason?: string; hospitalizationYear?: string;
  currentMedications?: string; useTobacco?: boolean;
  anyAllergies?: boolean; allergyDetails?: string;
  anemiaOrBleedAbnormally?: boolean; isPregnant?: boolean;
  otherMedicalProblems?: boolean; otherMedicalProblemDetails?: string;
  // Diseases
  highBloodPressure?: boolean; asthma?: boolean; cancer?: boolean;
  diabetes?: boolean; epilepsy?: boolean; gastrointestinalDisease?: boolean;
  heartMurmur?: boolean; heartProblems?: boolean; hepatitisA_B_C?: boolean;
  aids_hiv?: boolean; jaundice?: boolean; kidneyDisease?: boolean;
  mentalIllness?: boolean; rheumaticFever?: boolean; stroke?: boolean;
  tuberculosis?: boolean; thyroidDisease?: boolean; ulcers?: boolean;
  medicalNotes?: string;
  // Dental
  difficultiesPastTreatment?: boolean; anxietyScale?: number;
  lastDentalVisit?: string; lastVisitTreatment?: string;
  painSensitivity?: boolean; jawJointProblems?: boolean;
  bleedingGums?: boolean; badBreath?: boolean; headaches?: boolean;
  grindTeeth?: boolean; happyWithSmile?: boolean; smileRating?: number;
}
interface Patient {
  id: string; firstName?: string; lastName?: string;
  gender?: string; age?: number; email?: string; phoneNumber?: string;
  cardNumber?: string; city?: string; subcity?: string; houseNumber?: string;
  status?: string; serviceEndDate?: string;
  medicalHistory?: string; dentalHistory?: string;
  allergies?: string[] | string;
  documents?: string[];
  assignedDoctor?: { id?: string; username?: string };
  payments?: Payment[];
  appointments?: Appointment[];
  services?: RequestedService[];
}

/* ================================================================== */
/*  HELPERS                                                             */
/* ================================================================== */

const fmt = (d?: string) =>
  d ? new Date(d).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "N/A";

const fmtDateTime = (d?: string) =>
  d ? new Date(d).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "N/A";

const num = (v: any) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };

const fullUrl = (url: string) => {
  if (url.startsWith("http")) return url;
  return `${BASE_API_URL?.replace("/api", "")}${url}`;
};

const isImage = (filename: string) =>
  /\.(jpg|jpeg|png|gif|webp|bmp|svg)$/i.test(filename);

const DISEASE_LABELS: Record<string, string> = {
  highBloodPressure: "High Blood Pressure", asthma: "Asthma", cancer: "Cancer",
  diabetes: "Diabetes", epilepsy: "Epilepsy", gastrointestinalDisease: "Gastrointestinal",
  heartMurmur: "Heart Murmur", heartProblems: "Heart Problems", hepatitisA_B_C: "Hepatitis A/B/C",
  aids_hiv: "HIV/AIDS", jaundice: "Jaundice", kidneyDisease: "Kidney Disease",
  mentalIllness: "Mental Illness", rheumaticFever: "Rheumatic Fever", stroke: "Stroke",
  tuberculosis: "Tuberculosis", thyroidDisease: "Thyroid Disease", ulcers: "Ulcers",
};

const DENTAL_LABELS: Record<string, string> = {
  painSensitivity: "Pain/Sensitivity", jawJointProblems: "Jaw Joint", bleedingGums: "Bleeding Gums",
  badBreath: "Bad Breath", headaches: "Headaches", grindTeeth: "Grinds Teeth",
  happyWithSmile: "Happy with Smile", difficultiesPastTreatment: "Difficult Past Treatment",
};

const STATUS_COLORS: Record<string, { bg: string; text: string }> = {
  Active: { bg: "#111827", text: "#FFFFFF" },
  Inactive: { bg: "#F3F4F6", text: "#6B7280" },
  Pending: { bg: "#F9FAFB", text: "#4B5563" },
  Completed: { bg: "#111827", text: "#FFFFFF" },
  Cancelled: { bg: "#F3F4F6", text: "#9CA3AF" },
  InProgress: { bg: "#000000", text: "#FFFFFF" },
  Paid: { bg: "#111827", text: "#FFFFFF" },
  Partial: { bg: "#F3F4F6", text: "#4B5563" },
};

/* ================================================================== */
/*  MAIN PAGE                                                           */
/* ================================================================== */

export default function PatientViewPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.id as string;
  const pageRef = useRef<HTMLDivElement>(null);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [intake, setIntake] = useState<PatientIntake | null>(null);
  const [labResults, setLabResults] = useState<LabResult[]>([]);
  const [certificates, setCertificates] = useState<MedicalCertificate[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");
  
  // Certificate modal state
  const [showCertModal, setShowCertModal] = useState(false);
  const [editingCert, setEditingCert] = useState<MedicalCertificate | null>(null);
  const [certForm, setCertForm] = useState({
    type: "Medical Fitness" as MedicalCertificate["type"],
    startDate: "",
    endDate: "",
    diagnosis: "",
    recommendations: "",
    referralTo: "",
    restDays: 0,
    medications: [] as { drug: string; dosage: string }[]
  });

  // Reassign & Waiting Room state
  const [doctors, setDoctors] = useState<any[]>([]);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [isReassigning, setIsReassigning] = useState(false);
  const [isSendingToWaiting, setIsSendingToWaiting] = useState(false);

  const fetchCertificates = useCallback(async () => {
    try {
      const res = await authFetch(`${BASE_API_URL}/certificates/patient/${patientId}`);
      if (res.ok) {
        const data = await res.json();
        setCertificates(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.error("Failed to fetch certificates", e);
    }
  }, [patientId]);

  /* ── Data Fetch ── */
  useEffect(() => {
    if (!patientId) return;
    const go = async () => {
      try {
        const [pRes, rRes, iRes, lRes] = await Promise.all([
          authFetch(`${BASE_API_URL}/patients/${patientId}`),
          authFetch(`${BASE_API_URL}/record/patient/${patientId}`),
          authFetch(`${BASE_API_URL}/intake/patient/${patientId}`),
          authFetch(`${BASE_API_URL}/lab/patient/${patientId}`),
        ]);

        if (!pRes.ok) throw new Error("Patient not found");
        setPatient(await pRes.json());

        if (rRes.ok) {
          const rd = await rRes.json();
          setRecords(Array.isArray(rd) ? rd : rd.records || []);
        }

        if (iRes.ok) setIntake(await iRes.json());

        if (lRes.ok) {
          const ld = await lRes.json();
          setLabResults(Array.isArray(ld) ? ld : []);
        }

        await fetchCertificates();

      } catch (e: any) {
        toast.error(e.message || "Failed to load patient");
      } finally {
        setLoading(false);
      }
    };
    go();
  }, [patientId]);

  const handlePrint = useCallback(() => window.print(), []);

  /* ── Reassign Doctor ── */
  const fetchDoctors = useCallback(async () => {
    try {
      const res = await authFetch(`${BASE_API_URL}/users/doctors`);
      if (res.ok) setDoctors(await res.json());
    } catch (e) {
      toast.error("Failed to load doctors");
    }
  }, []);

  const handleReassign = async () => {
    if (!selectedDoctorId) return toast.error("Please select a doctor");
    setIsReassigning(true);
    try {
      const res = await authFetch(`${BASE_API_URL}/patients/transfer/${patientId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignedDoctorId: selectedDoctorId }),
      });
      if (!res.ok) throw new Error("Reassignment failed");
      const data = await res.json();
      setPatient(prev => prev ? { ...prev, assignedDoctor: data.doctor } : prev);
      toast.success("Doctor reassigned successfully");
      setShowReassignModal(false);
    } catch {
      toast.error("Failed to reassign doctor");
    } finally {
      setIsReassigning(false);
    }
  };

  /* ── Send to Waiting Room ── */
  const handleSendToWaiting = async () => {
    setIsSendingToWaiting(true);
    try {
      const today = new Date().toISOString().split('T')[0];
      const resAppt = await authFetch(`${BASE_API_URL}/appointments/patient/${patientId}`);
      const appointments: Appointment[] = resAppt.ok ? await resAppt.json() : [];

      const todayAppt = appointments.find(a =>
        a.appointmentDate.startsWith(today) &&
        ["Pending", "Scheduled"].includes(a.status)
      );

      if (todayAppt) {
        const res = await authFetch(`${BASE_API_URL}/appointments/${todayAppt.id}/check-in`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "Waiting" }),
        });
        if (!res.ok) throw new Error("Check-in failed");
        toast.success("Patient sent to waiting room");
      } else {
        const res = await authFetch(`${BASE_API_URL}/appointments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            patientId,
            appointmentDate: new Date().toISOString(),
            status: "Pending",
            checkInStatus: "Waiting",
            notes: "Walk-in from profile page",
          }),
        });
        if (!res.ok) throw new Error("Creation failed");
        toast.success("Patient sent to waiting room (created walk-in)");
      }

      const updatedRes = await authFetch(`${BASE_API_URL}/patients/${patientId}`);
      if (updatedRes.ok) setPatient(await updatedRes.json());
    } catch (e: any) {
      toast.error(e.message || "Failed to send to waiting room");
    } finally {
      setIsSendingToWaiting(false);
    }
  };
  
  /* ── Certificate Helpers ── */
  const openNewCert = () => {
    const today = new Date().toISOString().split('T')[0];
    setCertForm({
      type: "Sick Leave",
      startDate: today,
      endDate: today,
      diagnosis: "",
      recommendations: "",
      referralTo: "",
      restDays: 0,
      medications: []
    });
    setEditingCert(null);
    setShowCertModal(true);
  };
  
  const openEditCert = (cert: MedicalCertificate) => {
    setCertForm({
      type: cert.type,
      startDate: cert.startDate || "",
      endDate: cert.endDate || "",
      diagnosis: cert.diagnosis || "",
      recommendations: cert.recommendations || "",
      referralTo: cert.referralTo || "",
      restDays: cert.restDays || 0,
      medications: cert.medications || []
    });
    setEditingCert(cert);
    setShowCertModal(true);
  };
  
  const handleSaveCert = async () => {
    try {
      // Get current user ID from localStorage
      const storedUser = localStorage.getItem("user");
      const userId = storedUser ? JSON.parse(storedUser)?.id : null;
      
      if (!userId) {
        toast.error("No user found");
        return;
      }
      
      const data = {
        ...certForm,
        patientId,
        doctorId: userId,
      };
      
      if (editingCert) {
        const res = await authFetch(`${BASE_API_URL}/certificates/${editingCert.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error("Failed to update certificate");
        toast.success("Certificate updated!");
      } else {
        const res = await authFetch(`${BASE_API_URL}/certificates`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });
        if (!res.ok) throw new Error("Failed to create certificate");
        toast.success("Certificate created!");
      }
      
      setShowCertModal(false);
      await fetchCertificates();
    } catch (e: any) {
      toast.error(e.message || "Failed to save certificate");
    }
  };
  
  const handleDeleteCert = async (certId: string) => {
    if (!confirm("Delete this certificate? This cannot be undone.")) return;
    
    try {
      const res = await authFetch(`${BASE_API_URL}/certificates/${certId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to delete certificate");
      toast.success("Certificate deleted");
      await fetchCertificates();
    } catch (e: any) {
      toast.error(e.message || "Failed to delete certificate");
    }
  };
  
  const handlePrintCert = (cert: MedicalCertificate) => {
    const printWindow = window.open("", "_blank", "width=800,height=1100");
    if (!printWindow) return;
    
    const content = `
      <html>
        <head>
          <title>${cert.type} - ${patient?.firstName} ${patient?.lastName}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
            body { font-family: 'Inter', sans-serif; padding: 40px; max-width: 800px; margin: auto; }
            .header { text-align: center; border-bottom: 3px solid #A6192E; padding-bottom: 25px; margin-bottom: 40px; }
            .cert-title { font-size: 32px; font-weight: 900; margin: 30px 0; text-transform: uppercase; letter-spacing: 3px; color: #A6192E; text-align: center; }
            .meta-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 25px; margin-bottom: 40px; padding: 20px; background: #f7fafc; border-radius: 15px; border: 1px solid #e2e8f0; }
            .field-row { display: flex; gap: 10px; font-size: 14px; }
            .label { font-weight: 800; color: #718096; text-transform: uppercase; font-size: 11px; width: 120px; flex-shrink: 0; }
            .value { font-weight: 700; color: #2d3748; }
            .section-block { margin-bottom: 35px; }
            .block-label { font-weight: 900; text-transform: uppercase; font-size: 11px; color: #718096; margin-bottom: 12px; letter-spacing: 1px; }
            .block-content { padding: 18px; border-left: 5px solid #A6192E; background: #fff; font-weight: 600; font-size: 15px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border-radius: 0 8px 8px 0; min-height: 80px; border: 1px solid #e2e8f0; }
            .med-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            .med-table th, .med-table td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
            .med-table th { color: #718096; text-transform: uppercase; font-size: 10px; font-weight: 900; }
            .footer { margin-top: 80px; display: flex; justify-content: space-between; align-items: flex-end; }
            .sig-block { text-align: center; }
            .signature-line { border-top: 2px solid #2d3748; width: 220px; margin-bottom: 8px; }
            .sig-label { font-size: 11px; font-weight: 900; text-transform: uppercase; color: #718096; }
            @media print { body { padding: 0; } }
          </style>
        </head>
        <body>
          <div class="header">
            <h2 class="clinic-name-am">ሰበን ልዩ የጥርስ ሕክምና</h2>
            <h3 class="clinic-name-en">Seben Speciality Dental Clinic</h3>
          </div>
          <div class="cert-title">${cert.type}</div>
          <div class="meta-grid">
            <div class="field-row"><span class="label">Patient:</span> <span class="value">${patient?.firstName} ${patient?.lastName}</span></div>
            <div class="field-row"><span class="label">Date:</span> <span class="value">${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}</span></div>
            <div class="field-row"><span class="label">Card No:</span> <span class="value">${patient?.cardNumber || 'N/A'}</span></div>
            <div class="field-row"><span class="label">Age/Sex:</span> <span class="value">${[patient?.age ? patient.age + " Yrs" : null, patient?.gender].filter(Boolean).join(" / ") || 'N/A'}</span></div>
          </div>
          
          ${cert.diagnosis ? `
            <div class="section-block">
              <div class="block-label">Clinical Diagnosis / Findings</div>
              <div class="block-content">${cert.diagnosis}</div>
            </div>
          ` : ''}
          
          ${cert.recommendations ? `
            <div class="section-block">
              <div class="block-label">Doctor's Recommendations / Summary</div>
              <div class="block-content">${cert.recommendations}</div>
            </div>
          ` : ''}
          
          ${cert.type === 'Referral' && cert.referralTo ? `
            <div class="section-block">
              <div class="block-label">Referred To</div>
              <div class="block-content">Facility/Specialist: <strong>${cert.referralTo}</strong></div>
            </div>
          ` : ''}
          
          ${cert.type === 'Sick Leave' && cert.restDays ? `
            <div class="section-block">
              <div class="block-label">Rest Days</div>
              <div class="block-content">${cert.restDays} day(s)${cert.startDate ? ` from ${new Date(cert.startDate).toLocaleDateString()}` : ''}${cert.endDate ? ` to ${new Date(cert.endDate).toLocaleDateString()}` : ''}</div>
            </div>
          ` : ''}
          
          ${cert.type === 'Prescription' && cert.medications && cert.medications.length > 0 ? `
            <div class="section-block">
              <div class="block-label">Prescribed Medications</div>
              <table class="med-table">
                <thead>
                  <tr>
                    <th style="text-align: left;">S.No</th>
                    <th style="text-align: left;">Medicine / Drug</th>
                    <th style="text-align: left;">Dosage Instructions</th>
                  </tr>
                </thead>
                <tbody>
                  ${cert.medications.map((m, i) => `
                    <tr>
                      <td>${i + 1}</td>
                      <td style="font-weight: 700;">${m.drug}</td>
                      <td>${m.dosage}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          ` : ''}
          
          <div class="footer">
            <div class="sig-block">
              <div class="signature-line"></div>
              <div class="sig-label">Clinic Stamp</div>
            </div>
            <div class="sig-block">
              <p style="margin-bottom: 20px; font-weight: 700; font-size: 14px;">${cert.doctor?.username || 'Attending Physician'}</p>
              <div class="signature-line"></div>
              <div class="sig-label">Medical Officer Signature</div>
            </div>
          </div>
          <button onclick="window.print()" style="margin-top: 30px; padding: 12px 30px; background: #A6192E; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 800; text-transform: uppercase; font-size: 13px; box-shadow: 0 4px 12px rgba(237,33,39,0.3);">PRINT DOCUMENT</button>
        </body>
      </html>
    `;
    printWindow.document.write(content);
    printWindow.document.close();
  };

  /* ── Loading / Error ── */
  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="w-10 h-10 animate-spin" style={{ color: C.accent }} />
    </div>
  );
  if (!patient) return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-slate-500 font-bold">Patient not found.</p>
    </div>
  );

  const activeDiseases = Object.keys(DISEASE_LABELS).filter(k => (intake as any)?.[k]);
  const activeDental = Object.keys(DENTAL_LABELS).filter(k => (intake as any)?.[k]);
  const totalPaid = patient.payments?.reduce((s, p) => s + num(p.amountPaid), 0) || 0;
  const totalCost = patient.payments?.reduce((s, p) => s + num(p.serviceCost), 0) || 0;
  const balance = patient.payments?.reduce((s, p) => s + num(p.remainingBalance), 0) || 0;
  const totalUnpaidBalance = balance;

  return (
    <div className="min-h-screen pb-16" style={{ backgroundColor: C.bg }}>

      {/* Fix styled-jsx: use standard style tag for print */}
      <style>{`
        @media print {
          @page { size: A4; margin: 10mm; }
          body { background: white !important; -webkit-print-color-adjust: exact; }
          .no-print { display: none !important; }
          .record-card { page-break-inside: avoid; }
        }
      `}</style>

      {/* ── STICKY HEADER ──────────────────────────────────────── */}
      <div className="no-print sticky top-0 z-20 bg-white/95 backdrop-blur border-b border-slate-100 px-6 py-4 flex justify-between items-center shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="p-2.5 bg-white border border-slate-200 rounded-xl shadow-sm hover:bg-slate-50 transition-colors"
          >
            <ChevronLeft size={20} style={{ color: C.primary }} />
          </button>
          <div>
            <h1 className="text-xl font-black uppercase tracking-tight" style={{ color: C.primary }}>
              {patient.firstName} {patient.lastName}
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
              <Scale size={10} /> Medical Record — Card #{patient.cardNumber || "N/A"}
            </p>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap gap-2">
          <ActionBtn
            label="Edit"
            icon={<Edit size={14} />}
            onClick={() => router.push(`/patients/edit/${patientId}`)}
            bg={C.primary}
          />


          <ActionBtn label="Print" icon={<Printer size={14} />} onClick={handlePrint} bg="#374151" />

          <ActionBtn
            label="Reassign"
            icon={<UserCog size={14} />}
            onClick={() => {
              fetchDoctors();
              setSelectedDoctorId(patient.assignedDoctor?.id || "");
              setShowReassignModal(true);
            }}
            bg="#4B5563"
          />

          <ActionBtn
            label={isSendingToWaiting ? "..." : "Wait Room"}
            icon={isSendingToWaiting ? <Loader2 size={14} className="animate-spin" /> : <Clock size={14} />}
            onClick={handleSendToWaiting}
            bg="#111827"
            disabled={isSendingToWaiting}
          />
        </div>
      </div>

      {/* ── MAIN CONTENT ───────────────────────────────────────── */}
      <div ref={pageRef} className="w-full px-6 py-8 space-y-6">

        {/* ── PROFILE SUMMARY (always visible) ── */}
        <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
          <SectionHeader icon={<User size={16} />} title="Patient Profile" color={C.primary} />
          <div className="p-8 space-y-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-6">
              <InfoItem label="Card ID" value={patient.cardNumber} />
              <InfoItem label="Age" value={patient.age ? `${patient.age} yrs` : undefined} />
              <InfoItem label="Gender" value={patient.gender} />
              <InfoItem label="Status" value={<StatusPill status={patient.status || "Inactive"} />} />
              <InfoItem label="Phone" value={patient.phoneNumber} icon={<Phone size={11} />} />
              <InfoItem label="Doctor" value={patient.assignedDoctor?.username ? `Dr. ${patient.assignedDoctor.username}` : undefined} />
            </div>

            {/* Clinical summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-50">
              <ClinicalBox label="Allergies & Warnings" value={Array.isArray(patient.allergies) ? patient.allergies.join(", ") : patient.allergies} color={C.accent} icon={<AlertCircle size={13} />} />
              <ClinicalBox label="Medical History" value={patient.medicalHistory} color={C.primary} icon={<Activity size={13} />} />
              <ClinicalBox label="Dental History" value={patient.dentalHistory} color={C.primary} icon={<Stethoscope size={13} />} />
            </div>
          </div>
        </div>

        {/* ── TAB NAVIGATION ── */}
        <div className="flex items-center gap-1 bg-white rounded-2xl border border-slate-100 shadow-sm p-1.5 overflow-x-auto no-print">
          {[
            { id: "overview", label: "Overview", icon: <User size={14} /> },
            { id: "clinical", label: "Clinical Records", icon: <ClipboardList size={14} /> },
            { id: "billing", label: "Billing", icon: <CreditCard size={14} /> },
            { id: "lab", label: "Lab & Files", icon: <FlaskConical size={14} /> },
            { id: "intake", label: "Intake Form", icon: <ClipboardList size={14} /> },
            { id: "certificates", label: "Certificates", icon: <FileText size={14} /> },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all whitespace-nowrap ${activeTab === tab.id
                ? "bg-gray-900 text-white shadow-lg"
                : "text-slate-400 hover:text-slate-600 hover:bg-slate-50"
                }`}
            >
              {tab.icon} {tab.label}
            </button>
          ))}
        </div>

        {/* ═══════════════════════════════════════════════════════════ */}
        {/*  TAB: OVERVIEW                                             */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* Extended Profile */}
            <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm p-8">
              <p className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest">Contact & Address</p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                <InfoItem label="Email" value={patient.email} icon={<Mail size={11} />} />
                <InfoItem label="City" value={patient.city} icon={<MapPin size={11} />} />
                <InfoItem label="Subcity" value={patient.subcity} />
                <InfoItem label="House No." value={patient.houseNumber} />
                <InfoItem label="Active Till" value={patient.serviceEndDate ? fmt(patient.serviceEndDate) : undefined} />
              </div>

              {/* Registration documents */}
              {patient.documents && patient.documents.length > 0 && (
                <div className="pt-4 mt-4 border-t border-slate-50">
                  <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">
                    Registration Files ({patient.documents.length})
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {patient.documents.map((doc, i) => (
                      <a key={i} href={fullUrl(doc)} target="_blank" rel="noopener noreferrer"
                        className="flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold text-slate-600 hover:bg-red-50 hover:border-red-200 transition-all">
                        <FileText size={12} style={{ color: C.accent }} />
                        {doc.split("/").pop() || `File ${i + 1}`}
                        <ExternalLink size={10} />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Appointments */}
            <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
              <SectionHeader icon={<Calendar size={16} />} title={`Appointments (${patient.appointments?.length || 0})`} color={C.amber} />
              <div className="p-8">
                {(patient.appointments?.length ?? 0) > 0 ? (
                  <div className="relative">
                    <div className="absolute left-4 top-0 bottom-0 w-0.5 bg-slate-100" />
                    <div className="space-y-4 pl-12">
                      {patient.appointments!
                        .slice()
                        .sort((a, b) => new Date(b.appointmentDate).getTime() - new Date(a.appointmentDate).getTime())
                        .map((appt) => {
                          const sc = STATUS_COLORS[appt.status] || STATUS_COLORS.Pending;
                          return (
                            <div key={appt.id} className="relative">
                              <div className="absolute -left-[2.55rem] w-4 h-4 rounded-full border-2 border-white shadow" style={{ backgroundColor: sc.text, top: "0.35rem" }} />
                              <div className="bg-slate-50/80 rounded-2xl px-5 py-4 flex items-center justify-between gap-4">
                                <div>
                                  <p className="text-sm font-black" style={{ color: C.primary }}>{fmtDateTime(appt.appointmentDate)}</p>
                                  {appt.service && (
                                    <p className="text-[10px] font-bold text-slate-500 mt-0.5">{appt.service.name}</p>
                                  )}
                                  <p className="text-[10px] font-bold text-slate-400 uppercase mt-0.5 flex items-center gap-2">
                                    <Clock size={10} /> Check-in: {appt.checkInStatus}
                                  </p>
                                </div>
                                <span className="text-[10px] font-black uppercase px-3 py-1 rounded-lg" style={{ backgroundColor: sc.bg, color: sc.text }}>{appt.status}</span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ) : (
                  <EmptyState icon={<Calendar size={28} />} message="No appointments on record" />
                )}
              </div>
            </div>

            {/* Recent Clinical Records Summary */}
            {records.length > 0 && (
              <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                <SectionHeader 
                  icon={<ClipboardList size={16} />} 
                  title={`Recent Visits (${records.length})`} 
                  color={C.primary} 
                />
                <div className="p-4 sm:p-6">
                  <div className="space-y-2">
                    {records
                      .slice()
                      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                      .slice(0, 5)
                      .map((record) => {
                        const mgColor = record.mobilityGrading === 'G1' ? '#22c55e' 
                            : record.mobilityGrading === 'G2' ? '#f97316' 
                            : record.mobilityGrading === 'G3' ? '#ef4444' 
                            : null;
                        const mgBg = record.mobilityGrading === 'G1' ? '#f0fdf4' 
                            : record.mobilityGrading === 'G2' ? '#fff7ed' 
                            : record.mobilityGrading === 'G3' ? '#fef2f2' 
                            : null;
                        return (
                          <div 
                            key={record.id}
                            className="flex items-center justify-between gap-4 p-4 rounded-2xl border border-slate-100 hover:border-slate-300 transition-all hover:bg-slate-50 cursor-pointer"
                            onClick={() => setActiveTab("clinical")}
                          >
                            <div className="flex items-center gap-3 flex-1 min-w-0">
                              <div 
                                className="h-10 w-10 rounded-xl flex items-center justify-center shrink-0"
                                style={{ 
                                  backgroundColor: mgColor ? `${mgColor}15` : '#f1f5f9',
                                  border: mgColor ? `1px solid ${mgColor}33` : '1px solid #f1f5f9'
                                }}
                              >
                                <Stethoscope size={16} style={{ color: mgColor || C.primary }} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <p className="text-xs font-black text-slate-800 truncate">
                                    {record.chiefComplaint || record.description || 'Clinical Visit'}
                                  </p>
                                  {record.mobilityGrading && (
                                    <span 
                                      className="shrink-0 px-2 py-0.5 text-[9px] font-black uppercase tracking-wider rounded-md"
                                      style={{
                                        backgroundColor: mgBg!,
                                        color: mgColor!,
                                        border: `1px solid ${mgColor}33`,
                                      }}
                                    >
                                      M-{record.mobilityGrading}
                                    </span>
                                  )}
                                </div>
                                <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                                  {new Date(record.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                                  {record.doctor?.username && ` · Dr. ${record.doctor.username}`}
                                </p>
                              </div>
                            </div>
                            <ChevronRight size={18} className="text-slate-300 shrink-0" />
                          </div>
                        );
                      })}
                  </div>
                  {records.length > 5 && (
                    <button
                      type="button"
                      onClick={() => setActiveTab("clinical")}
                      className="w-full mt-4 px-4 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-slate-500 hover:text-slate-700 hover:bg-slate-50 border border-slate-100 transition-all"
                    >
                      View all {records.length} visits →
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/*  TAB: CLINICAL RECORDS                                     */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === "clinical" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-black uppercase tracking-[0.3em] flex items-center gap-3" style={{ color: C.primary }}>
                <ClipboardList size={18} style={{ color: C.accent }} />
                Visit History ({records.length})
              </h2>
            </div>

            {records.length === 0 ? (
              <div className="bg-white rounded-[32px] border border-slate-100 p-16">
                <EmptyState icon={<ClipboardList size={36} />} message="No medical records found for this patient" />
              </div>
            ) : (
              records.map(record => (
                <RecordCard key={record.id} record={record} />
              ))
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/*  TAB: BILLING                                              */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === "billing" && (
          <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
            <SectionHeader icon={<CreditCard size={16} />} title="Financials" color={C.primary} dark />
            <div className="p-8 space-y-6">
              {/* Totals */}
              <div className="grid grid-cols-3 gap-4">
                <FinancialStat label="Total Cost" value={totalCost} color="#64748B" />
                <FinancialStat label="Paid" value={totalPaid} color={C.emerald} />
                <FinancialStat label="Outstanding" value={balance} color={balance > 0 ? C.accent : C.emerald} />
              </div>

              {/* Unpaid Balances */}
              {(() => {
                const unpaidPayments = patient.payments?.filter(p => num(p.remainingBalance) > 0) || [];
                const unpaidServices = patient.services?.filter(s => num(s.due_balance) > 0) || [];
                
                if (unpaidPayments.length === 0 && unpaidServices.length === 0) return null;
                
                return (
                  <div className="space-y-2 pt-4 border-t border-slate-50">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <AlertCircle size={11} /> Unpaid Balances
                    </p>
                    
                    {/* Unpaid Services */}
                    {unpaidServices.length > 0 && (
                      <div className="space-y-2">
                        {unpaidServices.map((svc) => (
                          <div key={svc.id} className="flex items-center justify-between bg-red-50 rounded-2xl px-4 py-3 border border-red-100">
                            <div>
                              <p className="text-[11px] font-black" style={{ color: C.primary }}>
                                {svc.baseService?.name || "Service"}
                              </p>
                              <p className="text-[10px] font-bold text-red-600">
                                Due: ETB {num(svc.due_balance).toLocaleString()} · Paid: ETB {num(svc.paid_balance).toLocaleString()}
                                {num(svc.discount) > 0 ? ` · Discount: ETB ${num(svc.discount).toLocaleString()}` : ""}
                              </p>
                            </div>
                            <span className="text-[10px] font-black text-red-600">
                              Unpaid: ETB {num(svc.due_balance).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                    
                    {/* Unpaid Payments */}
                    {unpaidPayments.length > 0 && (
                      <div className="space-y-2">
                        {unpaidPayments.map((p, i) => (
                          <div key={i} className="flex items-center justify-between bg-red-50 rounded-2xl px-4 py-3 border border-red-100">
                            <div>
                              <p className="text-[11px] font-black" style={{ color: C.primary }}>
                                {p.requestedService?.baseService?.name || "Payment"}
                              </p>
                              <p className="text-[10px] font-bold text-red-600">
                                Paid: ETB {num(p.amountPaid).toLocaleString()}
                              </p>
                            </div>
                            <span className="text-[10px] font-black text-red-600">
                              Remaining: ETB {num(p.remainingBalance).toLocaleString()}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Requested Services */}
              {(patient.services?.length ?? 0) > 0 && (
                <div className="space-y-2 pt-4 border-t border-slate-50">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <ClipboardList size={11} /> Requested Services & Payment Status
                  </p>
                  <div className="space-y-2">
                    {patient.services!.map((svc) => {
                      const sc = STATUS_COLORS[svc.payment_status] || STATUS_COLORS.Pending;
                      return (
                        <div key={svc.id} className="flex items-center justify-between bg-slate-50 rounded-2xl px-4 py-3">
                          <div>
                            <p className="text-[11px] font-black" style={{ color: C.primary }}>
                              {svc.baseService?.name || "Service"}
                            </p>
                            <p className="text-[10px] font-bold text-slate-400">
                              Due: ETB {num(svc.due_balance).toLocaleString()} · Paid: ETB {num(svc.paid_balance).toLocaleString()}
                              {num(svc.discount) > 0 ? ` · Discount: ETB ${num(svc.discount).toLocaleString()}` : ""}
                            </p>
                          </div>
                          <span
                            className="text-[9px] font-black px-2 py-1 rounded-lg shrink-0"
                            style={{ backgroundColor: sc.bg, color: sc.text }}
                          >
                            {svc.payment_status}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Payment ledger */}
              {(patient.payments?.length ?? 0) > 0 ? (
                <div className="space-y-2 pt-4 border-t border-slate-50">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                    <History size={11} /> Payment Ledger
                  </p>
                  <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                    {patient.payments!.slice().reverse().map((p, i) => (
                      <div key={i} className="bg-slate-50 rounded-2xl px-4 py-3 space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="text-[11px] font-black text-slate-700 truncate max-w-[60%]">
                            {p.requestedService?.baseService?.name || "Service"}
                          </span>
                          <span className="text-[11px] font-black text-gray-900">
                            +ETB {num(p.amountPaid).toLocaleString()}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                            <Banknote size={10} /> {p.method}{p.bankName ? ` · ${p.bankName}` : ""}
                          </span>
                          <span className="text-[10px] font-bold text-slate-400">{fmt(p.createdAt)}</span>
                        </div>
                        {num(p.remainingBalance) > 0 && (
                          <p className="text-[10px] font-bold text-amber-500">
                            Balance: ETB {num(p.remainingBalance).toLocaleString()}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <EmptyState icon={<CreditCard size={28} />} message="No payment records" />
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/*  TAB: LAB & FILES                                          */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === "lab" && (
          <div className="space-y-6">
            {labResults.length > 0 ? (
              <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                <SectionHeader icon={<FlaskConical size={16} />} title={`Lab Results (${labResults.length})`} color="#7C3AED" />
                <div className="p-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {labResults.map(lr => {
                      const isDone = lr.request?.status === "Completed" || !!lr.result;
                      const SERVER = BASE_API_URL?.replace("/api", "");
                      return (
                        <div key={lr.id} className={`rounded-2xl border p-4 space-y-3 ${isDone ? "border-gray-200 bg-gray-50/50" : "border-gray-100 bg-white"}`}>
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-black" style={{ color: C.primary }}>{lr.testName}</p>
                              {lr.request?.baseService?.name && lr.request.baseService.name !== lr.testName && (
                                <p className="text-[10px] text-slate-400 font-bold">{lr.request.baseService.name}</p>
                              )}
                            </div>
                            <span className={`text-[9px] font-black px-2 py-1 rounded-lg shrink-0 ${isDone ? "bg-gray-900 text-white" : "bg-gray-100 text-gray-500"}`}>
                              {isDone ? "Completed" : "Pending"}
                            </span>
                          </div>
                          {lr.result && lr.result !== "Pending" && (
                            <div className="bg-white rounded-xl px-3 py-2 border border-gray-100">
                              <p className="text-[9px] font-black uppercase text-slate-400 tracking-widest mb-1">Findings</p>
                              <p className="text-xs font-bold text-slate-600 leading-relaxed line-clamp-3">{lr.result}</p>
                            </div>
                          )}
                          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                            <div className="space-y-0.5">
                              {lr.laboratoryName && lr.laboratoryName !== "Pending" && (
                                <p className="text-[10px] font-bold text-slate-400">{lr.laboratoryName}</p>
                              )}
                              <p className="text-[9px] text-slate-300">{fmt(lr.createdAt)}</p>
                              {lr.labUser?.username && (
                                <p className="text-[9px] text-slate-400 font-bold">By: {lr.labUser.username}</p>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              {lr.fileUrl && (
                                <a href={`${SERVER}${lr.fileUrl}`} target="_blank" rel="noopener noreferrer"
                                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[10px] font-black text-slate-600 hover:bg-purple-50 hover:border-purple-200 transition-all">
                                  <Download size={11} style={{ color: "#7C3AED" }} /> Report
                                </a>
                              )}
                              {Array.isArray(lr.documents) && lr.documents.length > 0 && (
                                <div className="flex flex-wrap gap-2">
                                  {lr.documents.map((doc, idx) => (
                                    <a key={idx} href={`${SERVER}${doc.url}`} target="_blank" rel="noopener noreferrer"
                                      className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-[10px] font-black text-slate-600 hover:bg-purple-50 hover:border-purple-200 transition-all">
                                      <Download size={11} style={{ color: "#7C3AED" }} /> {doc.filename || "Attachment"}
                                    </a>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-[32px] border border-slate-100 p-16">
                <EmptyState icon={<FlaskConical size={36} />} message="No lab results for this patient" />
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/*  TAB: INTAKE FORM                                          */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === "intake" && (
          <div className="space-y-6">
            {intake ? (
              <div className="bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden">
                <SectionHeader icon={<ClipboardList size={16} />} title="Patient Intake Summary" color="#7C3AED" />
                <div className="p-8 space-y-8">
                  {/* Personal */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                    <InfoItem label="Preferred Name" value={intake.preferredName} />
                    <InfoItem label="Marital Status" value={intake.maritalStatus} />
                    <InfoItem label="Reason for Visit" value={intake.reasonForVisit} />
                    <InfoItem label="Referred By" value={intake.referredBy} />
                    <InfoItem label="Preferred Contact" value={intake.preferredContact} />
                    <InfoItem label="Home Phone" value={intake.homePhone} icon={<Phone size={11} />} />
                    <InfoItem label="Work Phone" value={intake.workPhone} icon={<Phone size={11} />} />
                    <InfoItem label="Cell Phone" value={intake.cellPhone} icon={<Phone size={11} />} />
                  </div>

                  {/* Medical flags */}
                  <div className="pt-4 border-t border-slate-50">
                    <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">Medical Flags</p>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { key: "useTobacco", label: "Uses Tobacco" },
                        { key: "anyAllergies", label: "Has Allergies" },
                        { key: "anemiaOrBleedAbnormally", label: "Anemia/Bleeding" },
                        { key: "isPregnant", label: "Pregnant" },
                        { key: "everBeenHospitalized", label: "Hospitalized" },
                        { key: "otherMedicalProblems", label: "Other Medical Issues" },
                      ].map(({ key, label }) => (
                        <FlagBadge key={key} label={label} active={!!(intake as any)[key]} />
                      ))}
                      {intake.consentPromotions && (
                        <span className="flex items-center gap-1 px-3 py-1 rounded-lg text-[10px] font-black bg-gray-100 text-gray-600">
                          <BadgeCheck size={11} /> Consents to Promotions
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Conditional medical details */}
                  {(intake.everBeenHospitalized && intake.hospitalizationReason) && (
                    <InfoItem label={`Hospitalized (${intake.hospitalizationYear || "year unknown"})`} value={intake.hospitalizationReason} />
                  )}
                  {intake.currentMedications && <InfoItem label="Current Medications" value={intake.currentMedications} />}
                  {intake.allergyDetails && <InfoItem label="Allergy Details" value={intake.allergyDetails} />}
                  {intake.otherMedicalProblemDetails && <InfoItem label="Other Medical Problem Details" value={intake.otherMedicalProblemDetails} />}
                  {intake.medicalNotes && <InfoItem label="Medical Notes" value={intake.medicalNotes} />}

                  {/* Disease checklist */}
                  {activeDiseases.length > 0 && (
                    <div className="pt-4 border-t border-slate-50">
                      <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">
                        Reported Conditions ({activeDiseases.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {activeDiseases.map(k => (
                          <span key={k} className="px-3 py-1 rounded-lg text-[10px] font-black bg-gray-900 text-white">{DISEASE_LABELS[k]}</span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Dental history */}
                  <div className="pt-4 border-t border-slate-50 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
                    {intake.lastDentalVisit && <InfoItem label="Last Dental Visit" value={fmt(intake.lastDentalVisit)} />}
                    {intake.lastVisitTreatment && <InfoItem label="Last Treatment" value={intake.lastVisitTreatment} />}
                    {intake.anxietyScale !== undefined && <InfoItem label="Anxiety Level" value={`${intake.anxietyScale} / 10`} />}
                    {intake.smileRating !== undefined && <InfoItem label="Smile Satisfaction" value={`${intake.smileRating} / 10`} />}
                  </div>

                  {activeDental.length > 0 && (
                    <div>
                      <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">
                        Dental Symptoms ({activeDental.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {activeDental.map(k => (
                          <span key={k} className="px-3 py-1 rounded-lg text-[10px] font-black bg-gray-100 text-gray-700">{DENTAL_LABELS[k]}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-[32px] border border-slate-100 p-16">
                <EmptyState icon={<ClipboardList size={36} />} message="No intake form submitted for this patient" />
              </div>
            )}
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/*  TAB: CERTIFICATES                                         */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === "certificates" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-black uppercase tracking-[0.3em] flex items-center gap-3" style={{ color: C.primary }}>
                <FileText size={18} style={{ color: C.accent }} />
                Certificates & Referrals ({certificates.length})
              </h2>
              <ActionBtn
                label="New Certificate"
                icon={<FileText size={14} />}
                onClick={openNewCert}
                bg={C.primary}
              />
            </div>
            
            {certificates.length === 0 ? (
              <div className="bg-white rounded-[32px] border border-slate-100 p-16">
                <EmptyState icon={<FileText size={36} />} message="No certificates found for this patient" />
              </div>
            ) : (
              <div className="space-y-4">
                {certificates.map(cert => (
                  <div key={cert.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 relative">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-lg text-[10px] font-black uppercase tracking-widest mr-3">
                          {cert.type}
                        </span>
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                          {fmtDateTime(cert.createdAt)}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button onClick={() => openEditCert(cert)} className="p-2 text-slate-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors">
                          <Edit size={14} />
                        </button>
                        <button onClick={() => handlePrintCert(cert)} className="p-2 text-slate-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors">
                          <Printer size={14} />
                        </button>
                        <button onClick={() => handleDeleteCert(cert.id)} className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                          <XCircle size={14} />
                        </button>
                      </div>
                    </div>
                    {cert.diagnosis && <RecordField label="Diagnosis" value={cert.diagnosis} />}
                    {cert.recommendations && (
                      <div className="mt-3">
                        <RecordField label="Recommendations" value={cert.recommendations} />
                      </div>
                    )}
                    {cert.type === "Sick Leave" && cert.restDays ? (
                      <div className="mt-3">
                        <RecordField label="Rest Days" value={`${cert.restDays} days (${cert.startDate} to ${cert.endDate})`} />
                      </div>
                    ) : null}
                    {cert.type === "Referral" && cert.referralTo ? (
                      <div className="mt-3">
                        <RecordField label="Referred To" value={cert.referralTo} />
                      </div>
                    ) : null}
                    {cert.type === 'Prescription' && cert.medications && cert.medications.length > 0 && (
                      <div className="mt-3">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">
                          <span className="text-red mr-1.5">Rx</span>Prescribed Medications · {cert.medications.length} item{cert.medications.length !== 1 ? 's' : ''}
                        </p>
                        <ul className="list-disc pl-4 text-sm font-bold text-slate-600">
                          {cert.medications.map((m, i) => <li key={i}>{m.drug} - {m.dosage}</li>)}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>{/* end main content */}

      {/* ── Certificate Modal ── */}
      {showCertModal && (
        <div className="no-print fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 w-full max-w-2xl shadow-xl max-h-[90vh] flex flex-col">
            <h3 className="text-xl font-black text-gray-900 mb-2">{editingCert ? "Update" : "New"} Certificate</h3>
            
            <div className="flex-1 overflow-y-auto pr-2 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Type</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {(['Medical Fitness', 'Referral', 'Prescription', 'Sick Leave'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setCertForm({ ...certForm, type: t })}
                      className={`py-2 px-1 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${certForm.type === t ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-black/10' : 'bg-gray-50 text-gray-400 border-gray-100 hover:border-gray-200'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Diagnosis</label>
                <textarea
                  value={certForm.diagnosis}
                  onChange={e => setCertForm({...certForm, diagnosis: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 min-h-[80px]"
                />
              </div>

              {certForm.type === "Referral" && (
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Referred To</label>
                  <input
                    type="text"
                    value={certForm.referralTo}
                    onChange={e => setCertForm({...certForm, referralTo: e.target.value})}
                    className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                  />
                </div>
              )}

              {certForm.type === "Sick Leave" && (
                <div className="grid grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Rest Days</label>
                    <input
                      type="number"
                      value={certForm.restDays}
                      onChange={e => setCertForm({...certForm, restDays: parseInt(e.target.value) || 0})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Start Date</label>
                    <input
                      type="date"
                      value={certForm.startDate}
                      onChange={e => setCertForm({...certForm, startDate: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">End Date</label>
                    <input
                      type="date"
                      value={certForm.endDate}
                      onChange={e => setCertForm({...certForm, endDate: e.target.value})}
                      className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1">
                <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Recommendations</label>
                <textarea
                  value={certForm.recommendations}
                  onChange={e => setCertForm({...certForm, recommendations: e.target.value})}
                  className="w-full bg-slate-50 border border-slate-100 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900/10 min-h-[80px]"
                />
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                onClick={() => setShowCertModal(false)}
                className="px-5 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
              >
                Cancel
              </button>
              <button
                onClick={handleSaveCert}
                className="px-5 py-2.5 bg-black hover:bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg"
              >
                Save Certificate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Reassign Doctor Modal ── */}
      {showReassignModal && (
        <div className="no-print fixed inset-0 bg-black/40 backdrop-blur-[2px] z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] shadow-2xl w-full max-w-md p-8 relative border border-slate-100">
            <button
              onClick={() => setShowReassignModal(false)}
              className="absolute top-6 right-6 p-2 rounded-xl hover:bg-slate-50 transition-colors text-slate-400"
            >
              <XCircle size={18} />
            </button>

            <div className="flex items-center gap-4 mb-8">
              <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
                <UserCog size={22} className="text-slate-400" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Reassign Doctor</h2>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Change attending clinician</p>
              </div>
            </div>

            <div className="mb-8">
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2.5 ml-1">
                Select New Doctor
              </label>
              <div className="relative">
                <select
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                  className="w-full border border-slate-100 bg-slate-50 px-4 py-3.5 pr-10 rounded-2xl text-sm font-bold text-slate-800 focus:bg-white focus:ring-4 focus:ring-slate-100 outline-none appearance-none cursor-pointer transition-all"
                  disabled={isReassigning}
                >
                  <option value="">— Select a doctor —</option>
                  {doctors.map((d) => (
                    <option key={d.id} value={d.id}>
                      Dr. {d.username} {d.id === patient.assignedDoctor?.id ? "(current)" : ""}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setShowReassignModal(false)}
                className="flex-1 px-6 py-3.5 bg-white text-slate-500 border border-slate-100 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-50 transition-all active:scale-95"
                disabled={isReassigning}
              >
                Cancel
              </button>
              <button
                onClick={handleReassign}
                className="flex-1 px-6 py-3.5 bg-black text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-black/10 active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                disabled={isReassigning || !selectedDoctorId}
              >
                {isReassigning ? <Loader2 size={14} className="animate-spin" /> : "Reassign"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/*  RECORD CARD COMPONENT                                               */
/* ================================================================== */

function RecordCard({ record }: { record: MedicalRecord }) {
  const [expanded, setExpanded] = useState(false);
  // Include single fileUrl (legacy field) alongside documents/files arrays
  const fileUrlDoc: Attachment[] = record.fileUrl
    ? [{ filename: record.fileUrl.split("/").pop() || "file", url: record.fileUrl }]
    : [];
  const allDocs = [...(record.documents || []), ...(record.files || []), ...fileUrlDoc];

  const mgColor = record.mobilityGrading === 'G1' ? '#22c55e' : record.mobilityGrading === 'G2' ? '#f97316' : record.mobilityGrading === 'G3' ? '#ef4444' : null;
  const mgBg = record.mobilityGrading === 'G1' ? '#f0fdf4' : record.mobilityGrading === 'G2' ? '#fff7ed' : record.mobilityGrading === 'G3' ? '#fef2f2' : null;
  const mgText = record.mobilityGrading === 'G1' ? '#15803d' : record.mobilityGrading === 'G2' ? '#c2410c' : record.mobilityGrading === 'G3' ? '#b91c1c' : null;
  const mgSeverity = record.mobilityGrading === 'G1' ? 'MILD' : record.mobilityGrading === 'G2' ? 'MODERATE' : record.mobilityGrading === 'G3' ? 'SEVERE' : null;
  const mgDesc = record.mobilityGrading === 'G1' ? 'Slight mobility — 1st degree' : record.mobilityGrading === 'G2' ? 'Moderate mobility — 2nd degree' : record.mobilityGrading === 'G3' ? 'Severe mobility — 3rd degree' : null;

  return (
    <div
      className="record-card bg-white rounded-[32px] overflow-hidden shadow-sm relative"
      style={{
        border: mgColor ? `1.5px solid ${mgColor}55` : '1px solid #f1f5f9',
        boxShadow: mgColor
          ? `0 1px 3px rgba(0,0,0,0.04), 0 0 0 1px ${mgColor}22`
          : '0 1px 3px rgba(0,0,0,0.04)',
      }}
    >
      {mgColor && (
        <div
          className="absolute top-0 left-0 right-0 h-2 z-10"
          style={{
            background: `linear-gradient(90deg, ${mgColor}ee, ${mgColor}, ${mgColor}cc, ${mgColor}ee)`,
            boxShadow: `0 1px 8px ${mgColor}55`,
          }}
        />
      )}
      {mgColor && (
        <div
          className="absolute top-2 bottom-0 left-0 w-1 z-10"
          style={{
            background: `linear-gradient(180deg, ${mgColor}, ${mgColor}88)`,
            borderRadius: '0 4px 4px 0',
          }}
        />
      )}
      {/* Card header */}
      <button
        type="button"
        onClick={() => setExpanded(v => !v)}
        className={`w-full px-8 py-4 flex items-center justify-between border-b border-slate-100 hover:bg-slate-100/60 transition-colors ${mgColor ? 'pt-5' : ''}`}
        style={{ backgroundColor: mgBg ? `${mgBg}55` : 'rgba(248,250,252,0.8)' }}
      >
        <div className="flex items-center gap-4 flex-wrap">
          <span
            className="text-[10px] font-black uppercase text-white px-4 py-1.5 rounded-xl"
            style={{ backgroundColor: C.primary }}
          >
            {new Date(record.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}
          </span>
          {record.mobilityGrading && (
            <span
              className="text-[10px] font-black uppercase text-white px-4 py-1.5 rounded-xl flex items-center gap-2 shadow-md"
              style={{ backgroundColor: mgColor! }}
            >
              <span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', backgroundColor: '#fff', boxShadow: '0 0 5px rgba(255,255,255,0.7)' }} />
              MOBILITY {record.mobilityGrading}
            </span>
          )}
          {record.chiefComplaint && (
            <span className="text-sm font-bold text-slate-700 hidden md:block truncate max-w-xs">
              {record.chiefComplaint}
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-bold text-slate-400 italic hidden sm:block">
            Dr. {record.doctor?.username || "—"}
          </span>
          {expanded ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
        </div>
      </button>

      {/* Card body */}
      {expanded && (
        <div className={`p-8 space-y-8 ${mgColor ? 'pt-6' : ''}`}>

          {record.mobilityGrading && (
            <div
              className="rounded-2xl border-2 p-5 flex flex-col md:flex-row items-start md:items-center gap-5"
              style={{
                backgroundColor: mgBg!,
                borderColor: mgColor!,
                boxShadow: `0 10px 30px -14px ${mgColor}55`,
              }}
            >
              <div
                className="h-20 w-20 rounded-full shrink-0 flex items-center justify-center text-white font-black"
                style={{
                  backgroundColor: mgColor!,
                  fontSize: '40px',
                  letterSpacing: '-0.04em',
                  boxShadow: `0 0 0 5px ${mgColor}33, 0 8px 20px ${mgColor}44`,
                }}
              >
                {record.mobilityGrading}
              </div>
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="px-3 py-1 rounded-full text-[9px] font-black tracking-[0.2em]"
                    style={{ backgroundColor: `${mgColor}22`, color: mgText! }}
                  >
                    {mgSeverity}
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-[0.2em] text-slate-400">
                    Mobility Grade
                  </span>
                </div>
                <p className="text-2xl font-black text-slate-900 leading-none">
                  {record.mobilityGrading} <span style={{ color: mgText! }}>Mobility Assessment</span>
                </p>
                <p className="text-sm font-semibold text-slate-700">
                  {mgDesc}. Recorded at this visit.
                </p>
              </div>
              <div
                className="shrink-0 px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white"
                style={{
                  backgroundColor: mgColor!,
                  boxShadow: `0 4px 12px ${mgColor}44`,
                }}
              >
                ✓ On Record
              </div>
            </div>
          )}

          {/* Chief Complaint + History + Description */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="space-y-5">
              <RecordField label="Chief Complaint" value={record.chiefComplaint} large />
              <RecordField label="Description / Observations" value={record.description} />
              <RecordField label="History of Present Illness" value={record.historyOfPresentIllness} />
              <RecordField label="Past Medical History" value={record.pastMedicalHistory} />
              <RecordField label="Past Dental History" value={record.pastDentalHistory} />
            </div>
            <div className="space-y-5">
              <RecordField label="Extra-Oral Examination" value={record.extraOralExamination} />
              <RecordField label="Intra-Oral Examination" value={record.intraOralExamination} />
              <RecordField label="Prescribed Medicine" value={record.prescribedMedicine} />
              <RecordField label="Dosage" value={record.dosage} />
            </div>
          </div>

          {/* Vital Signs */}
          {record.vitalSigns && Object.values(record.vitalSigns).some(Boolean) && (
            <div className="border-t border-slate-50 pt-6">
              <p className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest">Vital Signs</p>
              <div className="flex flex-wrap gap-3">
                {record.vitalSigns.bp && <VitalChip label="BP" val={record.vitalSigns.bp} />}
                {record.vitalSigns.pulse && <VitalChip label="Pulse" val={record.vitalSigns.pulse} />}
                {record.vitalSigns.temp && <VitalChip label="Temp" val={record.vitalSigns.temp} />}
                {record.vitalSigns.rr && <VitalChip label="RR" val={record.vitalSigns.rr} />}
                {record.vitalSigns.spo2 && <VitalChip label="SpO₂" val={record.vitalSigns.spo2} />}
                {record.vitalSigns.weight && <VitalChip label="Weight" val={record.vitalSigns.weight} />}
                {record.vitalSigns.height && <VitalChip label="Height" val={record.vitalSigns.height} />}
                {record.vitalSigns.bmi && <VitalChip label="BMI" val={record.vitalSigns.bmi} />}
              </div>
            </div>
          )}

          {/* Medications */}
          {(record.medications?.length ?? 0) > 0 && (
            <div className="border-t border-slate-50 pt-6">
              <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">Medications</p>
              <div className="flex flex-wrap gap-2">
                {record.medications!.map((m, i) => (
                  <span key={i} className="flex items-center gap-2 px-4 py-2 bg-gray-900 rounded-2xl text-[11px] font-bold text-white shadow-sm">
                    <Pill size={12} /> {m.drug} — {m.dosage}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Procedures + Treatment Plan */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 border-t border-slate-50 pt-6">

            {/* Procedures */}
            {(record.procedures?.length ?? 0) > 0 && (
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">Procedures Performed</p>
                <div className="bg-slate-50 rounded-2xl p-4 space-y-2">
                  {record.procedures!.map((p, i) => (
                    <div key={i} className="flex justify-between text-xs font-bold">
                      <span className="text-slate-700">{p.name}</span>
                      <span style={{ color: C.accent }}>{p.cost ? `ETB ${p.cost}` : "—"}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Treatment Plan */}
            {(record.treatmentPlan?.length ?? 0) > 0 && (
              <div>
                <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">Treatment Plan</p>
                <div className="bg-slate-50 rounded-2xl p-4 space-y-2">
                  {record.treatmentPlan!.map((tp, i) => {
                    const pc: Record<string, string> = { High: "#111827", Medium: "#374151", Low: "#9CA3AF" };
                    return (
                      <div key={i} className="flex justify-between items-center text-xs font-bold">
                        <span className="text-slate-700">{tp.plannedProcedure}</span>
                        <div className="flex items-center gap-3">
                          {tp.priority && (
                            <span className="text-[9px] font-black px-2 py-0.5 rounded-lg"
                              style={{ color: pc[tp.priority], backgroundColor: `${pc[tp.priority]}18` }}
                            >
                              {tp.priority}
                            </span>
                          )}
                          {tp.estimatedCost && (
                            <span style={{ color: C.accent }}>ETB {tp.estimatedCost.toLocaleString()}</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Services (Requested) */}
          {(record.services?.length ?? 0) > 0 && (
            <div className="border-t border-slate-50 pt-6">
              <p className="text-[10px] font-black uppercase text-slate-400 mb-3 tracking-widest">
                Requested Services ({record.services!.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {record.services!.map((svc, i) => {
                  const sc = STATUS_COLORS[svc.payment_status] || STATUS_COLORS.Pending;
                  return (
                    <div key={i} className="flex items-center justify-between bg-slate-50 rounded-2xl px-4 py-3">
                      <div>
                        <p className="text-[12px] font-black" style={{ color: C.primary }}>
                          {svc.baseService?.name || "Service"}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400">
                          Due: ETB {svc.due_balance?.toLocaleString()} · Paid: ETB {svc.paid_balance?.toLocaleString()}
                          {svc.discount > 0 ? ` · Discount: ETB ${svc.discount}` : ""}
                        </p>
                      </div>
                      <span
                        className="text-[9px] font-black px-2 py-1 rounded-lg shrink-0"
                        style={{ backgroundColor: sc.bg, color: sc.text }}
                      >
                        {svc.payment_status}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Documents / Files gallery */}
          {allDocs.length > 0 && (
            <div className="border-t border-slate-50 pt-6">
              <p className="text-[10px] font-black uppercase text-slate-400 mb-4 tracking-widest flex items-center gap-2">
                <ImageIcon size={13} style={{ color: C.accent }} />
                Attachments ({allDocs.length})
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {allDocs.map((doc, idx) => (
                  <div key={idx} className="group border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm hover:border-gray-900 transition-all">
                    <div className="h-24 bg-slate-50 flex items-center justify-center overflow-hidden group-hover:bg-gray-50 transition-colors">
                      {isImage(doc.filename) ? (
                        <img
                          src={fullUrl(doc.url)}
                          alt={doc.filename}
                          className="w-full h-full object-cover"
                          onError={e => {
                            (e.target as HTMLImageElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <FileText size={28} className="opacity-30 group-hover:opacity-100 transition-opacity" style={{ color: C.primary }} />
                      )}
                    </div>
                    <div className="p-2.5 border-t border-slate-50">
                      <p className="text-[9px] font-black text-slate-600 truncate mb-1.5 uppercase" title={doc.filename}>
                        {doc.filename}
                      </p>
                      <a
                        href={fullUrl(doc.url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-center gap-1 py-1 rounded-lg bg-slate-100 text-[9px] font-black text-slate-500 uppercase hover:bg-black hover:text-white transition-all"
                      >
                        <ExternalLink size={9} /> View
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Tooth Chart Data (Detail) */}
          {record.toothData && Object.keys(record.toothData).length > 0 && (
            <div className="border-t border-slate-50 pt-6 space-y-6">
              <div className="flex items-center justify-between">
                <p className="text-[10px] font-black uppercase text-slate-400 tracking-widest flex items-center gap-2">
                  <Stethoscope size={12} style={{ color: C.accent }} /> Dental Chart Data
                </p>
              </div>

              {/* Professional Gap Analysis Summary */}
              {(() => {
                const gaps: DentalGap[] = [];
                // Permanent teeth (1-32) and Primary teeth (51-85)
                const adultTeeth = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32];
                const childTeeth = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65, 85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

                // Determine which set to use based on what's in toothData
                const usedTeeth = Object.keys(record.toothData).some(k => parseInt(k) > 50) ? childTeeth : adultTeeth;

                let currentGap: number[] = [];

                const flushGap = () => {
                  if (currentGap.length > 0) {
                    const t = currentGap[0];
                    let loc = "Unknown";
                    if (t <= 8 || (t >= 51 && t <= 55)) loc = 'Upper Right';
                    else if (t <= 16 || (t >= 61 && t <= 65)) loc = 'Upper Left';
                    else if (t <= 24 || (t >= 81 && t <= 85)) loc = 'Lower Left';
                    else if (t <= 32 || (t >= 71 && t <= 75)) loc = 'Lower Right';

                    gaps.push({ teeth: [...currentGap], type: currentGap.length === 1 ? 'Single' : 'Multiple', location: loc });
                    currentGap = [];
                  }
                };

                usedTeeth.forEach(t => {
                  const state = record.toothData?.[String(t)];
                  // Check for both string status and object property
                  const isMissing = (typeof state === 'string' && (state === 'Missing' || state === 'Extracted')) ||
                    (typeof state === 'object' && state !== null && (state.Missing || state.Extracted));

                  if (isMissing) {
                    currentGap.push(t);
                  } else {
                    flushGap();
                  }
                });
                flushGap();

                if (gaps.length === 0) return null;

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {gaps.map((gap, i) => (
                      <div key={i} className="p-4 bg-slate-900 rounded-2xl border border-slate-800 shadow-sm">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-[9px] font-black px-2 py-0.5 bg-blue/20 text-blue-400 rounded uppercase tracking-tighter">
                            {gap.location}
                          </span>
                        </div>
                        <h4 className="text-xs font-black text-white">
                          {gap.type} tooth gap (Teeth {gap.teeth.join(', ')})
                        </h4>
                        <p className="text-[10px] font-bold text-slate-400 mt-2 leading-relaxed">
                          Edentulous space identified. Restoration suggested to prevent bone loss and drifting.
                        </p>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* Visual Odontogram */}
              <div className="bg-white border border-slate-100 rounded-[32px] p-6 shadow-sm">
                <p className="text-[10px] font-black uppercase text-slate-400 mb-6 tracking-widest text-center">Visual Assessment</p>
                <div className="max-w-[450px] mx-auto">
                  <Odontogram
                    data={record.toothData}
                    readonly={true}
                  />
                </div>
              </div>

              {/* Individual Tooth States */}
              <div className="flex flex-wrap gap-2">
                {Object.entries(record.toothData).map(([tooth, state]: [string, any]) => {
                  if (!state || (typeof state === "object" && !Object.values(state).some(Boolean))) return null;
                  const label = typeof state === "string" ? state : Object.keys(state).filter(k => (state as any)[k]).join(", ");
                  if (!label) return null;
                  return (
                    <div key={tooth} className="px-3 py-1.5 bg-slate-50 rounded-xl border border-slate-100 text-center">
                      <p className="text-[9px] font-black text-slate-400 uppercase">Tooth {tooth}</p>
                      <p className="text-[11px] font-bold text-slate-700">{label}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
}

/* ================================================================== */
/*  REUSABLE SUB-COMPONENTS                                             */
/* ================================================================== */

function SectionHeader({ icon, title, color, dark = false }: {
  icon: React.ReactNode; title: string; color: string; dark?: boolean;
}) {
  return (
    <div
      className={`px-8 py-5 flex items-center gap-3 border-b ${dark ? "border-white/10" : "border-slate-50"}`}
      style={{ backgroundColor: dark ? color : "transparent" }}
    >
      <span style={{ color: dark ? "rgba(255,255,255,0.7)" : color }}>{icon}</span>
      <h2
        className="text-xs font-black uppercase tracking-[0.2em]"
        style={{ color: dark ? "white" : color }}
      >
        {title}
      </h2>
    </div>
  );
}

function InfoItem({ label, value, icon }: { label: string; value?: React.ReactNode; icon?: React.ReactNode }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1 flex items-center gap-1">
        {icon} {label}
      </p>
      <div className="text-sm font-black" style={{ color: C.primary }}>
        {value}
      </div>
    </div>
  );
}

function ClinicalBox({ label, value, color, icon }: { label: string; value?: string; color: string; icon: React.ReactNode }) {
  return (
    <div className="p-4 rounded-2xl border" style={{ borderColor: `${color}30`, backgroundColor: `${color}05` }}>
      <p className="text-[10px] font-black uppercase mb-2 flex items-center gap-2" style={{ color }}>
        {icon} {label}
      </p>
      <p className="text-sm font-bold text-slate-600">{value || "None recorded"}</p>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const sc = STATUS_COLORS[status] || { bg: "#F9FAFB", text: "#6B7280" };
  return (
    <span className="text-[10px] font-black px-3 py-1 rounded-lg" style={{ backgroundColor: sc.bg, color: sc.text }}>
      {status}
    </span>
  );
}

function FlagBadge({ label, active }: { label: string; active: boolean }) {
  return (
    <span
      className="flex items-center gap-1.5 px-3 py-1 rounded-lg text-[10px] font-black"
      style={{
        backgroundColor: active ? "#111827" : "#F9FAFB",
        color: active ? "#FFFFFF" : "#9CA3AF",
      }}
    >
      {active ? <CheckCircle2 size={11} /> : <XCircle size={11} />}
      {label}
    </span>
  );
}

function FinancialStat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="text-center">
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-lg font-black" style={{ color }}>ETB {value.toLocaleString()}</p>
    </div>
  );
}

function RecordField({ label, value, large = false }: { label: string; value?: string; large?: boolean }) {
  if (!value) return null;
  return (
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p
        className={`${large ? "text-base font-black" : "text-sm font-bold text-slate-600"} leading-relaxed`}
        style={{ color: large ? C.primary : undefined }}
      >
        {value}
      </p>
    </div>
  );
}

function VitalChip({ label, val }: { label: string; val?: string }) {
  if (!val) return null;
  return (
    <div className="bg-white border border-slate-200 shadow-sm px-4 py-2 rounded-xl text-center">
      <p className="text-[8px] font-black text-slate-400 uppercase tracking-wider">{label}</p>
      <p className="text-sm font-black mt-0.5" style={{ color: C.primary }}>{val}</p>
    </div>
  );
}

function EmptyState({ icon, message }: { icon: React.ReactNode; message: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-slate-300">
      {icon}
      <p className="mt-3 text-xs font-bold uppercase tracking-widest text-slate-400">{message}</p>
    </div>
  );
}

function ActionBtn({ label, icon, onClick, bg, disabled }: {
  label: string; icon: React.ReactNode; onClick: () => void; bg: string; disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`flex items-center gap-2 px-4 py-2 rounded-xl text-white text-[11px] font-black uppercase shadow-sm hover:opacity-90 transition-opacity active:scale-95 ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      style={{ backgroundColor: bg }}
    >
      {icon} {label}
    </button>
  );
}
