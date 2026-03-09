"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { BASE_API_URL, authFetch } from "@/lib/api";
import { toast } from "react-hot-toast";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";

import {
  Download,
  Printer,
  Calendar,
  FileText,
  AlertCircle,
  Loader2,
  ChevronLeft,
  DollarSign,
  Activity,
  Stethoscope,
  ClipboardList,
  ArrowUpRight,
  History,
  CreditCard,
  User,
  Scale,
  Image as ImageIcon,
  ExternalLink
} from "lucide-react";

/* ---------------- BRAND COLORS ---------------- */
const COLORS = {
  primary: "#36475B", // Deep Slate Blue
  accent: "#DE183A",  // Clinical Red
  white: "#FFFFFF",
  bg: "#F4F7F9",
};

/* ---------------- TYPES ---------------- */
interface Medication { drug: string; dosage: string; }
interface VitalSigns { bp?: string; pulse?: string; temp?: string; spo2?: string; }
interface Procedure { name: string; cost?: number; notes?: string; }
interface Attachment { filename: string; url: string; }
interface MedicalRecord { 
  id: string; 
  description?: string; 
  chiefComplaint?: string; 
  intraOralExamination?: string; 
  medications?: Medication[]; 
  vitalSigns?: VitalSigns; 
  procedures?: Procedure[]; 
  documents?: Attachment[]; // Attached images/files
  createdAt: string; 
  doctor?: { username?: string }; 
}
interface Payment { 
  id: string; 
  amountPaid: number | string; 
  serviceCost: number | string; 
  remainingBalance: number | string; 
  method: string; 
  bankName?: string; 
  createdAt: string; 
}
interface Patient { 
  id: string; 
  firstName?: string; 
  lastName?: string; 
  phoneNumber?: string; 
  age?: number; 
  cardNumber?: string; 
  city?: string; 
  medicalHistory?: string; 
  dentalHistory?: string; 
  allergies?: string[] | string; 
  assignedDoctor?: { username?: string }; 
  payments?: Payment[]; 
}

/* ---------------- HELPERS ---------------- */
const formatDate = (date?: string) => 
  date ? new Date(date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "N/A";

const parseNum = (val: any): number => { 
  const n = parseFloat(val); 
  return isNaN(n) ? 0 : n; 
};

// Helper to format the image/file URL correctly
const getFullUrl = (url: string) => {
  if (url.startsWith('http')) return url;
  // Assumes the backend stores relative paths like /uploads/image.jpg
  return `${BASE_API_URL.replace("/api", "")}${url}`;
};

/* ---------------- MAIN PAGE ---------------- */
export default function PatientViewPage() {
  const params = useParams();
  const router = useRouter();
  const patientId = params?.id as string;
  const pageRef = useRef<HTMLDivElement>(null);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [pRes, rRes] = await Promise.all([
          authFetch(`${BASE_API_URL}/patients/${patientId}`),
          authFetch(`${BASE_API_URL}/record/patient/${patientId}`),
        ]);
        if (!pRes.ok) throw new Error("Patient not found");
        setPatient(await pRes.json());
        if (rRes.ok) {
          const rData = await rRes.json();
          setRecords(Array.isArray(rData) ? rData : rData.records || []);
        }
      } catch (err: any) { 
        toast.error(err.message); 
      } finally { 
        setLoading(false); 
      }
    };
    if (patientId) fetchData();
  }, [patientId]);

  const handlePrint = useCallback(() => window.print(), []);

  const exportPDF = useCallback(async () => {
    if (!pageRef.current) return;
    const canvas = await html2canvas(pageRef.current, { scale: 2, useCORS: true });
    const img = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const width = pdf.internal.pageSize.getWidth();
    const height = (canvas.height * width) / canvas.width;
    pdf.addImage(img, "PNG", 0, 0, width, height);
    pdf.save(`Patient_Report_${patient?.cardNumber}.pdf`);
  }, [patient]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-white">
      <Loader2 className="w-10 h-10 animate-spin" style={{ color: COLORS.accent }} />
    </div>
  );

  if (!patient) return null;

  return (
    <div className="min-h-screen p-4 md:p-8 print:p-0" style={{ backgroundColor: COLORS.bg }}>
      
      <style jsx global>{`
        @media print {
          @page { size: A4; margin: 10mm; }
          body { background: white !important; -webkit-print-color-adjust: exact; }
          .no-print { display: none !important; }
          .record-card { page-break-inside: avoid; border: 1px solid #eee !important; margin-bottom: 12px; }
        }
      `}</style>

      <div className="w-full mx-auto space-y-6">
        
        {/* ACTION HEADER */}
        <div className="flex justify-between items-center no-print px-2">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="p-3 bg-white border border-slate-200 rounded-2xl shadow-sm hover:bg-slate-50">
              <ChevronLeft size={20} style={{ color: COLORS.primary }} />
            </button>
            <div>
              <h1 className="text-2xl font-black uppercase tracking-tight" style={{ color: COLORS.primary }}>
                {patient.firstName} {patient.lastName}
              </h1>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Scale size={10} /> Full Access Medical Record
              </p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={handlePrint} className="px-6 py-3 bg-white border border-slate-200 rounded-xl font-bold text-xs flex items-center gap-2 shadow-sm transition-all" style={{ color: COLORS.primary }}>
              <Printer size={16} /> Print
            </button>
            <button onClick={exportPDF} className="px-6 py-3 text-white rounded-xl font-bold text-xs flex items-center gap-2 shadow-md transition-all" style={{ backgroundColor: COLORS.accent }}>
              <Download size={16} /> Export PDF
            </button>
          </div>
        </div>

        <div ref={pageRef} className="space-y-6">
          
          {/* TOP SUMMARY & PAYMENTS */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            
            <div className="xl:col-span-8 bg-white p-8 rounded-[32px] border border-slate-100 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-3 mb-6 border-b pb-4 border-slate-50">
                  <User size={18} style={{ color: COLORS.accent }} />
                  <h2 className="text-xs font-black uppercase tracking-[0.2em]" style={{ color: COLORS.primary }}>Profile Overview</h2>
                </div>
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-8">
                  <InfoItem label="Card ID" value={patient.cardNumber} />
                  <InfoItem label="Age" value={`${patient.age}Y`} />
                  <InfoItem label="Phone" value={patient.phoneNumber} />
                  <InfoItem label="City" value={patient.city} />
                  <InfoItem label="Doctor" value={patient.assignedDoctor?.username || "—"} />
                </div>
              </div>

              <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="p-5 rounded-2xl border border-red-100" style={{ backgroundColor: `${COLORS.accent}05` }}>
                  <p className="text-[10px] font-black uppercase text-red-500 mb-2 flex items-center gap-2"><AlertCircle size={14}/> Allergies & Warnings</p>
                  <p className="text-sm font-bold" style={{ color: COLORS.primary }}>
                    {Array.isArray(patient.allergies) ? patient.allergies.join(", ") : (patient.allergies || "None")}
                  </p>
                </div>
                <div className="p-5 rounded-2xl border border-slate-100 bg-slate-50/50">
                  <p className="text-[10px] font-black uppercase text-slate-400 mb-2 flex items-center gap-2"><Activity size={14}/> Dental History</p>
                  <p className="text-sm font-bold text-slate-600">{patient.dentalHistory || "No previous history."}</p>
                </div>
              </div>
            </div>

            {/* PAYMENT BOX */}
            <div className="xl:col-span-4 bg-white rounded-[32px] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
              <div className="p-6 flex items-center justify-between text-white" style={{ backgroundColor: COLORS.primary }}>
                <h2 className="text-xs font-black uppercase tracking-widest">Financials</h2>
                <CreditCard size={18} className="opacity-50" />
              </div>
              <div className="p-8 flex-1 space-y-6">
                {(() => {
                  const totalPaid = patient.payments?.reduce((s, p) => s + parseNum(p.amountPaid), 0) || 0;
                  const totalCost = patient.payments?.reduce((s, p) => s + parseNum(p.serviceCost), 0) || 0;
                  const balance = totalCost - totalPaid;
                  return (
                    <>
                      <div className="flex justify-between">
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase">Settled</p>
                          <p className="text-xl font-black text-emerald-600">ETB {totalPaid.toLocaleString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-black text-slate-400 uppercase">Outstanding</p>
                          <p className="text-xl font-black" style={{ color: balance > 0 ? COLORS.accent : COLORS.primary }}>ETB {balance.toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="space-y-3 pt-4 border-t border-slate-50">
                         <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2"><History size={12}/> Recent Ledger</p>
                         {patient.payments?.slice(-3).reverse().map((p, i) => (
                           <div key={i} className="flex justify-between text-[11px] font-bold border-b border-slate-50 pb-2 last:border-0">
                             <span className="text-slate-400">{formatDate(p.createdAt)}</span>
                             <span className="text-emerald-600">+{parseNum(p.amountPaid).toLocaleString()}</span>
                           </div>
                         ))}
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>
          </div>

          {/* CLINICAL RECORDS & IMAGE LISTING */}
          <div className="space-y-4">
            <h2 className="text-sm font-black uppercase tracking-[0.4em] flex items-center gap-3 pt-6" style={{ color: COLORS.primary }}>
              <ClipboardList size={20} style={{ color: COLORS.accent }} /> Visit History & Diagnostic Assets
            </h2>
            
            {records.map((record) => (
              <div key={record.id} className="record-card bg-white rounded-[32px] border border-slate-100 overflow-hidden shadow-sm">
                <div className="px-8 py-4 flex justify-between items-center bg-slate-50/80 border-b border-slate-100">
                  <span className="text-[10px] font-black uppercase text-white px-3 py-1 rounded-lg" style={{ backgroundColor: COLORS.primary }}>
                    Date: {formatDate(record.createdAt)}
                  </span>
                  <span className="text-[10px] font-black text-slate-400 uppercase italic">Physician: Dr. {record.doctor?.username || "Admin"}</span>
                </div>
                
                <div className="p-8 space-y-8">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                    <div className="lg:col-span-7 space-y-6">
                      <RecordText label="Chief Complaint" content={record.chiefComplaint} isBold />
                      <RecordText label="Observations" content={record.description} />
                      <div className="flex gap-4 pt-2">
                        {record.vitalSigns && (
                          <>
                            <Vitals label="BP" val={record.vitalSigns.bp} />
                            <Vitals label="Pulse" val={record.vitalSigns.pulse} />
                          </>
                        )}
                      </div>
                    </div>

                    <div className="lg:col-span-5">
                      <div className="p-6 rounded-2xl border border-slate-100 bg-[#F9FAFB]">
                        <p className="text-[10px] font-black text-slate-400 uppercase mb-4 border-b pb-2">Treatment Plan</p>
                        {record.procedures?.map((p, i) => (
                          <div key={i} className="flex justify-between text-xs font-bold mb-2">
                            <span className="text-slate-600">{p.name}</span>
                            <span style={{ color: COLORS.accent }}>{p.cost ? `ETB ${p.cost}` : "—"}</span>
                          </div>
                        ))}
                        {record.medications?.length ? (
                          <div className="mt-4 pt-4 border-t border-slate-100 space-y-2">
                            {record.medications.map((m, i) => (
                              <p key={i} className="text-[11px] font-bold text-emerald-700">💊 {m.drug} — {m.dosage}</p>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* UPLOADED IMAGES / DOCUMENTS GALLERY */}
                  {record.documents && record.documents.length > 0 && (
                    <div className="pt-6 border-t border-slate-50">
                      <p className="text-[10px] font-black text-slate-400 uppercase mb-4 flex items-center gap-2 tracking-widest">
                        <ImageIcon size={14} style={{ color: COLORS.accent }} /> Diagnostic Imaging & Attachments ({record.documents.length})
                      </p>
                      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4 no-print">
                        {record.documents.map((doc, idx) => (
                          <div key={idx} className="group relative border border-slate-100 rounded-2xl overflow-hidden bg-white shadow-sm hover:border-red-200 transition-all">
                            {/* File Preview Icon Box */}
                            <div className="h-24 flex items-center justify-center bg-slate-50 group-hover:bg-red-50 transition-colors">
                              <FileText size={32} style={{ color: COLORS.primary }} className="opacity-30 group-hover:opacity-100 transition-opacity" />
                            </div>
                            {/* File Info */}
                            <div className="p-3 border-t border-slate-50">
                              <p className="text-[10px] font-black text-slate-700 truncate mb-2 uppercase tracking-tighter" title={doc.filename}>
                                {doc.filename}
                              </p>
                              <a 
                                href={getFullUrl(doc.url)} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="w-full flex items-center justify-center gap-2 py-1.5 rounded-lg bg-slate-100 text-[9px] font-black text-slate-500 uppercase hover:bg-red-600 hover:text-white transition-all"
                              >
                                <ExternalLink size={10} /> View File
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      {/* Print-only fallback for documents */}
                      <div className="hidden print:block mt-2">
                        <p className="text-[10px] font-bold text-slate-400">Attachments: {record.documents.map(d => d.filename).join(", ")}</p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- COMPONENTS ---------------- */

function InfoItem({ label, value }: any) {
  return (
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
      <p className="text-sm font-black" style={{ color: COLORS.primary }}>{value || "—"}</p>
    </div>
  );
}

function RecordText({ label, content, isBold }: any) {
  if (!content) return null;
  return (
    <div>
      <p className="text-[9px] font-black text-slate-400 uppercase mb-1.5">{label}</p>
      <p className={`${isBold ? "text-lg font-black" : "text-sm font-bold text-slate-600"} leading-relaxed`} style={{ color: isBold ? COLORS.primary : "" }}>
        {content}
      </p>
    </div>
  );
}

function Vitals({ label, val }: any) {
  return (
    <div className="bg-white px-4 py-2 rounded-xl border border-slate-200 shadow-sm">
      <span className="text-[8px] font-black text-slate-400 uppercase block mb-0.5">{label}</span>
      <span className="text-xs font-black" style={{ color: COLORS.primary }}>{val}</span>
    </div>
  );
}