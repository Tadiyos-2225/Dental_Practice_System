"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, useMemo, useCallback } from "react";
import toast, { Toaster } from "react-hot-toast";
import api, { BASE_API_URL, authFetch } from "@/lib/api";
import {
  EyeIcon, PlusIcon, Trash2Icon, XIcon, SearchIcon, Loader2,
  SaveIcon, UploadCloudIcon, Edit3Icon, FileTextIcon, PillIcon,
  StethoscopeIcon, DownloadIcon, ClipboardListIcon, ActivityIcon, UsersIcon, MessageSquareIcon, Share2Icon,
  CalendarCheckIcon, UserIcon, CheckCircle2Icon, Search, ChevronLeft, PrinterIcon, DollarSign,
  FlaskConical, Syringe, Layers, UserPlus, History, Calendar, HeartPulse, ClipboardCheck, ArrowLeftRight, Clock as ClockIcon,
  Check, Smile as SmileIcon, UserCog
} from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import Odontogram, { ToothData, ToothStatus, ToothSurfaceStatus } from "@/components/DentalCharting/Odontogram";

// ================= TYPES =================
interface VitalSigns {
  bp: string;
  pulse: string;
  temp: string;
  rr: string;
  spo2: string;
  weight: string;
  height: string;
  bmi: string;
}

interface Procedure {
  name: string;
  notes?: string;
  cost?: number;
  date: string;
}

interface TreatmentPlanItem {
  plannedProcedure: string;
  estimatedCost?: number;
  priority?: string;
  serviceId?: number;
  discount?: number;
  taken?: boolean;
}

interface Service { id: number; name: string; price: number; serviceType?: "Treatment" | "Lab"; }

interface LabService {
  id: number;
  status: string;
  payment_status: string;
  testName?: string;
  result?: string;
  laboratoryName?: string;
  fileUrl?: string;
  urgency?: "Routine" | "Urgent" | "Emergency";
  baseService?: { name: string; price: number };
  discount?: number;
}

interface LabResult {
  id: number;
  testName: string;
  result: string;
  laboratoryName: string;
  fileUrl?: string;
  documents?: { filename: string; url: string }[];
  createdAt: string;
  medicalRecord?: { id: string };
  isViewedByDoctor?: boolean;
}

interface Appointment {
  id: number;
  appointmentDate: string;
  status: string;
  checkInStatus: string;
  checkInTime?: string;
  service?: { name: string };
}

interface PatientIntake {
  id: string;
  preferredName?: string;
  maritalStatus?: string;
  homePhone?: string;
  workPhone?: string;
  cellPhone?: string;
  preferredContact?: "Text" | "Call" | "Email";
  consentPromotions?: boolean;
  reasonForVisit?: "Check-up" | "Cleaning" | "Toothache" | "Other";
  referredBy?: string;
  everBeenHospitalized?: boolean;
  hospitalizationReason?: string;
  hospitalizationYear?: string;
  currentMedications?: string;
  useTobacco?: boolean;
  anyAllergies?: boolean;
  allergyDetails?: string;
  anemiaOrBleedAbnormally?: boolean;
  highBloodPressure?: boolean;
  asthma?: boolean;
  cancer?: boolean;
  diabetes?: boolean;
  epilepsy?: boolean;
  gastrointestinalDisease?: boolean;
  heartMurmur?: boolean;
  heartProblems?: boolean;
  hepatitisA_B_C?: boolean;
  aids_hiv?: boolean;
  jaundice?: boolean;
  kidneyDisease?: boolean;
  mentalIllness?: boolean;
  rheumaticFever?: boolean;
  stroke?: boolean;
  tuberculosis?: boolean;
  thyroidDisease?: boolean;
  ulcers?: boolean;
  medicalNotes?: string;
  isPregnant?: boolean;
  otherMedicalProblems?: boolean;
  otherMedicalProblemDetails?: string;
  difficultiesPastTreatment?: boolean;
  anxietyScale?: number;
  lastDentalVisit?: string;
  lastVisitTreatment?: string;
  painSensitivity?: boolean;
  jawJointProblems?: boolean;
  bleedingGums?: boolean;
  badBreath?: boolean;
  headaches?: boolean;
  grindTeeth?: boolean;
  happyWithSmile?: boolean;
  smileRating?: number;
}

interface MedicalRecord {
  id: string;
  description: string;
  prescribedMedicine: string | null;
  dosage: string | null;
  services: LabService[];
  documents: { filename: string; url: string }[];
  createdAt: string;
  doctor?: { username: string };
  toothData?: ToothData;
  chiefComplaint?: string;
  historyOfPresentIllness?: string;
  pastMedicalHistory?: string;
  pastDentalHistory?: string;
  extraOralExamination?: string;
  intraOralExamination?: string;
  medications?: { drug: string; dosage: string }[];
  vitalSigns?: VitalSigns;
  procedures?: Procedure[];
  treatmentPlan?: TreatmentPlanItem[];
}

interface Doctor {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
}

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  gender: string;
  cardNumber: string;
  status: string;
  age?: number | null;
  medicalRecords: MedicalRecord[];
  appointments?: Appointment[];
}

export default function AssignedPatientsPage() {
  const { doctorId } = useParams();
  const router = useRouter();

  // ================= STATE =================
  const [patients, setPatients] = useState<Patient[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [serviceSearch, setServiceSearch] = useState("");

  const [viewingPatient, setViewingPatient] = useState<Patient | null>(null);
  const [creatingForPatient, setCreatingForPatient] = useState<Patient | null>(null);
  const [editingRecord, setEditingRecord] = useState<MedicalRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sharingCase, setSharingCase] = useState<Patient | null>(null);
  const [shareReason, setShareReason] = useState("");
  const [isSharing, setIsSharing] = useState(false);

  const [patient, setPatient] = useState<Patient | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [intake, setIntake] = useState<PatientIntake | null>(null);
  const [labResults, setLabResults] = useState<LabResult[]>([]);
  const [renewLoading, setRenewLoading] = useState(false);
  const [showIntake, setShowIntake] = useState(false);

  // Reassign & Waiting Room state
  const [doctors, setDoctors] = useState<any[]>([]);
  const [showReassignModal, setShowReassignModal] = useState(false);
  const [selectedDoctorId, setSelectedDoctorId] = useState("");
  const [isReassigning, setIsReassigning] = useState(false);
  const [isSendingToWaiting, setIsSendingToWaiting] = useState(false);

  const [formData, setFormData] = useState({
    description: "",
    medicine: "",
    dosage: "",
    selectedServices: [] as number[],
    discounts: {} as Record<number, number>,
    files: [] as File[],
    urgency: "Routine" as "Routine" | "Urgent" | "Emergency",
    followUpDate: "",
    followUpServiceId: "",
    toothData: {} as ToothData,
    chiefComplaint: "",
    historyOfPresentIllness: "",
    pastMedicalHistory: "",
    pastDentalHistory: "",
    extraOralExamination: "",
    intraOralExamination: "",
    medications: [] as { drug: string, dosage: string }[],
    vitalSigns: { bp: "", pulse: "", temp: "", rr: "", spo2: "", weight: "", height: "", bmi: "" } as VitalSigns,
    procedures: [] as Procedure[],
    treatmentPlan: [] as TreatmentPlanItem[],
  });

  const [activeConsultSection, setActiveConsultSection] = useState<string>("diagnostic");
  const [activeConsultSubSection, setActiveConsultSubSection] = useState<"today" | "plan">("today");
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [transferDoctorId, setTransferDoctorId] = useState("");
  const [isTransferring, setIsTransferring] = useState(false);
  const [chartChecklist, setChartChecklist] = useState<string[]>([]);
  const [chartChecklistInput, setChartChecklistInput] = useState("");
  const [activeChartBookmark, setActiveChartBookmark] = useState<string | null>(null);

  const [isCertificateModalOpen, setIsCertificateModalOpen] = useState(false);
  const [certificateData, setCertificateData] = useState({
    type: "Medical Certificate" as "Medical Certificate" | "Referral" | "Prescription",
    startDate: new Date().toISOString().split("T")[0],
    endDate: new Date().toISOString().split("T")[0],
    diagnosis: "",
    recommendations: "",
    referralTo: "",
    restDays: 0,
    recordId: "",
    medications: [] as { drug: string, dosage: string }[]
  });

  const [patientLabResults, setPatientLabResults] = useState<LabResult[]>([]);
  const [patientCertificates, setPatientCertificates] = useState<any[]>([]);
  const [patientIntake, setPatientIntake] = useState<any>(null);
  // const [doctors, setDoctors] = useState<Doctor[]>([]); // This was moved up
  const [loadingLabResults, setLoadingLabResults] = useState(false);
  const [activeHistoryTab, setActiveHistoryTab] = useState<"records" | "intake" | "lab">("records");



  // ================= DATA FETCHING =================
  const fetchData = useCallback(async () => {
    try {
      const [pRes, sRes, dRes] = await Promise.all([
        authFetch(`${BASE_API_URL}/patients/assigned/${doctorId}`),
        authFetch(`${BASE_API_URL}/services`),
        authFetch(`${BASE_API_URL}/users/doctors`)
      ]);
      if (!pRes.ok || !sRes.ok || !dRes.ok) throw new Error("Sync failed");

      const pData = await pRes.json();
      setPatients(pData);
      setServices(await sRes.json());
      setDoctors(await dRes.json());

      setViewingPatient((prev) => {
        if (!prev) return null;
        return pData.find((p: Patient) => p.id === prev.id) || prev;
      });
    } catch (err: any) {
      toast.error(err.message || "Failed to load data");
    } finally {
      setLoading(false);
    }
  }, [doctorId, viewingPatient]);

  useEffect(() => { if (doctorId) fetchData(); }, [doctorId, fetchData]);

  // Fetch lab results when viewing a patient
  useEffect(() => {
    if (!viewingPatient) { setPatientLabResults([]); return; }
    setLoadingLabResults(true);
    authFetch(`${BASE_API_URL}/lab/patient/${viewingPatient.id}`)
      .then(r => r.json())
      .then(d => {
        const results = Array.isArray(d) ? d : [];
        setPatientLabResults(results);

        // Automatically acknowledge unviewed results
        results.forEach((lab: any) => {
          if (!lab.isViewedByDoctor) {
            authFetch(`${BASE_API_URL}/lab/mark-viewed/${lab.id}`, { method: 'PATCH' });
          }
        });
      })
      .catch(() => { })
      .finally(() => setLoadingLabResults(false));
    // Fetch certificates
    authFetch(`${BASE_API_URL}/certificates/patient/${viewingPatient.id}`)
      .then(r => r.json())
      .then(d => setPatientCertificates(Array.isArray(d) ? d : []))
      .catch(() => { });

    // Fetch intake
    authFetch(`${BASE_API_URL}/intake/patient/${viewingPatient.id}`)
      .then(r => r.json())
      .then(d => setPatientIntake(d.id ? d : null))
      .catch(() => setPatientIntake(null));
  }, [viewingPatient?.id]);

  // ================= HANDLERS =================
  const resetForm = () => {
    setFormData({
      description: "", medicine: "", dosage: "", selectedServices: [],
      discounts: {},
      files: [], urgency: "Routine", followUpDate: "", followUpServiceId: "",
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
    });
    setEditingRecord(null);
    setChartChecklist([]);
  };

  const resetCertificateForm = () => {
    setCertificateData({
      type: "Medical Certificate",
      startDate: new Date().toISOString().split("T")[0],
      endDate: new Date().toISOString().split("T")[0],
      diagnosis: "",
      recommendations: "",
      referralTo: "",
      restDays: 0,
      recordId: "",
      medications: [] as { drug: string, dosage: string }[]
    });
    setIsCertificateModalOpen(false);
  };

  const handleTransfer = async () => {
    if (!viewingPatient || !transferDoctorId) return;
    setIsTransferring(true);
    try {
      const res = await authFetch(`${BASE_API_URL}/patients/transfer/${viewingPatient.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ assignedDoctorId: transferDoctorId })
      });

      if (!res.ok) throw new Error("Transfer failed");

      toast.success("Patient transferred successfully");
      setIsTransferModalOpen(false);
      setViewingPatient(null);
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setIsTransferring(false);
    }
  };

  const handleCreateCertificate = async (patient: Patient, recordId?: string) => {
    try {
      const res = await authFetch(`${BASE_API_URL}/certificates`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}`
        },
        body: JSON.stringify({
          ...certificateData,
          patientId: patient.id,
          doctorId,
          recordId
        })
      });
      if (!res.ok) throw new Error("Failed to generate certificate");
      toast.success("Certificate generated successfully");
      resetCertificateForm();
    } catch (err: any) {
      toast.error(err.message);
    }
  };

  const handlePrintCertificate = (cert: any, patient: Patient) => {
    const printWindow = window.open("", "_blank", "width=800,height=900");
    if (!printWindow) return;

    const medicationsHtml = cert.medications?.length > 0
      ? `
        <div class="section-block">
          <div class="block-label">Prescribed Medications:</div>
          <table class="med-table">
            <thead>
              <tr>
                <th style="text-align: left;">S.No</th>
                <th style="text-align: left;">Medicine / Drug</th>
                <th style="text-align: left;">Dosage Instructions</th>
              </tr>
            </thead>
            <tbody>
              ${cert.medications.map((m: any, i: number) => `
                <tr>
                  <td>${i + 1}</td>
                  <td style="font-weight: 700;">${m.drug}</td>
                  <td>${m.dosage}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : '';

    const content = `
      <html>
        <head>
          <title>${cert.type} - ${patient.firstName} ${patient.lastName}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap');
            body {
              font-family: 'Inter', sans-serif;
              padding: 40px;
              line-height: 1.6;
              color: #1a202c;
              max-width: 800px;
              margin: auto;
            }
            .header { text-align: center; border-bottom: 3px solid #A6192E; padding-bottom: 25px; margin-bottom: 40px; }
            .header-content { display: flex; align-items: center; justify-content: center; gap: 20px; margin-bottom: 15px; }
            .logo-placeholder { height: 80px; width: auto; object-fit: contain; }
            .clinic-name-am { font-size: 28px; font-weight: 900; color: #1a1a1a; margin-bottom: 4px; }
            .clinic-name-en { font-size: 22px; font-weight: 700; color: #1a1a1a; margin-bottom: 4px; }
            .contact-info { font-size: 11px; font-weight: 600; color: #4a5568; line-height: 1.4; }

            .certificate-title {
              text-align: center;
              font-size: 32px;
              font-weight: 900;
              margin: 30px 0;
              text-transform: uppercase;
              letter-spacing: 3px;
              color: #A6192E;
            }

            .meta-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 25px;
              margin-bottom: 40px;
              padding: 20px;
              background: #f7fafc;
              border-radius: 15px;
              border: 1px solid #e2e8f0;
            }

            .field-row { display: flex; gap: 10px; font-size: 14px; }
            .label { font-weight: 800; color: #718096; text-transform: uppercase; font-size: 11px; width: 120px; flex-shrink: 0; }
            .value { font-weight: 700; color: #2d3748; }

            .section-block { margin-bottom: 35px; }
            .block-label { font-weight: 900; text-transform: uppercase; font-size: 11px; color: #718096; margin-bottom: 12px; letter-spacing: 1px; }
            .block-content {
              padding: 18px;
              border-left: 5px solid #A6192E;
              background: #fff;
              font-weight: 600;
              font-size: 15px;
              box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
              border-radius: 0 8px 8px 0;
              min-height: 80px;
              border: 1px solid #e2e8f0;
              border-left-width: 5px;
            }

            .med-table { width: 100%; border-collapse: collapse; margin-top: 10px; }
            .med-table th, .med-table td { padding: 12px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
            .med-table th { color: #718096; text-transform: uppercase; font-size: 10px; font-weight: 900; }

            .footer {
              margin-top: 80px;
              display: flex;
              justify-content: space-between;
              align-items: flex-end;
            }
            .sig-block { text-align: center; }
            .signature-line { border-top: 2px solid #2d3748; width: 220px; margin-bottom: 8px; }
            .sig-label { font-size: 11px; font-weight: 900; text-transform: uppercase; color: #718096; }

            @media print {
              body { padding: 0; }
              .no-print { display: none !important; }
              .header { border-bottom-color: #000; }
              .block-content { border-left-color: #000; box-shadow: none; background: #fff !important; -webkit-print-color-adjust: exact; }
              .meta-grid { background: #fff !important; border: 1px solid #eee; -webkit-print-color-adjust: exact; }
              .certificate-title { color: #000; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="header-content">
              <!-- Replace src with the actual logo path once attached -->
              <img src="/logo.png" alt="Seben Dental Logo" class="logo-placeholder" />
              <div>
                <div class="clinic-name-am">ሰበን ልዩ የጥርስ ሕክምና</div>
                <div class="clinic-name-en" style="color: #A6192E;">Seben Speciality Dental Clinic</div>
              </div>
            </div>
            <div class="contact-info">
              Phone: 09 11 24 87 02 / 09 21 20 21 22 | Location: 22 roundabout town, Square mall 5th floor
            </div>
          </div>

          <div class="certificate-title" style="color: #A6192E;">${cert.type}</div>

          <div class="meta-grid">
            <div class="field-row"><span class="label">Patient:</span> <span class="value">${patient.firstName} ${patient.lastName}</span></div>
            <div class="field-row"><span class="label">Date:</span> <span class="value">${new Date().toLocaleDateString(undefined, { dateStyle: 'long' })}</span></div>
            <div class="field-row"><span class="label">Card No:</span> <span class="value">${patient.cardNumber || 'N/A'}</span></div>
            <div class="field-row"><span class="label">Age/Sex:</span> <span class="value">${[patient.age ? patient.age + " Yrs" : null, patient.gender].filter(Boolean).join(" / ") || "N/A"}</span></div>
          </div>

          ${cert.type !== 'Prescription' ? `
          <div class="section-block">
            <div class="block-label">Clinical Diagnosis / Findings</div>
            <div class="block-content">${cert.diagnosis || 'No specific findings recorded.'}</div>
          </div>
          ` : ``}

          ${cert.type !== 'Prescription' ? `
          <div class="section-block">
            <div class="block-label">Doctor's Recommendations / Summary</div>
            <div class="block-content">${cert.recommendations || 'Patient advised for regular follow-up.'}</div>
          </div>
          ` : ``}

          ${medicationsHtml}



          ${cert.type === 'Referral' ? `
          <div class="section-block">
            <div class="block-label">Referred To</div>
            <div class="block-content">Facility/Specialist: <strong>${cert.referralTo || 'Not specified'}</strong></div>
          </div>
          ` : ''}

          <div class="footer">
            <div class="sig-block">
              <div class="signature-line"></div>
              <div class="sig-label">Clinic Stamp</div>
            </div>
            <div class="sig-block">
              <p style="margin-bottom: 20px; font-weight: 700; font-size: 14px;">${doctors.find(d => d.id === doctorId)?.username || 'Attending Physician'}</p>
              <div class="signature-line"></div>
              <div class="sig-label">Medical Officer Signature</div>
            </div>
          </div>

          <div class="no-print" style="position: fixed; bottom: 30px; right: 30px; display: flex; gap: 10px;">
             <button onclick="window.print()" style="padding: 15px 30px; background: #A6192E; color: white; border: none; font-weight: 900; border-radius: 12px; cursor: pointer; box-shadow: 0 10px 15px -3px rgba(166, 25, 46, 0.4);">PRINT DOCUMENT</button>
             <button onclick="window.close()" style="padding: 15px 30px; background: #e2e8f0; color: #4a5568; border: none; font-weight: 900; border-radius: 12px; cursor: pointer;">CLOSE</button>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
  };

  const handleEditInit = (record: MedicalRecord, patient: Patient) => {
    setEditingRecord(record);
    setCreatingForPatient(patient);
    setFormData({
      description: record.description || "",
      medicine: record.prescribedMedicine || "",
      dosage: record.dosage || "",
      selectedServices: record.services?.map(s => s.id) || [],
      discounts: record.services?.reduce((acc, s) => {
        if (s.discount) acc[s.id] = s.discount;
        return acc;
      }, {} as Record<number, number>) || {},
      files: [],
      urgency: record.services?.find(s => s.urgency)?.urgency || "Routine",
      followUpDate: "",
      followUpServiceId: "",
      toothData: record.toothData || {},
      chiefComplaint: record.chiefComplaint || "",
      historyOfPresentIllness: record.historyOfPresentIllness || "",
      pastMedicalHistory: record.pastMedicalHistory || "",
      pastDentalHistory: record.pastDentalHistory || "",
      extraOralExamination: record.extraOralExamination || "",
      intraOralExamination: record.intraOralExamination || "",
      medications: record.medications || [],
      vitalSigns: record.vitalSigns || { bp: "", pulse: "", temp: "", rr: "", spo2: "", weight: "", height: "", bmi: "" },
      procedures: record.procedures || [],
      treatmentPlan: record.treatmentPlan || [],
    });
  };

  const handleDeleteRecord = (recordId: string) => {
    toast((t) => (
      <div className="flex flex-col gap-2 p-2">
        <p className="text-sm font-bold text-brand-dark">🗑️ Delete this medical record?</p>
        <p className="text-xs text-gray-500">This action cannot be undone.</p>
        <div className="flex justify-end gap-2 mt-2">
          <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
          <button
            onClick={async () => {
              toast.dismiss(t.id);
              try {
                const res = await authFetch(`${BASE_API_URL}/record/${recordId}`, { method: "DELETE" });
                if (!res.ok) throw new Error("Delete failed");
                toast.success("Record removed successfully");
                setViewingPatient(prev => prev ? {
                  ...prev,
                  medicalRecords: prev.medicalRecords.filter(r => r.id !== recordId)
                } : null);
                fetchData();
              } catch (err: any) { toast.error(err.message); }
            }}
            className="px-3 py-1.5 text-xs font-bold bg-brand-red text-white rounded-lg hover:bg-opacity-90 transition-all shadow-lg shadow-brand-red/10"
          >
            Delete
          </button>
        </div>
      </div>
    ), { duration: 5000 });
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const data = new FormData();
      data.append("patientId", creatingForPatient!.id);
      data.append("doctorId", doctorId as string);
      data.append("description", formData.description);
      data.append("prescribedMedicine", formData.medicine);
      data.append("dosage", formData.dosage);
      data.append("serviceIds", JSON.stringify(formData.selectedServices));
      data.append("discounts", JSON.stringify(formData.discounts));
      data.append("urgency", formData.urgency);
      data.append("followUpDate", formData.followUpDate);
      // follow-up appointments do not require a service
      data.append("chiefComplaint", formData.chiefComplaint);
      data.append("historyOfPresentIllness", formData.historyOfPresentIllness);
      data.append("pastMedicalHistory", formData.pastMedicalHistory);
      data.append("pastDentalHistory", formData.pastDentalHistory);
      data.append("extraOralExamination", formData.extraOralExamination);
      data.append("intraOralExamination", formData.intraOralExamination);
      data.append("vitalSigns", JSON.stringify(formData.vitalSigns));
      data.append("procedures", JSON.stringify(formData.procedures));
      data.append("treatmentPlan", JSON.stringify(formData.treatmentPlan));
      data.append("toothData", JSON.stringify(formData.toothData));
      data.append("medications", JSON.stringify(formData.medications));
      formData.files.forEach(f => data.append("files", f));

      const method = editingRecord ? "PUT" : "POST";
      const url = editingRecord ? `${BASE_API_URL}/record/${editingRecord.id}` : `${BASE_API_URL}/record`;

      const token = localStorage.getItem("token");
      const res = await authFetch(url, {
        method,
        body: data
      });
      if (!res.ok) throw new Error("Operation failed");

      toast.success(editingRecord ? "Entry updated" : "Entry created");
      setCreatingForPatient(null);
      resetForm();
      fetchData();
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePrint = useCallback(async (record: MedicalRecord, patient: Patient) => {
    const input = document.getElementById(`record-content-${record.id}`);
    if (!input) {
      toast.error("Could not find record content to print.");
      return;
    }

    const canvas = await html2canvas(input, { scale: 2 });
    const img = canvas.toDataURL("image/png");
    const pdf = new jsPDF("p", "mm", "a4");
    const imgProps = pdf.getImageProperties(img);
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgHeight = (imgProps.height * pdfWidth) / imgProps.width;
    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(img, "PNG", 0, position, pdfWidth, imgHeight);
    heightLeft -= pdfHeight;

    while (heightLeft >= 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(img, "PNG", 0, position, pdfWidth, imgHeight);
      heightLeft -= pdfHeight;
    }
    pdf.save(`Patient_${patient?.cardNumber || patient?.id}.pdf`);
  }, []);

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
    if (!selectedDoctorId || !viewingPatient) return toast.error("Please select a doctor and patient");
    setIsReassigning(true);
    try {
      const res = await authFetch(`${BASE_API_URL}/patients/transfer/${viewingPatient.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ assignedDoctorId: selectedDoctorId }),
      });
      if (!res.ok) throw new Error("Reassignment failed");
      const data = await res.json();
      setViewingPatient(prev => prev ? { ...prev, assignedDoctor: data.doctor } : prev);
      toast.success("Doctor reassigned successfully");
      setShowReassignModal(false);
      fetchData(); // Refresh the main patient list
    } catch (e: any) {
      toast.error(e.message || "Failed to reassign doctor");
    } finally {
      setIsReassigning(false);
    }
  };

  /* ── Send to Waiting Room ── */
  const handleSendToWaiting = async () => {
    if (!viewingPatient) return;
    setIsSendingToWaiting(true);
    try {
      // 1. Check if patient has a pending appointment for today
      const today = new Date().toISOString().split('T')[0];
      const resAppt = await authFetch(`${BASE_API_URL}/appointments/patient/${viewingPatient.id}`);
      const appointments: Appointment[] = resAppt.ok ? await resAppt.json() : [];

      const todayAppt = appointments.find(a =>
        a.appointmentDate.startsWith(today) &&
        ["Pending", "Scheduled"].includes(a.status || "")
      );

      if (todayAppt) {
        // Update existing appointment status
        const res = await authFetch(`${BASE_API_URL}/appointments/${todayAppt.id}/check-in`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "Waiting" }),
        });
        if (!res.ok) throw new Error("Check-in failed");
        toast.success("Patient sent to waiting room (updated today's appointment)");
      } else {
        // Create walk-in appointment
        const res = await authFetch(`${BASE_API_URL}/appointments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            patientId: viewingPatient.id,
            appointmentDate: new Date().toISOString(),
            status: "Pending",
            checkInStatus: "Waiting",
            notes: "Walk-in patient from profile page",
          }),
        });
        if (!res.ok) throw new Error("Creation failed");
        toast.success("Patient sent to waiting room (created walk-in)");
      }

      // Refresh local appointments list if needed
      const updatedRes = await authFetch(`${BASE_API_URL}/patients/${viewingPatient.id}`);
      if (updatedRes.ok) {
        const data = await updatedRes.json();
        setViewingPatient((prev) => (prev ? data : null));
      }

    } catch (e: any) {
      toast.error(e.message || "Failed to send to waiting room");
    } finally {
      setIsSendingToWaiting(false);
    }
  };

  const handleConsultInit = useCallback(async (patient: Patient) => {
    setCreatingForPatient(patient);
    const today = new Date().toISOString().split("T")[0];
    const appt = patient.appointments?.find(a =>
      a.appointmentDate.startsWith(today) &&
      (a.checkInStatus === "Waiting" || a.checkInStatus === "Scheduled")
    );
    if (appt) {
      try {
        await api.patch(`/appointments/check-in/${appt.id}`, { status: "In-Progress" });
        fetchData();
      } catch (err) {
        toast.error("Failed to update status");
      }
    }
  }, [fetchData]);

  useEffect(() => {
    if (patients.length > 0) {
      const urlParams = new URLSearchParams(window.location.search);
      const consultPatientId = urlParams.get("consult");
      if (consultPatientId) {
        const patient = patients.find(p => p.id === consultPatientId);
        if (patient) {
          handleConsultInit(patient);
          const newUrl = window.location.pathname;
          window.history.replaceState({}, '', newUrl);
        }
      }
    }
  }, [patients, handleConsultInit]);

  const handleShareCase = async () => {
    if (!sharingCase || !shareReason.trim()) return;
    try {
      setIsSharing(true);
      await api.post("/case-reviews/share", {
        patientId: sharingCase.id,
        reason: shareReason
      });
      toast.success("Case shared with colleagues!");
      setShareReason("");
    } catch (err) {
      toast.error("Failed to share case");
    } finally {
      setIsSharing(false);
    }
  };


  const handlePrintRecord = (record: MedicalRecord, patient: Patient) => {
    const printWindow = window.open("", "_blank", "width=900,height=800");
    if (!printWindow) return;

    const baseUrl = BASE_API_URL.replace("/api", "").replace(/\/$/, "");

    const vitalsHtml = record.vitalSigns && Object.values(record.vitalSigns).some(v => v)
      ? `
        <div class="section">
          <p class="section-title">Physical Baseline / Vital Signs</p>
          <div class="vitals-grid">
            ${[
        { label: 'Blood Pressure', value: record.vitalSigns?.bp, unit: 'mmHg' },
        { label: 'Pulse Rate', value: record.vitalSigns?.pulse, unit: 'bpm' },
        { label: 'Temperature', value: record.vitalSigns?.temp, unit: '°C' },
        { label: 'SpO2', value: record.vitalSigns?.spo2, unit: '%' },
        { label: 'Weight', value: record.vitalSigns?.weight, unit: 'kg' },
        { label: 'BMI', value: record.vitalSigns?.bmi, unit: '' },
      ].filter(v => v.value).map(v => `
              <div class="vital-item">
                <label>${v.label}</label>
                <span>${v.value} ${v.unit}</span>
              </div>
            `).join('')}
          </div>
        </div>
      ` : "";

    const proceduresHtml = (record.procedures ?? []).length > 0
      ? `
        <div class="section">
          <p class="section-title">Clinical Procedures Performed</p>
          <table class="services-table">
            <thead>
              <tr>
                <th>Procedure Name</th>
                <th>Notes / Details</th>
                <th>Cost</th>
              </tr>
            </thead>
            <tbody>
              ${(record.procedures ?? []).map(p => `
                <tr>
                  <td>${p.name}</td>
                  <td>${p.notes || "N/A"}</td>
                  <td>${p.cost ? `$${p.cost.toFixed(2)}` : "N/A"}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : "";

    const treatmentPlanHtml = (record.treatmentPlan ?? []).length > 0
      ? `
        <div class="section">
          <p class="section-title">Recommended Future Treatment Plan</p>
          <table class="services-table">
            <thead>
              <tr>
                <th>Planned Intervention</th>
                <th>Priority</th>
                <th>Estimated Cost</th>
                <th>Discount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${(record.treatmentPlan ?? []).map(item => `
                <tr>
                  <td>${item.plannedProcedure}</td>
                  <td>${item.priority || "Medium"}</td>
                  <td>${item.estimatedCost ? `$${item.estimatedCost.toFixed(2)}` : "N/A"}</td>
                  <td>${item.discount ? `$${Number(item.discount).toFixed(2)}` : "$0.00"}</td>
                  <td>${item.taken ? "Taken" : "Not Taken"}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : "";

    const servicesHtml = record.services?.length > 0
      ? `
        <div class="section">
          <p class="section-title">Lab Services & Diagnostics</p>
          <table class="services-table">
            <thead>
              <tr>
                <th>Service/Test Name</th>
                <th>Status</th>
                <th>Result Notes</th>
              </tr>
            </thead>
            <tbody>
              ${record.services.map(s => `
                <tr>
                  <td>${s.baseService?.name || "N/A"}</td>
                  <td>${s.status}</td>
                  <td>${s.result || "Pending"}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : "";

    const toothNumbers = {
      upper: [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28],
      lower: [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38]
    };

    const statusColors: any = {
      Healthy: '#ffffff',
      Decay: '#ef4444',
      Filled: '#60a5fa',
      Extracted: '#1f2937',
      Crown: '#fbbf24',
      RootCanal: '#8b5cf6',
      Sealant: '#10b981',
      Missing: '#f3f4f6'
    };

    const getDominantStatus = (toothStatus: ToothSurfaceStatus | string | undefined): ToothStatus => {
      if (!toothStatus) return 'Healthy';
      if (typeof toothStatus === 'string') return toothStatus as ToothStatus;
      const statuses = Object.values(toothStatus).filter(s => s && s !== 'Healthy');
      return (statuses[0] as ToothStatus) || 'Healthy';
    };

    const dentalChartHtml = record.toothData && Object.keys(record.toothData).length > 0
      ? `
        <div class="section">
          <p class="section-title">Visual Dental Charting</p>
          <div class="dental-chart-container">
            <div class="chart-legend">
              ${Object.entries(statusColors).map(([status, color]) => `
                <div class="legend-item">
                  <div class="legend-color" style="background: ${color}; border: 1px solid #e2e8f0;"></div>
                  <span>${status}</span>
                </div>
              `).join('')}
            </div>

              <div class="chart-row">
                 ${toothNumbers.upper.map(num => `
                   <div class="tooth-box" style="background: ${statusColors[getDominantStatus(record.toothData?.[num])]};">
                     ${num}
                   </div>
                 `).join('')}
              </div>
              <div class="chart-divider"></div>
              <div class="chart-row">
                 ${toothNumbers.lower.map(num => `
                   <div class="tooth-box" style="background: ${statusColors[getDominantStatus(record.toothData?.[num])]};">
                     ${num}
                   </div>
                 `).join('')}
              </div>
            </div>

            <div class="findings-summary">
               <p style="font-size: 11px; font-weight: 800; text-transform: uppercase; color: #64748b; margin-bottom: 8px;">Pathology Summary:</p>
               <div style="font-size: 13px; font-weight: 600;">
                 ${(record.toothData ? Object.entries(record.toothData) : []).filter(([_, status]) => getDominantStatus(status) !== 'Healthy').map(([num, status]) => {
        const dom = getDominantStatus(status);
        const surfaceDetails = (typeof status === 'object')
          ? Object.entries(status).filter(([surf, s]) => s !== 'Healthy').map(([surf, s]) => `${surf}: ${s}`).join(', ')
          : dom;
        return `
                      <span style="display: inline-block; background: #f1f5f9; padding: 4px 10px; border-radius: 6px; margin: 0 5px 5px 0;">
                        Tooth ${num}: <strong style="color: ${statusColors[dom] || '#1a1a1a'}">${surfaceDetails}</strong>
                      </span>
                    `;
      }).join('') || "No significant pathology recorded."}
               </div>
            </div>
          </div>
      ` : "";

    const documentsHtml = (record.documents && record.documents.length > 0)
      ? `
        <div class="section">
          <p class="section-title">Attached Visual Diagnostics</p>
          <div class="image-grid">
            ${record.documents.filter(d => d.url.match(/\.(jpg|jpeg|png|gif)$/i)).map(doc => `
              <div class="image-container">
                <img src="${baseUrl}${doc.url}" crossorigin="anonymous" />
                <p class="image-caption">${doc.filename}</p>
              </div>
            `).join('')}
          </div>
        </div>
      ` : "";

    const content = `
      <html>
        <head>
          <title>Clinical Record - ${patient.firstName} ${patient.lastName}</title>
          <style>
            body { font-family: 'Inter', -apple-system, sans-serif; padding: 40px; color: #1a1a1a; line-height: 1.5; }
            .header { text-align: center; border-bottom: 3px solid #ed2127; padding-bottom: 25px; margin-bottom: 40px; }
            .clinic-name-am { font-size: 28px; font-weight: 900; color: #1a1a1a; margin-bottom: 4px; }
            .clinic-name-en { font-size: 22px; font-weight: 700; color: #4b5563; margin-bottom: 12px; }
            .contact-info { font-size: 11px; font-weight: 600; color: #6b7280; line-height: 1.4; }

            .badge { background: #ed2127; color: white; padding: 6px 16px; border-radius: 4px; font-weight: 800; font-size: 12px; text-transform: uppercase; margin: 20px auto; display: table; }
            h1 { margin: 0; font-size: 28px; font-weight: 900; color: #111; letter-spacing: -0.5px; }
            .record-meta { display: flex; justify-content: space-between; margin-bottom: 30px; border-top: 1px solid #eee; pt-15px; }
            .record-meta p { margin: 2px 0; font-size: 13px; font-weight: 600; color: #6b7280; }
            .patient-info { margin-bottom: 30px; display: grid; grid-template-columns: 1fr 1fr; gap: 30px; background: #f8fafc; padding: 25px; border-radius: 12px; border: 1px solid #e2e8f0; }
            .info-item label { display: block; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #94a3b8; margin-bottom: 4px; letter-spacing: 0.5px; }
            .info-item span { display: block; font-size: 16px; font-weight: 800; color: #1e293b; }
            .section { margin-bottom: 35px; }
            .section-title { font-size: 11px; font-weight: 900; text-transform: uppercase; letter-spacing: 1px; color: #ef4444; margin-bottom: 12px; border-left: 4px solid #ef4444; padding-left: 10px; }
            .findings { font-size: 15px; color: #334155; white-space: pre-wrap; background: #fff; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; box-shadow: 0 1px 2px rgba(0,0,0,0.05); }
            .prescription { background: #fff1f2; border: 1px solid #fecdd3; padding: 25px; border-radius: 16px; position: relative; overflow: hidden; }
            .prescription::before { content: "Rx"; position: absolute; top: -10px; right: 10px; font-size: 80px; font-weight: 900; color: rgba(225, 29, 72, 0.05); }
            .med-name { font-size: 20px; font-weight: 900; color: #9f1239; margin-bottom: 5px; }
            .med-dosage { font-weight: 700; color: #e11d48; font-size: 15px; }
            .services-table { width: 100%; border-collapse: collapse; margin-top: 10px; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; }
            .services-table th { background: #f1f5f9; padding: 12px 15px; text-align: left; font-size: 11px; font-weight: 800; color: #64748b; text-transform: uppercase; border-bottom: 2px solid #e2e8f0; }
            .services-table td { padding: 12px 15px; border-bottom: 1px solid #f1f5f9; font-size: 14px; color: #334155; font-weight: 600; }
            .image-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 20px; }
            .image-container { border: 1px solid #e2e8f0; padding: 10px; border-radius: 12px; background: #fbfbfc; text-align: center; }
            .image-container img { max-width: 100%; border-radius: 8px; max-height: 250px; object-fit: contain; }
            .image-caption { font-size: 11px; font-weight: 700; color: #64748b; margin-top: 8px; }
            .footer { margin-top: 60px; border-top: 2px dotted #e2e8f0; padding-top: 30px; font-size: 12px; color: #94a3b8; text-align: center; }
            .sig-block { display: flex; justify-content: space-between; margin-top: 60px; margin-bottom: 40px; }
            .sig-line { width: 220px; border-top: 1px solid #000; padding-top: 5px; text-align: center; font-size: 11px; font-weight: 700; }
            .vitals-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; background: #fff; border: 1px solid #e2e8f0; padding: 20px; border-radius: 12px; }
            .vital-item label { display: block; font-size: 9px; font-weight: 800; text-transform: uppercase; color: #94a3b8; margin-bottom: 2px; }
            .vital-item span { font-size: 14px; font-weight: 800; color: #1e293b; }

            .dental-chart-container { background: #fff; border: 1px solid #e2e8f0; padding: 25px; border-radius: 16px; margin-top: 10px; }
            .chart-legend { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 25px; justify-content: center; }
            .legend-item { display: flex; items-center gap: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase; color: #64748b; }
            .legend-color { width: 14px; h: 14px; border-radius: 3px; }
            .chart-grid { display: flex; flex-direction: column; items-center gap: 4px; margin-bottom: 25px; }
            .chart-row { display: flex; gap: 4px; justify-content: center; }
            .tooth-box { width: 32px; height: 38px; border: 1px solid #e2e8f0; border-radius: 4px; display: flex; items-center justify-center; font-size: 11px; font-weight: 900; color: #1e293b; }
            .chart-divider { width: 80%; h: 2px; background: #e2e8f0; margin: 8px auto; }
            .findings-summary { mt-20px; border-top: 1px dashed #e2e8f0; pt-15px; }

            @media print { .no-print { display: none; } .patient-info { background: #f8fafc !important; -webkit-print-color-adjust: exact; } .prescription { background: #fff1f2 !important; -webkit-print-color-adjust: exact; } .dental-chart-container { background: #fff !important; -webkit-print-color-adjust: exact; } }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="clinic-name-am">ሰበን ልዩ የጥርስ ሕክምና</div>
            <div class="clinic-name-en">Seben Speciality Dental Clinic</div>
            <div class="contact-info">
              Phone: 09 11 24 87 02 / 09 21 20 21 22<br/>
              Location: 22 roundabout town, Square mall 5th floor
            </div>
          </div>

          <div class="badge">Clinical Case Record</div>

          <div class="record-meta">
            <p>Reference: #${record.id.slice(0, 8).toUpperCase()}</p>
            <p>Issued: ${new Date(record.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })}</p>
          </div>

          <div class="patient-info">
            <div class="info-item">
              <label>Patient Full Name</label>
              <span>${patient.firstName} ${patient.lastName}</span>
            </div>
            <div class="info-item">
              <label>Health Card Identifier</label>
              <span>${patient.cardNumber}</span>
            </div>
          </div>

          <div class="section">
            <p class="section-title">Clinical Findings & Diagnostic Notes</p>
            <div class="findings">
              ${record.chiefComplaint ? `<p><strong>Chief Complaint:</strong> ${record.chiefComplaint}</p>` : ""}
              ${record.historyOfPresentIllness ? `<p><strong>HPI:</strong> ${record.historyOfPresentIllness}</p>` : ""}
              ${record.pastMedicalHistory ? `<p><strong>Past Medical History:</strong> ${record.pastMedicalHistory}</p>` : ""}
              ${record.pastDentalHistory ? `<p><strong>Past Dental History:</strong> ${record.pastDentalHistory}</p>` : ""}
              ${record.extraOralExamination ? `<p><strong>Extra-Oral Exam:</strong> ${record.extraOralExamination}</p>` : ""}
              ${record.intraOralExamination ? `<p><strong>Intra-Oral Exam:</strong> ${record.intraOralExamination}</p>` : ""}
              <div style="margin-top: 15px; pt-15px; border-top: 1px solid #eee;">
                <p><strong>Final Diagnosis:</strong></p>
                ${record.description}
              </div>
            </div>
          </div>

          ${vitalsHtml}
          ${dentalChartHtml}
          ${proceduresHtml}
          ${treatmentPlanHtml}

          ${((record.medications && record.medications.length > 0) || record.prescribedMedicine || record.dosage) ? `
            <div class="section">
              <p class="section-title">Pharmacotherapy & Prescription</p>
              <div class="prescription">
                ${(record.prescribedMedicine || record.dosage) && !record.medications?.length ? `
                  <div class="med-name">${record.prescribedMedicine || "N/A"}</div>
                  <div class="med-dosage">Instruction: ${record.dosage || "N/A"}</div>
                ` : ""}
                ${record.medications?.map(m => `
                  <div style="margin-bottom: 15px; border-bottom: 1px solid rgba(225, 29, 72, 0.1); padding-bottom: 10px;">
                    <div class="med-name">${m.drug}</div>
                    <div class="med-dosage">Instruction: ${m.dosage}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ""}

          ${servicesHtml}
          ${documentsHtml}

          <div class="sig-block">
            <div class="sig-line">Doctor / Provider Signature</div>
            <div class="sig-line">Patient / Representative Signature</div>
          </div>

          <div class="footer">
            <p>This document is a formal clinical record generated by the Dental Practice Management System.</p>
            <p style="margin-top: 5px;">Authored by: Dr. ${record.doctor?.username || 'Attending Physician'}</p>
            <button onclick="window.print()" class="no-print" style="margin-top: 30px; padding: 12px 30px; background: #ed2127; color: white; border: none; border-radius: 8px; cursor: pointer; font-weight: 800; text-transform: uppercase; font-size: 13px; box-shadow: 0 4px 12px rgba(237,33,39,0.3);">Download / Print Record</button>
          </div>
        </body>
      </html>
    `;

    printWindow.document.write(content);
    printWindow.document.close();
  };

  const filteredPatients = useMemo(() => {
    return Array.isArray(patients)
      ? patients.filter(p =>
        `${p.firstName} ${p.lastName} ${p.cardNumber}`.toLowerCase().includes(searchTerm.toLowerCase())
      )
      : [];
  }, [patients, searchTerm]);

  const filteredServices = useMemo(() => {
    return Array.isArray(services)
      ? services.filter(s => s.name.toLowerCase().includes(serviceSearch.toLowerCase()))
      : [];
  }, [services, serviceSearch]);

  /* handleSaveIntake and resetIntakeForm removed - intake form is now managed on the registration page */

  if (loading) return (
    <div className="flex flex-col h-screen bg-gray-50 items-center justify-center gap-6">
      <Loader2 className="animate-spin h-12 w-12 text-red" />
      <p className="text-gray-400 font-bold tracking-widest uppercase text-xs">Loading Physician Roster...</p>
    </div>
  );

  const ActionBtn = ({ label, icon, onClick, bg, disabled = false }: { label: string; icon: React.ReactNode; onClick: () => void; bg: string; disabled?: boolean }) => (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`px-5 py-3 ${bg} text-white rounded-xl transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-sm hover:opacity-90 shadow-black/10 disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {icon} {label}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 p-6 lg:p-10">
      {/* Share Case Modal */}
      {sharingCase && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-2xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-brand-blue/5">
              <div>
                <h3 className="text-xl font-black text-brand-dark">Share Case for Review</h3>
                <p className="text-sm font-bold text-gray-400">Request group consultation for {sharingCase.firstName}</p>
              </div>
              <button type="button" onClick={() => setSharingCase(null)} className="p-3 hover:bg-white rounded-2xl transition-all shadow-sm"><XIcon size={20} /></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Reason for Sharing</label>
                <textarea
                  className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl min-h-[150px] text-sm font-bold focus:bg-white focus:ring-4 focus:ring-brand-blue/10 focus:border-brand-blue outline-none transition-all placeholder:text-gray-300"
                  placeholder="e.g., Requesting a second opinion on the proposed orthodontic treatment plan due to complex bone structure..."
                  value={shareReason || ""}
                  onChange={(e) => setShareReason(e.target.value)}
                />
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setSharingCase(null)}
                  className="flex-1 py-4 px-6 bg-gray-100 text-gray-600 rounded-2xl font-black text-sm hover:bg-gray-200 transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  onClick={handleShareCase}
                  disabled={isSharing || !shareReason.trim()}
                  className="flex-[2] py-4 px-6 bg-brand-blue text-white rounded-2xl font-black text-sm hover:bg-opacity-90 shadow-xl shadow-brand-blue/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSharing ? <Loader2 className="animate-spin" size={20} /> : <Share2Icon size={20} />} Share with Group
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reassign Doctor Modal */}
      {showReassignModal && viewingPatient && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4">
          <div className="bg-white rounded-[32px] w-full max-w-xl overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-300">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50">
              <div>
                <h3 className="text-xl font-black text-gray-900">Reassign Doctor</h3>
                <p className="text-sm font-bold text-gray-400">Reassign {viewingPatient.firstName} {viewingPatient.lastName} to another doctor.</p>
              </div>
              <button type="button" onClick={() => setShowReassignModal(false)} className="p-3 hover:bg-white rounded-2xl transition-all shadow-sm"><XIcon size={20} /></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-2">
                <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Select New Doctor</label>
                <select
                  className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl text-sm font-bold focus:bg-white focus:ring-4 focus:ring-brand-blue/10 focus:border-brand-blue outline-none transition-all"
                  value={selectedDoctorId}
                  onChange={(e) => setSelectedDoctorId(e.target.value)}
                >
                  <option value="">Select a doctor</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.firstName} {doc.lastName} ({doc.username})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-4">
                <button
                  onClick={() => setShowReassignModal(false)}
                  className="flex-1 py-4 px-6 bg-gray-100 text-gray-600 rounded-2xl font-black text-sm hover:bg-gray-200 transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReassign}
                  disabled={isReassigning || !selectedDoctorId}
                  className="flex-[2] py-4 px-6 bg-brand-blue text-white rounded-2xl font-black text-sm hover:bg-opacity-90 shadow-xl shadow-brand-blue/20 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isReassigning ? <Loader2 className="animate-spin" size={20} /> : <UserCog size={20} />} Reassign Patient
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <Toaster position="bottom-right" />

      <div className="w-full mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6">
          <div className="flex items-center gap-4">
            <button onClick={() => router.back()} className="p-3 bg-white rounded-xl border border-gray-100 hover:bg-gray-50 shadow-sm transition-all focus:ring-4 focus:ring-gray-100 outline-none">
              <ChevronLeft className="w-5 h-5 text-gray-500" />
            </button>
            <div>
              <h1 className="text-3xl font-black text-brand-dark flex items-center gap-3">
                <StethoscopeIcon className="text-red" size={32} /> Clinical Assignments
              </h1>
              <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-1">Provider Session · {doctorId}</p>
            </div>
          </div>

          <div className="relative w-full lg:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text" placeholder="Search patients..."
              className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-900/5 focus:border-gray-900 transition-all outline-none font-medium text-gray-700 placeholder:text-gray-400 shadow-sm"
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>
        </div>

        {/* Patients List */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          {filteredPatients.length === 0 ? (
            <div className="p-20 text-center flex flex-col items-center gap-4">
              <ClipboardListIcon className="h-16 w-16 text-gray-200" />
              <p className="font-bold text-gray-400">No active patients found in your roster.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-black/85 text-white">
                  <tr>
                    <th className="p-5 font-bold tracking-wide">Patient Profile</th>
                    <th className="p-5 font-bold tracking-wide">Card No.</th>
                    <th className="p-5 font-bold tracking-wide text-center">Status</th>
                    <th className="p-5 font-bold tracking-wide text-center">Gender</th>
                    <th className="p-5 font-bold tracking-wide text-right">Clinical Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filteredPatients.map(p => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors group">
                      <td className="p-5">
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center text-gray-400 group-hover:bg-gray-900 group-hover:text-white transition-all">
                            <UserIcon size={20} />
                          </div>
                          <span className="font-black text-gray-900 text-lg">{p.firstName} {p.lastName}</span>
                        </div>
                      </td>
                      <td className="p-5 text-gray-500 font-bold text-sm font-mono">{p.cardNumber}</td>
                      <td className="p-5 text-center">
                        <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider ${p.status === 'Active' ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td className="p-5 text-center font-bold text-gray-500 capitalize text-sm">{p.gender}</td>
                      <td className="p-5">
                        <div className="flex justify-end gap-3">
                          <button onClick={() => setSharingCase(p)} className="flex items-center gap-2 px-5 py-2.5 bg-gray-100 text-gray-900 hover:bg-gray-200 rounded-xl transition-all font-bold text-xs active:scale-95">
                            <Share2Icon className="h-4 w-4" /> Share
                          </button>

                          <button onClick={() => setViewingPatient(p)} className="flex items-center gap-2 px-5 py-2.5 bg-gray-100 text-gray-600 hover:bg-gray-200 rounded-xl transition-all font-bold text-xs active:scale-95">
                            <ActivityIcon className="h-4 w-4" /> History
                          </button>
                          <button onClick={() => handleConsultInit(p)} className="flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white hover:bg-black rounded-xl transition-all font-bold shadow-sm shadow-black/10 text-xs active:scale-95">
                            <PlusIcon className="h-4 w-4" /> Consult
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* History Modal (Centered) */}
      {viewingPatient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-gray-50 w-full max-w-[95vw] h-[90vh] rounded-2xl shadow-2xl flex flex-col relative animate-in zoom-in-95 duration-200 overflow-hidden border border-white/20">
            {/* Header */}
            <div className="p-8 bg-white border-b border-gray-100 flex justify-between items-center shrink-0">
              <div className="flex items-center gap-5">
                <div className="h-12 w-12 bg-gray-900 rounded-xl flex items-center justify-center text-white shadow-lg shadow-black/10">
                  <ActivityIcon size={24} />
                </div>
                <div>
                  <h2 className="text-2xl font-black text-gray-900 tracking-tight">{viewingPatient.firstName} {viewingPatient.lastName}</h2>
                  <p className="text-gray-400 font-bold text-xs uppercase tracking-widest mt-0.5">Medical History Log · {viewingPatient.cardNumber}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsTransferModalOpen(true)}
                  className="px-5 py-3 bg-white border border-gray-200 text-gray-600 hover:text-gray-900 hover:border-gray-900 rounded-xl transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-sm"
                >
                  <ArrowLeftRight size={14} /> Transfer
                </button>
                <button
                  onClick={() => {
                    resetCertificateForm();
                    setIsCertificateModalOpen(true);
                  }}
                  className="px-5 py-3 bg-gray-900 text-white rounded-xl transition-all font-black text-[10px] uppercase tracking-widest flex items-center gap-2 shadow-sm hover:bg-black shadow-black/10"
                >
                  <FileTextIcon size={14} /> Certificate
                </button>
                <div className="w-px h-8 bg-gray-100 mx-2"></div>
                <button
                  type="button"
                  onClick={() => { setViewingPatient(null); setActiveHistoryTab("records"); }}
                  className="h-10 w-10 bg-gray-50 hover:bg-gray-100 text-gray-400 rounded-full flex items-center justify-center transition-all"
                >
                  <XIcon size={20} />
                </button>
              </div>
            </div>

            {/* Tab Switcher */}
            <div className="px-8 bg-white border-b border-gray-100 flex gap-8 shrink-0">
              <button
                onClick={() => setActiveHistoryTab("records")}
                className={`py-4 text-xs font-black uppercase tracking-widest transition-all border-b-2 ${activeHistoryTab === 'records' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
              >
                Clinical Visits
              </button>
              <button
                onClick={() => setActiveHistoryTab("intake")}
                className={`py-4 text-xs font-black uppercase tracking-widest transition-all border-b-2 ${activeHistoryTab === 'intake' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
              >
                Detailed Intake Profile
              </button>
              <button
                onClick={() => setActiveHistoryTab("lab")}
                className={`py-4 text-xs font-black uppercase tracking-widest transition-all border-b-2 flex items-center gap-2 ${activeHistoryTab === 'lab' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-400 hover:text-gray-600'}`}
              >
                <FlaskConical size={13} /> Lab Results
                {patientLabResults.filter(r => !r.isViewedByDoctor).length > 0 && (
                  <span className="bg-gray-900 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">{patientLabResults.filter(r => !r.isViewedByDoctor).length}</span>
                )}
              </button>
            </div>

            {/* Content Area */}
            <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
              {activeHistoryTab === "lab" && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {loadingLabResults ? (
                    <div className="flex justify-center py-20"><Loader2 className="animate-spin text-gray-900" size={32} /></div>
                  ) : patientLabResults.length === 0 ? (
                    <div className="p-20 text-center flex flex-col items-center gap-6 bg-white rounded-3xl border border-dashed border-gray-200 shadow-inner">
                      <div className="h-20 w-20 bg-gray-50 rounded-full flex items-center justify-center">
                        <FlaskConical className="h-10 w-10 text-gray-300" />
                      </div>
                      <div>
                        <p className="font-bold text-gray-500 text-lg">No lab results yet</p>
                        <p className="text-sm text-gray-400 mt-1 max-w-xs mx-auto">Results uploaded by the lab technician will appear here.</p>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {patientLabResults.map((lab) => (
                        <div key={lab.id} className="space-y-4">
                          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-4 relative overflow-hidden">
                            <div className="absolute top-0 right-0 bg-gray-50 text-gray-400 px-5 py-2 rounded-bl-2xl font-black text-[10px] uppercase tracking-widest">
                              {new Date(lab.createdAt).toLocaleDateString()}
                            </div>
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 bg-gray-100 rounded-xl flex items-center justify-center text-gray-900">
                                <FlaskConical size={18} />
                              </div>
                              <div>
                                <p className="font-black text-gray-800 text-sm">{lab.testName || "Laboratory Test"}</p>
                                {lab.laboratoryName && <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5">{lab.laboratoryName}</p>}
                              </div>
                            </div>
                            {lab.result && lab.result !== "Pending" && (
                              <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Findings / Result</p>
                                <p className="text-sm font-bold text-gray-800 leading-relaxed whitespace-pre-wrap">{lab.result}</p>
                              </div>
                            )}
                            {lab.result === "Pending" && (
                              <div className="flex items-center gap-2 px-4 py-2 bg-yellow-50 border border-yellow-100 rounded-xl w-fit">
                                <Loader2 size={12} className="text-yellow-500" />
                                <span className="text-[10px] font-black text-yellow-600 uppercase tracking-widest">Result Pending</span>
                              </div>
                            )}
                            <div className="flex flex-wrap gap-2">
                              {lab.fileUrl && (
                                <button
                                  onClick={() => window.open(`${BASE_API_URL.replace("/api", "").replace(/\/$/, "")}${lab.fileUrl}`, "_blank")}
                                  className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-100 text-gray-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-100 transition-all font-bold"
                                >
                                  <DownloadIcon size={13} /> Report File
                                </button>
                              )}
                              {Array.isArray(lab.documents) && lab.documents.length > 0 && lab.documents.map((doc, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => window.open(`${BASE_API_URL.replace("/api", "").replace(/\/$/, "")}${doc.url}`, "_blank")}
                                  className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-100 text-gray-900 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-gray-100 transition-all font-bold"
                                >
                                  <DownloadIcon size={13} /> {doc.filename || `Attachment ${idx + 1}`}
                                </button>
                              ))}
                            </div>
                          </div>
                          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                              <ClockIcon size={14} className="text-gray-400" />
                              <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Upcoming Appointments</h4>
                            </div>
                            <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto custom-scrollbar">
                              {(viewingPatient?.appointments && viewingPatient.appointments.length > 0) ? (
                                [...viewingPatient.appointments]
                                  .sort((a: any, b: any) => new Date(a.appointmentDate).getTime() - new Date(b.appointmentDate).getTime())
                                  .slice(0, 10)
                                  .map((appt: any) => (
                                    <div key={appt.id} className="p-4 hover:bg-gray-50 transition-all cursor-default flex justify-between items-center">
                                      <div>
                                        <p className="text-xs font-bold text-brand-dark">{new Date(appt.appointmentDate).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
                                        <p className="text-[9px] font-black text-gray-400 mt-0.5">{appt.service?.name || '—'}</p>
                                      </div>
                                      <span className="text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{appt.checkInStatus}</span>
                                    </div>
                                  ))
                              ) : (
                                <div className="p-10 text-center flex flex-col items-center gap-3">
                                  <ClockIcon size={16} className="text-gray-300" />
                                  <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest">No upcoming appointments</p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeHistoryTab === "records" && (
                <div className="space-y-8">
                  {viewingPatient.medicalRecords.length > 0 ? viewingPatient.medicalRecords.map((record) => (
                    <div key={record.id} className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 space-y-6 relative overflow-hidden group">
                      <div className="absolute top-0 right-0 bg-gray-50 text-gray-400 px-6 py-2 rounded-bl-2xl font-black text-[10px] uppercase tracking-widest">
                        {new Date(record.createdAt).toLocaleDateString()}
                      </div>

                      <div className="flex justify-between items-start">
                        <h3 className="font-black text-gray-800 flex items-center gap-2">
                          <FileTextIcon className="text-red" size={18} /> Clinical Findings
                        </h3>
                        <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button onClick={() => {
                            setCertificateData({ ...certificateData, recordId: record.id, diagnosis: record.description });
                            setIsCertificateModalOpen(true);
                          }} className="p-2 text-gray-400 hover:text-green-600 transition-all" title="Generate Certificate"><FileTextIcon size={16} /></button>
                          <button onClick={() => viewingPatient && handlePrintRecord(record, viewingPatient)} className="p-2 text-gray-400 hover:text-blue-600 transition-all" title="Print Prescription"><PrinterIcon size={16} /></button>
                          <button onClick={() => handleEditInit(record, viewingPatient)} className="p-2 text-gray-400 hover:text-red transition-all"><Edit3Icon size={16} /></button>
                          <button onClick={() => handleDeleteRecord(record.id)} className="p-2 text-gray-400 hover:text-red transition-all"><Trash2Icon size={16} /></button>
                        </div>
                      </div>

                      {record.description && (
                        <div className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-1.5 rounded-full bg-brand-dark" />
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Clinical Diagnosis & Findings</p>
                          </div>
                          <p className="text-sm font-bold text-gray-800 leading-relaxed whitespace-pre-wrap">
                            {record.description}
                          </p>
                        </div>
                      )}

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {record.chiefComplaint && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Chief Complaint</p>
                            <p className="text-sm font-bold text-gray-700">{record.chiefComplaint}</p>
                          </div>
                        )}
                        {record.historyOfPresentIllness && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">HPI</p>
                            <p className="text-sm font-bold text-gray-700">{record.historyOfPresentIllness}</p>
                          </div>
                        )}
                      </div>

                      {(record.pastMedicalHistory || record.pastDentalHistory) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-50">
                          {record.pastMedicalHistory && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Past Medical History</p>
                              <p className="text-sm font-bold text-gray-700">{record.pastMedicalHistory}</p>
                            </div>
                          )}
                          {record.pastDentalHistory && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Past Dental History</p>
                              <p className="text-sm font-bold text-gray-700">{record.pastDentalHistory}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {(record.extraOralExamination || record.intraOralExamination) && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-gray-50">
                          {record.extraOralExamination && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Extra-Oral Exam</p>
                              <p className="text-sm font-bold text-gray-700">{record.extraOralExamination}</p>
                            </div>
                          )}
                          {record.intraOralExamination && (
                            <div className="space-y-1">
                              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Intra-Oral Exam</p>
                              <p className="text-sm font-bold text-gray-700">{record.intraOralExamination}</p>
                            </div>
                          )}
                        </div>
                      )}

                      {record.vitalSigns && Object.values(record.vitalSigns).some(v => v) && (
                        <div className="p-6 rounded-2xl bg-white border border-gray-100 shadow-sm space-y-5">
                          <div className="flex items-center gap-3">
                            <HeartPulse className="text-gray-400 h-5 w-5" />
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-none">Vital Signs Baseline</p>
                          </div>
                          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
                            {[
                              { label: 'BP', value: record.vitalSigns?.bp, unit: 'mmHg' },
                              { label: 'Pulse', value: record.vitalSigns?.pulse, unit: 'bpm' },
                              { label: 'Temp', value: record.vitalSigns?.temp, unit: '°C' },
                              { label: 'SpO2', value: record.vitalSigns?.spo2, unit: '%' },
                              { label: 'Weight', value: record.vitalSigns?.weight, unit: 'kg' },
                              { label: 'BMI', value: record.vitalSigns?.bmi, unit: '' },
                            ].filter(v => v.value).map((v, idx) => (
                              <div key={idx} className="bg-gray-50/50 p-2.5 rounded-xl border border-gray-100">
                                <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-0.5">{v.label}</p>
                                <p className="text-sm font-black text-gray-800">{v.value} <span className="text-[9px] font-bold text-gray-400">{v.unit}</span></p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {record.procedures && record.procedures.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            <Syringe size={14} className="text-gray-400" /> Procedures Performed
                          </p>
                          <div className="divide-y divide-gray-100 bg-gray-50/50 rounded-xl border border-gray-100 overflow-hidden">
                            {record.procedures.map((p, idx) => (
                              <div key={idx} className="p-4 flex justify-between items-center group/proc">
                                <div>
                                  <p className="text-sm font-black text-gray-800">{p.name}</p>
                                  {p.notes && <p className="text-[11px] text-gray-500 font-medium mt-1">{p.notes}</p>}
                                </div>
                                {p.cost ? <p className="text-xs font-black text-gray-900 bg-gray-100 px-2 py-1 rounded-lg">Birr {p.cost}</p> : null}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {record.treatmentPlan && record.treatmentPlan.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center gap-2">
                            <Layers size={14} className="text-gray-400" /> Future Treatment Plan
                          </p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {record.treatmentPlan.map((item, idx) => (
                              <div key={idx} className="p-4 bg-white border border-gray-100 rounded-xl relative">
                                <span className={`absolute top-3 right-3 px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${item.priority === 'High' ? 'bg-gray-900 text-white' : item.priority === 'Medium' ? 'bg-gray-100 text-gray-600' : 'bg-gray-50 text-gray-400'
                                  }`}>{item.priority}</span>
                                <p className="text-xs font-black text-gray-800 pr-12">{item.plannedProcedure}</p>
                                {item.estimatedCost ? <p className="text-[10px] font-bold text-gray-900 mt-1">Est: Birr {item.estimatedCost}</p> : null}
                                {item.discount ? <p className="text-[10px] font-bold text-brand-dark mt-0.5">Disc: Birr {item.discount}</p> : null}
                                <span className={`mt-1 inline-block px-2 py-0.5 rounded-full text-[8px] font-black uppercase tracking-widest ${item.taken ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-500'}`}>
                                  {item.taken ? 'Taken' : 'Not Taken'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {record.toothData && Object.keys(record.toothData).length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Dental Charting at Visit</p>
                          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden shadow-sm scale-90 origin-left">
                            <Odontogram data={record.toothData} readonly={true} />
                          </div>
                        </div>
                      )}

                      {record.documents?.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Clinical Attachments & X-rays</p>
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                            {record.documents.map((doc, idx) => (
                              <div key={idx} className="bg-gray-50 border border-gray-100 rounded-xl p-3 hover:border-gray-900 transition-all group/doc">
                                <div className="flex items-center gap-3">
                                  <div className="h-8 w-8 bg-white rounded-lg flex items-center justify-center text-gray-900 border border-gray-100 shadow-sm"><FileTextIcon size={16} /></div>
                                  <div className="flex-1 min-w-0">
                                    <p className="text-[10px] font-bold text-gray-700 truncate">{doc.filename}</p>
                                    <button
                                      onClick={() => window.open(`${BASE_API_URL.replace("/api", "").replace(/\/$/, "")}${doc.url}`, "_blank")}
                                      className="text-[9px] font-black text-gray-900 uppercase tracking-widest hover:underline mt-0.5"
                                    >
                                      View
                                    </button>
                                  </div>
                                </div>
                                {doc.url.match(/\.(jpg|jpeg|png|gif)$/i) && (
                                  <div className="mt-3 rounded-lg overflow-hidden border border-gray-200 aspect-video relative">
                                    <img
                                      src={`${BASE_API_URL.replace("/api", "").replace(/\/$/, "")}${doc.url}`}
                                      alt={doc.filename}
                                      className="w-full h-full object-cover group-hover/doc:scale-110 transition-transform duration-500"
                                    />
                                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover/doc:opacity-100 transition-opacity flex items-center justify-center">
                                      <EyeIcon className="text-white h-5 w-5" />
                                    </div>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {((record.medications && record.medications.length > 0) || record.prescribedMedicine || record.dosage) && (
                        <div className="p-6 rounded-2xl bg-white border border-gray-100 shadow-sm space-y-5">
                          <div className="flex items-center gap-3">
                            <PillIcon className="text-gray-400 h-5 w-5" />
                            <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest leading-none">Prescriptions & Pharmacotherapy</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {/* Legacy Support */}
                            {(record.prescribedMedicine || record.dosage) && !record.medications?.length && (
                              <div className="flex flex-col gap-1 p-4 bg-gray-50/50 rounded-xl border border-gray-100">
                                <p className="text-xs font-black text-gray-700">{record.prescribedMedicine || "N/A"}</p>
                                <p className="text-[10px] font-bold text-gray-400">{record.dosage || "N/A"}</p>
                              </div>
                            )}

                            {/* Structured Medications */}
                            {record.medications?.map((med, midx) => (
                              <div key={midx} className="flex flex-col gap-1 p-4 bg-gray-50/50 rounded-xl border border-gray-100">
                                <p className="text-xs font-black text-gray-700">{med.drug}</p>
                                <p className="text-[10px] font-bold text-gray-400">{med.dosage}</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {record.services?.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Lab Services & Diagnostics</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            {record.services.map(s => (
                              <div key={s.id} className="p-4 bg-gray-50 border border-gray-100 rounded-xl flex flex-col gap-3">
                                <div className="flex items-center justify-between">
                                  <span className="font-bold text-gray-700 text-sm">{s.baseService?.name || "Test"}</span>
                                  <div className="flex items-center gap-2">
                                    <span className={`px-3 py-1 bg-white border rounded-lg text-[9px] font-black uppercase tracking-widest ${s.status === 'Completed' ? 'text-gray-900 border-gray-300' : 'text-gray-400 border-gray-100'}`}>
                                      {s.status}
                                    </span>
                                    <span className={`px-3 py-1 border rounded-lg text-[9px] font-black uppercase tracking-widest ${s.payment_status === 'Paid' ? 'bg-gray-900 text-white border-gray-900' :
                                      s.payment_status === 'Partial' ? 'bg-gray-500 text-white border-gray-500' :
                                        'bg-gray-100 text-gray-400 border-gray-100'
                                      }`}>
                                      Billing: {s.payment_status || "Unpaid"}
                                    </span>
                                  </div>
                                </div>

                                {s.result && s.result !== "Pending" && (
                                  <div className="p-4 bg-white/50 rounded-xl border border-gray-100">
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Findings / Result Notes</p>
                                    <p className="text-sm font-bold text-gray-800 leading-relaxed">{s.result}</p>
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )) : (
                    <div className="p-20 text-center text-gray-400 font-bold uppercase text-xs tracking-widest">No previous medical records found.</div>
                  )}

                  {/* Clinical Certificates Section (Always visible in Records tab if exist) */}
                  {patientCertificates.length > 0 && (
                    <div className="pt-8 border-t border-gray-100">
                      <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 bg-gray-100 rounded-xl flex items-center justify-center text-gray-900 shadow-sm"><FileTextIcon size={18} /></div>
                          <h4 className="text-xs font-black text-gray-700 uppercase tracking-widest">Clinical Certificates History</h4>
                        </div>
                        <span className="bg-gray-100 text-gray-900 px-3 py-1 rounded-full text-[10px] font-black">{patientCertificates.length} Issued</span>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {patientCertificates.map((cert) => (
                          <div key={cert.id} className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm hover:border-gray-900 transition-all group relative overflow-hidden">
                            <div className="flex justify-between items-start relative z-10">
                              <div>
                                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{cert.type}</p>
                                <p className="text-xs font-bold text-gray-700">{new Date(cert.startDate).toLocaleDateString()} - {new Date(cert.endDate).toLocaleDateString()}</p>
                              </div>
                              <button
                                onClick={() => viewingPatient && handlePrintCertificate(cert, viewingPatient)}
                                className="p-2.5 bg-gray-50 text-gray-400 hover:bg-blue hover:text-white rounded-xl transition-all shadow-sm"
                                title="Reprint Certificate"
                              >
                                <PrinterIcon size={16} />
                              </button>
                            </div>
                            <div className="absolute top-0 right-0 h-1 w-full bg-blue/10">
                              <div className="h-full bg-blue transition-all duration-500" style={{ width: cert.type === 'Sick Leave' ? '100%' : '50%' }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeHistoryTab === "intake" && (
                /* Intake tab */
                <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                  {!patientIntake ? (
                    <div className="p-20 text-center flex flex-col items-center gap-6 bg-white rounded-3xl border border-dashed border-gray-200">
                      <div className="h-20 w-20 bg-gray-50 rounded-full flex items-center justify-center">
                        <ClipboardListIcon className="h-10 w-10 text-gray-200" />
                      </div>
                      <p className="font-bold text-gray-400">No intake profile completed for this patient.</p>
                    </div>
                  ) : (
                    <div className="space-y-10">
                      {/* Intake Header Info */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {[
                          { label: 'Preferred Name', value: patientIntake.preferredName },
                          { label: 'Marital Status', value: patientIntake.maritalStatus },
                          { label: 'Preferred Contact', value: patientIntake.preferredContact },
                          { label: 'Referred By', value: patientIntake.referredBy },
                        ].filter(i => i.value).map((item, idx) => (
                          <div key={idx} className="bg-white p-5 rounded-3xl border border-gray-100 shadow-sm">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{item.label}</p>
                            <p className="text-sm font-black text-gray-700">{item.value}</p>
                          </div>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 xl:grid-cols-3 gap-10">
                        {/* Medical & Personal History */}
                        <div className="xl:col-span-2 space-y-8">

                          {/* General Medical History */}
                          <div className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-8">
                            <div className="flex items-center gap-3 pb-6 border-b border-gray-50">
                              <StethoscopeIcon size={20} className="text-gray-400" />
                              <h4 className="text-xs font-black text-gray-700 uppercase tracking-widest">Medical History Context</h4>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                              <div className="space-y-6">
                                {patientIntake.everBeenHospitalized && (
                                  <div className="p-5 bg-gray-50/50 rounded-3xl border border-gray-100">
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Hospitalization History</p>
                                    <p className="text-xs font-bold text-gray-700 leading-relaxed">{patientIntake.hospitalizationReason}</p>
                                    <p className="text-[10px] font-black text-gray-900 uppercase mt-2">Circa {patientIntake.hospitalizationYear}</p>
                                  </div>
                                )}

                                {patientIntake.currentMedications && (
                                  <div>
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Current Medications</p>
                                    <p className="text-xs font-bold text-gray-700 bg-gray-50 p-4 rounded-2xl border border-gray-100">{patientIntake.currentMedications}</p>
                                  </div>
                                )}

                                {patientIntake.medicalNotes && (
                                  <div>
                                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Internal Medical Notes</p>
                                    <p className="text-xs font-bold text-gray-600 bg-gray-50 p-4 rounded-2xl border border-gray-100 italic leading-relaxed">{patientIntake.medicalNotes}</p>
                                  </div>
                                )}
                              </div>

                              <div className="space-y-4">
                                {[
                                  { label: 'Tobacco Use', value: patientIntake.useTobacco },
                                  { label: 'Allergies Reported', value: patientIntake.anyAllergies, details: patientIntake.allergyDetails },
                                  { label: 'Abnormal Bleeding / Anemia', value: patientIntake.anemiaOrBleedAbnormally },
                                  { label: 'Pregnancy Status', value: patientIntake.isPregnant },
                                  { label: 'Other Medical Problems', value: patientIntake.otherMedicalProblems, details: patientIntake.otherMedicalProblemDetails },
                                ].map((item, idx) => (
                                  <div key={idx} className={`p-4 rounded-2xl border transition-all ${item.value ? 'bg-white border-gray-300 shadow-sm' : 'bg-transparent border-gray-50 opacity-50'}`}>
                                    <div className="flex items-center justify-between">
                                      <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">{item.label}</span>
                                      {item.value ? (
                                        <span className="px-2 py-0.5 bg-gray-800 text-white text-[8px] font-black uppercase rounded">Yes</span>
                                      ) : (
                                        <span className="text-[8px] font-black text-gray-300 uppercase">None</span>
                                      )}
                                    </div>
                                    {item.value && item.details && (
                                      <p className="mt-2 text-[11px] font-bold text-gray-600 border-t border-gray-100 pt-2">{item.details}</p>
                                    )}
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Disease Checklist */}
                          <div className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-8">
                            <div className="flex items-center gap-3 pb-6 border-b border-gray-50">
                              <ActivityIcon size={20} className="text-gray-400" />
                              <h4 className="text-xs font-black text-gray-700 uppercase tracking-widest">Confirmed Systemic Conditions</h4>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                              {Object.entries({
                                "High Blood Pressure": patientIntake.highBloodPressure,
                                "Asthma": patientIntake.asthma,
                                "Cancer": patientIntake.cancer,
                                "Diabetes": patientIntake.diabetes,
                                "Epilepsy": patientIntake.epilepsy,
                                "Gastrointestinal": patientIntake.gastrointestinalDisease,
                                "Heart Murmur": patientIntake.heartMurmur,
                                "Heart Problems": patientIntake.heartProblems,
                                "Hepatitis (A,B,C)": patientIntake.hepatitisA_B_C,
                                "AIDS / HIV": patientIntake.aids_hiv,
                                "Jaundice": patientIntake.jaundice,
                                "Kidney Disease": patientIntake.kidneyDisease,
                                "Mental Illness": patientIntake.mentalIllness,
                                "Rheumatic Fever": patientIntake.rheumaticFever,
                                "Stroke": patientIntake.stroke,
                                "Tuberculosis": patientIntake.tuberculosis,
                                "Thyroid Disease": patientIntake.thyroidDisease,
                                "Ulcers": patientIntake.ulcers
                              }).map(([label, val]) => (
                                <div key={label} className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${val ? 'bg-gray-50 border-gray-300 text-gray-800 scale-[1.02] shadow-sm' : 'bg-transparent border-gray-50 text-gray-300 opacity-40'}`}>
                                  {val ? (
                                    <div className="h-4 w-4 bg-gray-800 rounded flex items-center justify-center text-white"><Check size={10} strokeWidth={4} /></div>
                                  ) : (
                                    <div className="h-4 w-4 rounded border-2 border-gray-100" />
                                  )}
                                  <span className="text-[10px] font-black uppercase truncate">{label}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* Dental History - Right Column */}
                        <div className="space-y-8">
                          <div className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm space-y-8">
                            <div className="flex items-center gap-3 pb-6 border-b border-gray-50">
                              <SmileIcon size={20} className="text-gray-400" />
                              <h4 className="text-xs font-black text-gray-700 uppercase tracking-widest">Dental History</h4>
                            </div>

                            <div className="space-y-6">
                              <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                  <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Anxiety Scale</p>
                                  <p className="text-lg font-black text-gray-800">{patientIntake.anxietyScale}/10</p>
                                </div>
                                <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100">
                                  <p className="text-[8px] font-black text-gray-400 uppercase tracking-widest mb-1">Smile Rating</p>
                                  <p className="text-lg font-black text-gray-800">{patientIntake.smileRating}/10</p>
                                </div>
                              </div>

                              <div className="space-y-3">
                                {[
                                  { label: 'Pain Sensitivity', value: patientIntake.painSensitivity },
                                  { label: 'Jaw Joint Problems', value: patientIntake.jawJointProblems },
                                  { label: 'Bleeding Gums', value: patientIntake.bleedingGums },
                                  { label: 'Bad Breath', value: patientIntake.badBreath },
                                  { label: 'Grind Teeth', value: patientIntake.grindTeeth },
                                  { label: 'Headaches', value: patientIntake.headaches },
                                  { label: 'Happy with Smile', value: patientIntake.happyWithSmile },
                                  { label: 'Past Treatment Difficulties', value: patientIntake.difficultiesPastTreatment },
                                ].map((item, idx) => (
                                  <div key={idx} className="flex items-center justify-between px-2">
                                    <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">{item.label}</span>
                                    {item.value ? (
                                      <Check size={14} className="text-gray-800" strokeWidth={3} />
                                    ) : (
                                      <XIcon size={14} className="text-gray-200" />
                                    )}
                                  </div>
                                ))}
                              </div>

                              {(patientIntake.lastDentalVisit || patientIntake.lastVisitTreatment) && (
                                <div className="pt-6 border-t border-gray-50 space-y-4">
                                  {patientIntake.lastDentalVisit && (
                                    <div>
                                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Last Dental Visit</p>
                                      <p className="text-xs font-bold text-gray-700">{patientIntake.lastDentalVisit}</p>
                                    </div>
                                  )}
                                  {patientIntake.lastVisitTreatment && (
                                    <div>
                                      <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Last Treatment Received</p>
                                      <p className="text-xs font-bold text-gray-600 leading-relaxed bg-gray-50 p-3 rounded-xl border border-gray-100">{patientIntake.lastVisitTreatment}</p>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-3">Communication Preferences</p>
                            <div className="space-y-2">
                              {patientIntake.cellPhone && (
                                <div className="flex justify-between items-center text-xs font-bold">
                                  <span className="text-gray-400">Mobile</span>
                                  <span className="text-gray-700">{patientIntake.cellPhone}</span>
                                </div>
                              )}
                              {patientIntake.homePhone && (
                                <div className="flex justify-between items-center text-xs font-bold">
                                  <span className="text-gray-400">Home</span>
                                  <span className="text-gray-700">{patientIntake.homePhone}</span>
                                </div>
                              )}
                              <div className="flex justify-between items-center mt-4 pt-4 border-t border-gray-50">
                                <span className="text-[10px] font-black text-gray-400 uppercase">Consent Promotions</span>
                                <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${patientIntake.consentPromotions ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                                  {patientIntake.consentPromotions ? 'Opted In' : 'Opted Out'}
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Consult Modal (Centered) */}
      {creatingForPatient && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-[95vw] h-[95vh] rounded-2xl shadow-2xl flex flex-col relative animate-in zoom-in-95 duration-200 overflow-hidden border border-white/20">
            {(() => {
              const selectedPatientAppointment = creatingForPatient.appointments?.find(a => a.checkInStatus === 'Waiting' || a.checkInStatus === 'In-Progress' || a.checkInStatus === 'Active') || creatingForPatient.appointments?.[0];
              return (
                <>
                  {/* Header */}
                  <div className="p-8 bg-white border-b border-gray-100 flex justify-between items-center text-gray-900 shrink-0">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 bg-gray-900 rounded-xl flex items-center justify-center text-white rotate-3 shadow-lg shadow-black/10"><StethoscopeIcon size={20} /></div>
                      <div>
                        <h2 className="text-xl font-black">{editingRecord ? 'Update Record' : 'Consultation'}</h2>
                        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-0.5 whitespace-nowrap overflow-hidden text-ellipsis max-w-[200px]">{creatingForPatient.firstName} {creatingForPatient.lastName}</p>
                      </div>
                    </div>

                    {/* Appointment Context - Quick View */}
                    <div className="hidden lg:flex items-center gap-6 px-6 py-2 bg-gray-50 rounded-2xl border border-gray-100 mx-8">
                      <div className="flex flex-col">
                        <span className="text-[8px] font-black text-gray-400 uppercase tracking-tighter">Service Requested</span>
                        <span className="text-[10px] font-black text-gray-700 uppercase tracking-tight truncate max-w-[120px]">{selectedPatientAppointment?.service?.name || "Standard Consultation"}</span>
                      </div>
                      <div className="w-px h-6 bg-gray-200" />
                      <div className="flex flex-col">
                        <span className="text-[8px] font-black text-gray-400 uppercase tracking-tighter">Check-in Status</span>
                        <span className="text-[10px] font-black text-gray-700 uppercase tracking-tight">{selectedPatientAppointment?.checkInStatus || "Active"}</span>
                      </div>
                      <div className="w-px h-6 bg-gray-200" />
                      <div className="flex flex-col">
                        <span className="text-[8px] font-black text-gray-400 uppercase tracking-tighter">Arrived At</span>
                        <span className="text-[10px] font-black text-gray-700 uppercase tracking-tight">
                          {selectedPatientAppointment?.checkInStatus === 'Waiting'
                            ? (selectedPatientAppointment.checkInTime ? new Date(selectedPatientAppointment.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : "N/A")
                            : "In Session"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setIsCertificateModalOpen(true)}
                        className="px-4 py-2 bg-gray-50 hover:bg-gray-100 text-gray-600 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 border border-gray-100"
                      >
                        <FileTextIcon size={14} /> Medical Certificate
                      </button>
                      <button
                        type="button"
                        onClick={() => { setCreatingForPatient(null); resetForm(); }}
                        className="h-10 w-10 bg-gray-50 hover:bg-gray-100 rounded-full flex items-center justify-center transition-all text-gray-400 hover:text-gray-800"
                      >
                        <XIcon size={20} />
                      </button>
                    </div>
                  </div>
                </>
              );
            })()}

            <form onSubmit={handleFormSubmit} className="flex-1 flex flex-col overflow-hidden">
              <div className="flex-1 flex overflow-hidden">
                {/* Side Navigation */}
                <div className="w-64 bg-gray-50 border-r border-gray-100 flex flex-col shrink-0">
                  <div className="p-6">
                    <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-4">Clinical Actions</h3>
                    <div className="space-y-1">
                      {[
                        { id: 'diagnostic', label: 'Diagnostic', icon: ClipboardCheck },
                        { id: 'chart', label: 'Patient Chart', icon: ClipboardListIcon },
                        { id: 'vitals', label: 'Vital Signs', icon: HeartPulse },
                        { id: 'procedures', label: 'Procedures & Planning', icon: Syringe },
                        { id: 'prescriptions', label: 'Prescriptions', icon: PillIcon },
                        { id: 'attachments', label: 'Attachments', icon: UploadCloudIcon },
                        { id: 'urgency', label: 'Visit Urgency', icon: ActivityIcon },
                        { id: 'appointment', label: 'Set Appointment', icon: CalendarCheckIcon },
                        { id: 'lab', label: 'Lab Requests', icon: FlaskConical },
                      ].map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setActiveConsultSection(item.id)}
                          className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all ${activeConsultSection === item.id ? 'bg-gray-900 text-white shadow-lg shadow-black/10 scale-105' : 'text-gray-500 hover:bg-gray-100'}`}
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
                  {activeConsultSection === 'diagnostic' && (
                    <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-3">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Chief Complaint</label>
                          <textarea
                            placeholder="Patient's primary reason for visiting..."
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[120px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            required
                            value={formData.chiefComplaint || ""}
                            onChange={e => setFormData({ ...formData, chiefComplaint: e.target.value })}
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">History of Present Illness (HPI)</label>
                          <textarea
                            placeholder="Details about the current illness..."
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[120px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            required
                            value={formData.historyOfPresentIllness || ""}
                            onChange={e => setFormData({ ...formData, historyOfPresentIllness: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-gray-50">
                        <div className="space-y-3">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Past Medical History</label>
                          <textarea
                            placeholder="Relevant past medical conditions..."
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[100px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            value={formData.pastMedicalHistory || ""}
                            onChange={e => setFormData({ ...formData, pastMedicalHistory: e.target.value })}
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Past Dental History</label>
                          <textarea
                            placeholder="Previous dental treatments/issues..."
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[100px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            value={formData.pastDentalHistory || ""}
                            onChange={e => setFormData({ ...formData, pastDentalHistory: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-8 border-t border-gray-50">
                        <div className="space-y-3">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Extra-Oral Examination</label>
                          <textarea
                            placeholder="Findings from external examination..."
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[100px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            value={formData.extraOralExamination || ""}
                            onChange={e => setFormData({ ...formData, extraOralExamination: e.target.value })}
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-xs font-black text-gray-500 uppercase tracking-widest">Intra-Oral Examination</label>
                          <textarea
                            placeholder="Findings from internal oral examination..."
                            className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl min-h-[100px] focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-medium transition-all"
                            value={formData.intraOralExamination || ""}
                            onChange={e => setFormData({ ...formData, intraOralExamination: e.target.value })}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {activeConsultSection === 'chart' && (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      {/* Header */}
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-gray-900">Electronic Odontogram</h3>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Select teeth to record pathology or treatment</p>
                      </div>

                      {/* Bookmark Tabs */}
                      <div className="flex gap-2 flex-wrap">
                        {['BPA Free Fillings', '3M Clinpro Sealant', 'Fluoride Varnish', 'Stainless Steel Crowns'].map(bm => (
                          <button
                            key={bm}
                            type="button"
                            onClick={() => setActiveChartBookmark(activeChartBookmark === bm ? null : bm)}
                            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all border ${activeChartBookmark === bm ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-black/10' : 'bg-white text-gray-500 border-gray-200 hover:border-gray-900 hover:text-gray-900'}`}
                          >
                            {bm}
                          </button>
                        ))}
                        {activeChartBookmark && (
                          <div className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-bold text-gray-600 animate-in fade-in">
                            📌 <strong>{activeChartBookmark}</strong> — This bookmark is active for the current session.
                          </div>
                        )}
                      </div>

                      {/* 2-Column Dashboard (Odontogram | History & Checklist) */}
                      <div className="grid grid-cols-1 xl:grid-cols-[1fr_320px] gap-8 items-start">

                        {/* Left: Odontogram (Primary Focus) */}
                        <div className="bg-white border border-gray-100 rounded-3xl shadow-sm p-6 xl:p-10 sticky top-0">
                          <Odontogram
                            data={formData.toothData}
                            onChange={(newData) => setFormData({ ...formData, toothData: newData })}
                          />
                        </div>

                        {/* Right Sidebar: Patient History & Check List */}
                        <div className="flex flex-col gap-6 w-full">

                          {/* Patient History */}
                          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 flex items-center gap-2">
                              <ClipboardListIcon size={14} className="text-gray-400" />
                              <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Patient History</h4>
                            </div>
                            <div className="divide-y divide-gray-50 max-h-64 overflow-y-auto custom-scrollbar">
                              {(creatingForPatient?.medicalRecords && creatingForPatient.medicalRecords.length > 0) ? (
                                [...creatingForPatient.medicalRecords]
                                  .sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
                                  .slice(0, 10)
                                  .map((rec: any) => (
                                    <div key={rec.id} className="p-4 hover:bg-gray-50 transition-all cursor-default">
                                      <p className="text-xs font-bold text-gray-900 mb-1">{rec.description || rec.chiefComplaint || 'Clinical Visit'}</p>
                                      <div className="flex justify-between items-center mt-1">
                                        <p className="text-[10px] font-bold text-gray-400">{new Date(rec.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                                        <p className="text-[9px] font-black text-gray-900 uppercase bg-gray-100 px-2 py-0.5 rounded mr-1">Dr. {rec.doctor?.username || 'Attending'}</p>
                                      </div>
                                      {rec.procedures && rec.procedures.length > 0 && (
                                        <div className="mt-2 flex flex-wrap gap-1.5">
                                          {rec.procedures.slice(0, 2).map((p: any, i: number) => (
                                            <span key={i} className="px-2 py-1 bg-gray-100 text-gray-600 rounded-md text-[9px] font-black">{p.name}</span>
                                          ))}
                                          {rec.procedures.length > 2 && (
                                            <span className="text-[9px] text-gray-400 font-bold px-1">+{rec.procedures.length - 2} more</span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                  ))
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

                          {/* Check List */}
                          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden flex flex-col flex-1">
                            <div className="p-4 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                              <div className="flex items-center gap-2">
                                <ClipboardCheck size={14} className="text-gray-400" />
                                <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Treatment Check List</h4>
                              </div>
                              <span className="text-[9px] font-black text-gray-900 bg-gray-100 px-2.5 py-1 rounded-full">{chartChecklist.length}</span>
                            </div>

                            <div className="flex-1 divide-y divide-gray-50 max-h-64 overflow-y-auto custom-scrollbar">
                              {chartChecklist.length > 0 ? chartChecklist.map((item, idx) => (
                                <div key={idx} className="p-4 flex items-start gap-3 group hover:bg-gray-50 transition-all">
                                  <div className="mt-0.5 w-4 h-4 rounded border-2 border-gray-300 flex-shrink-0 group-hover:border-gray-900 transition-colors cursor-pointer" onClick={() => setChartChecklist(chartChecklist.filter((_, i) => i !== idx))} />
                                  <p className="flex-1 text-xs font-bold text-gray-700 leading-snug">{item}</p>
                                  <button
                                    type="button"
                                    onClick={() => setChartChecklist(chartChecklist.filter((_, i) => i !== idx))}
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
                                value={chartChecklistInput}
                                onChange={e => setChartChecklistInput(e.target.value)}
                                onKeyDown={e => {
                                  if (e.key === 'Enter' && chartChecklistInput.trim()) {
                                    setChartChecklist([...chartChecklist, chartChecklistInput.trim()]);
                                    setChartChecklistInput('');
                                    e.preventDefault();
                                  }
                                }}
                                className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-bold outline-none focus:ring-4 focus:ring-brand-blue/10 focus:border-brand-blue transition-all"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  if (chartChecklistInput.trim()) {
                                    setChartChecklist([...chartChecklist, chartChecklistInput.trim()]);
                                    setChartChecklistInput('');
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
                  )}


                  {activeConsultSection === 'vitals' && (
                    <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-gray-900">Vital Signs</h3>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Record current physical baseline</p>
                      </div>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
                        {[
                          { label: 'Blood Pressure', key: 'bp', placeholder: '120/80', unit: 'mmHg' },
                          { label: 'Pulse Rate', key: 'pulse', placeholder: '72', unit: 'bpm' },
                          { label: 'Temperature', key: 'temp', placeholder: '36.5', unit: '°C' },
                          { label: 'Respiration Rate', key: 'rr', placeholder: '16', unit: 'bpm' },
                          { label: 'SpO2', key: 'spo2', placeholder: '98', unit: '%' },
                          { label: 'Weight', key: 'weight', placeholder: '70', unit: 'kg' },
                          { label: 'Height', key: 'height', placeholder: '175', unit: 'cm' },
                          { label: 'BMI', key: 'bmi', placeholder: '22.9', unit: '' },
                        ].map(vital => (
                          <div key={vital.key} className="space-y-2">
                            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex justify-between">
                              {vital.label} <span className="text-gray-400">{vital.unit}</span>
                            </label>
                            <input
                              type="text"
                              placeholder={vital.placeholder}
                              value={(formData.vitalSigns as any)[vital.key]}
                              onChange={e => setFormData({
                                ...formData,
                                vitalSigns: { ...formData.vitalSigns, [vital.key]: e.target.value }
                              })}
                              className="w-full p-4 bg-gray-50 border border-gray-100 rounded-2xl focus:bg-white focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-black transition-all"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {activeConsultSection === 'procedures' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="flex flex-col gap-6">
                        <div className="space-y-1">
                          <h3 className="text-2xl font-black text-gray-900">Clinical Work & Planning</h3>
                          <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Manage procedures performed today and plan future treatments</p>
                        </div>

                        <div className="flex bg-gray-100 p-1 rounded-xl w-fit">
                          <button
                            type="button"
                            onClick={() => setActiveConsultSubSection("today")}
                            className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeConsultSubSection === "today" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                          >
                            Performed Today
                          </button>
                          <button
                            type="button"
                            onClick={() => setActiveConsultSubSection("plan")}
                            className={`px-6 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${activeConsultSubSection === "plan" ? "bg-white text-gray-900 shadow-sm" : "text-gray-400 hover:text-gray-600"}`}
                          >
                            Future Treatment Plan
                          </button>
                        </div>
                      </div>

                      {activeConsultSubSection === "today" ? (
                        <div className="space-y-6">
                          <div className="flex justify-between items-center">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Procedures Completed This Session</h4>
                            <button
                              type="button"
                              onClick={() => setFormData({
                                ...formData,
                                procedures: [...formData.procedures, { name: "", notes: "", cost: 0, date: new Date().toISOString() }]
                              })}
                              className="px-5 py-2.5 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                            >
                              <PlusIcon size={14} /> Add Procedure
                            </button>
                          </div>

                          <div className="space-y-4">
                            {formData.procedures.map((p, idx) => (
                              <div key={idx} className="p-6 bg-gray-50 border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-6 relative group">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newProcs = [...formData.procedures];
                                    newProcs.splice(idx, 1);
                                    setFormData({ ...formData, procedures: newProcs });
                                  }}
                                  className="absolute -top-2 -right-2 bg-white h-8 w-8 rounded-full border border-gray-100 text-gray-400 hover:text-gray-900 transition-all shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100"
                                >
                                  <Trash2Icon size={14} />
                                </button>

                                <div className="md:col-span-4 space-y-2">
                                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Select From Catalog</label>
                                  <select
                                    className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold appearance-none"
                                    value={services.find(s => s.name === p.name)?.id || ""}
                                    onChange={e => {
                                      const service = services.find(s => s.id === parseInt(e.target.value));
                                      const newProcs = [...formData.procedures];
                                      newProcs[idx] = {
                                        ...newProcs[idx],
                                        name: service?.name || "",
                                        cost: service?.price || 0
                                      };
                                      setFormData({ ...formData, procedures: newProcs });
                                    }}
                                  >
                                    <option value="">Custom Procedure...</option>
                                    {services.filter(s => s.serviceType === 'Treatment').map(s => (
                                      <option key={s.id} value={s.id}>{s.name} — Birr {s.price}</option>
                                    ))}
                                  </select>
                                </div>

                                <div className="md:col-span-4 space-y-2">
                                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Procedure Name (Custom)</label>
                                  <input
                                    placeholder="Name..."
                                    value={p.name || ""}
                                    onChange={e => {
                                      const newProcs = [...formData.procedures];
                                      newProcs[idx].name = e.target.value;
                                      setFormData({ ...formData, procedures: newProcs });
                                    }}
                                    className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                                  />
                                </div>

                                <div className="md:col-span-2 space-y-2">
                                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Net Cost (Birr)</label>
                                  <div className="relative">
                                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-black">Br</span>
                                    <input
                                      type="number"
                                      value={p.cost ?? 0}
                                      onChange={e => {
                                        const newProcs = [...formData.procedures];
                                        newProcs[idx].cost = parseFloat(e.target.value) || 0;
                                        setFormData({ ...formData, procedures: newProcs });
                                      }}
                                      className="w-full p-3 pl-6 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                    />
                                  </div>
                                </div>

                                <div className="md:col-span-12 space-y-2">
                                  <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Clinical Notes</label>
                                  <input
                                    placeholder="Additional details..."
                                    value={p.notes || ""}
                                    onChange={e => {
                                      const newProcs = [...formData.procedures];
                                      newProcs[idx].notes = e.target.value;
                                      setFormData({ ...formData, procedures: newProcs });
                                    }}
                                    className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          <div className="flex justify-between items-center">
                            <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Proposed Future Interventions</h4>
                            <button
                              type="button"
                              onClick={() => setFormData({
                                ...formData,
                                treatmentPlan: [...formData.treatmentPlan, { plannedProcedure: "", estimatedCost: 0, priority: "Medium" }]
                              })}
                              className="px-5 py-2.5 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:scale-105 transition-all shadow-sm shadow-black/10"
                            >
                              <PlusIcon size={14} /> Add Planning Item
                            </button>
                          </div>

                          <div className="space-y-4">
                            {formData.treatmentPlan.map((item, idx) => {
                              const matchedService = services.find(s => s.name === item.plannedProcedure);
                              const total = (item.estimatedCost || 0) - (item.discount || 0);

                              return (
                                <div key={idx} className="p-6 bg-white border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-6 relative group shadow-sm">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const newPlan = [...formData.treatmentPlan];
                                      newPlan.splice(idx, 1);
                                      setFormData({ ...formData, treatmentPlan: newPlan });
                                    }}
                                    className="absolute -top-2 -right-2 bg-gray-50 h-8 w-8 rounded-full border border-gray-100 text-gray-400 hover:text-red transition-all flex items-center justify-center opacity-0 group-hover:opacity-100"
                                  >
                                    <Trash2Icon size={14} />
                                  </button>

                                  <div className="md:col-span-4 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Planned Service</label>
                                    <select
                                      className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold appearance-none"
                                      value={matchedService?.id || ""}
                                      onChange={e => {
                                        const service = services.find(s => s.id === parseInt(e.target.value));
                                        const newPlan = [...formData.treatmentPlan];
                                        newPlan[idx] = {
                                          ...newPlan[idx],
                                          plannedProcedure: service?.name || "",
                                          estimatedCost: service?.price || 0,
                                          serviceId: service?.id
                                        };
                                        setFormData({ ...formData, treatmentPlan: newPlan });
                                      }}
                                    >
                                      <option value="">Custom Plan...</option>
                                      {services.filter(s => s.serviceType === 'Treatment').map(s => (
                                        <option key={s.id} value={s.id}>{s.name} — Birr {s.price}</option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="md:col-span-4 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Estimated Cost (Birr)</label>
                                    <div className="relative">
                                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-black">Br</span>
                                      <input
                                        type="number"
                                        value={item.estimatedCost}
                                        onChange={e => {
                                          const newPlan = [...formData.treatmentPlan];
                                          newPlan[idx].estimatedCost = parseFloat(e.target.value);
                                          setFormData({ ...formData, treatmentPlan: newPlan });
                                        }}
                                        className="w-full p-3 pl-6 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                      />
                                    </div>
                                  </div>

                                  <div className="md:col-span-2 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Discount (Birr)</label>
                                    <div className="relative">
                                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-[10px] font-black">Br</span>
                                      <input
                                        type="number"
                                        value={item.discount || 0}
                                        onChange={e => {
                                          const newPlan = [...formData.treatmentPlan];
                                          newPlan[idx].discount = parseFloat(e.target.value) || 0;
                                          setFormData({ ...formData, treatmentPlan: newPlan });
                                        }}
                                        className="w-full p-3 pl-6 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-xs font-bold"
                                      />
                                    </div>
                                  </div>

                                  <div className="md:col-span-2 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Priority</label>
                                    <select
                                      value={item.priority}
                                      onChange={e => {
                                        const newPlan = [...formData.treatmentPlan];
                                        newPlan[idx].priority = e.target.value as any;
                                        setFormData({ ...formData, treatmentPlan: newPlan });
                                      }}
                                      className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-blue/10 outline-none text-[10px] font-black uppercase tracking-widest"
                                    >
                                      <option value="Low">Low</option>
                                      <option value="Medium">Medium</option>
                                      <option value="High">High</option>
                                    </select>
                                  </div>

                                  <div className="md:col-span-2 space-y-2">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Planned Total</label>
                                    <div className="w-full p-3 bg-gray-100 border border-gray-200 rounded-xl text-xs font-black text-gray-900 text-center">
                                      Birr {total}
                                    </div>
                                  </div>

                                  <div className="md:col-span-2 space-y-2 flex items-end">
                                    <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Taken</label>
                                    <div className="flex items-center gap-2">
                                      <input
                                        type="checkbox"
                                        checked={!!item.taken}
                                        onChange={e => {
                                          const newPlan = [...formData.treatmentPlan];
                                          newPlan[idx].taken = e.target.checked;
                                          setFormData({ ...formData, treatmentPlan: newPlan });
                                        }}
                                      />
                                      <span className="text-[10px] font-bold text-gray-600">{item.taken ? "Taken" : "Not Taken"}</span>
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
                                      className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-xs font-bold"
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeConsultSection === 'prescriptions' && (
                    <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-gray-900">Prescriptions</h3>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Add medications and dosage instructions</p>
                      </div>
                      <div className="space-y-4">
                        {formData.medications.map((med, idx) => (
                          <div key={idx} className="p-6 bg-gray-50 border border-gray-100 rounded-2xl grid grid-cols-1 md:grid-cols-12 gap-4 relative group animate-in slide-in-from-bottom-2 duration-200">
                            <button
                              type="button"
                              onClick={() => {
                                const newMeds = [...formData.medications];
                                newMeds.splice(idx, 1);
                                setFormData({ ...formData, medications: newMeds });
                              }}
                              className="absolute -top-2 -right-2 bg-white h-8 w-8 rounded-full border border-gray-100 text-gray-400 hover:text-gray-900 transition-all shadow-sm flex items-center justify-center opacity-0 group-hover:opacity-100"
                            >
                              <Trash2Icon size={14} />
                            </button>
                            <div className="md:col-span-5 space-y-2">
                              <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Drug / Medicine Name</label>
                              <input
                                placeholder="e.g. Amoxicillin 500mg"
                                value={med.drug || ""}
                                onChange={e => {
                                  const newMeds = [...formData.medications];
                                  newMeds[idx].drug = e.target.value;
                                  setFormData({ ...formData, medications: newMeds });
                                }}
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-red/10 focus:border-red outline-none text-xs font-bold transition-all"
                              />
                            </div>
                            <div className="md:col-span-7 space-y-2">
                              <label className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Dosage Instructions</label>
                              <input
                                placeholder="e.g. 500mg — 3 times daily for 7 days"
                                value={med.dosage || ""}
                                onChange={e => {
                                  const newMeds = [...formData.medications];
                                  newMeds[idx].dosage = e.target.value;
                                  setFormData({ ...formData, medications: newMeds });
                                }}
                                className="w-full p-3 bg-white border border-gray-200 rounded-xl focus:ring-4 focus:ring-red/10 focus:border-red outline-none text-xs font-bold transition-all"
                              />
                            </div>
                          </div>
                        ))}
                        {formData.medications.length === 0 && (
                          <div className="py-12 text-center border-2 border-dashed border-gray-100 rounded-2xl text-[10px] font-bold text-gray-400">
                            No medications added yet. Click below to prescribe.
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, medications: [...formData.medications, { drug: "", dosage: "" }] })}
                          className="flex items-center gap-2 px-5 py-3 bg-gray-900 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:opacity-90 transition-all hover:scale-105 shadow-sm"
                        >
                          <PlusIcon size={14} /> Add Medication
                        </button>
                      </div>
                    </div>
                  )}

                  {activeConsultSection === 'attachments' && (
                    <div className="max-w-3xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-gray-900">Clinical Attachments</h3>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Upload X-rays, images, or other clinical documents</p>
                      </div>
                      <div
                        className="border-2 border-dashed border-gray-200 rounded-3xl p-12 text-center hover:border-gray-400 hover:bg-gray-50 transition-all cursor-pointer group"
                        onClick={() => document.getElementById('file-upload-input')?.click()}
                        onDragOver={e => { e.preventDefault(); }}
                        onDrop={e => {
                          e.preventDefault();
                          const dropped = Array.from(e.dataTransfer.files);
                          setFormData({ ...formData, files: [...formData.files, ...dropped] });
                        }}
                      >
                        <UploadCloudIcon size={40} className="mx-auto text-gray-300 group-hover:text-gray-900 transition-colors mb-4" />
                        <p className="text-sm font-black text-gray-400 group-hover:text-gray-900 transition-colors">Drop files here or click to browse</p>
                        <p className="text-[10px] font-bold text-gray-300 mt-1">Supports: PNG, JPG, PDF, DICOM</p>
                        <input
                          id="file-upload-input"
                          type="file"
                          multiple
                          accept="image/*,.pdf,.dcm"
                          className="hidden"
                          onChange={e => {
                            const selected = Array.from(e.target.files || []);
                            setFormData({ ...formData, files: [...formData.files, ...selected] });
                            e.target.value = "";
                          }}
                        />
                      </div>
                      {formData.files.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">{formData.files.length} File(s) Queued</p>
                          <div className="space-y-2">
                            {formData.files.map((file, idx) => (
                              <div key={idx} className="flex items-center gap-4 p-4 bg-gray-50 border border-gray-100 rounded-2xl group/file animate-in slide-in-from-left-2 duration-200">
                                <div className="h-9 w-9 bg-white rounded-xl flex items-center justify-center border border-gray-100 shadow-sm text-gray-400 shrink-0">
                                  <FileTextIcon size={16} />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <p className="text-xs font-black text-gray-700 truncate">{file.name}</p>
                                  <p className="text-[9px] font-bold text-gray-400 mt-0.5">{(file.size / 1024).toFixed(1)} KB</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newFiles = [...formData.files];
                                    newFiles.splice(idx, 1);
                                    setFormData({ ...formData, files: newFiles });
                                  }}
                                  className="p-2 text-gray-300 hover:text-gray-900 transition-all opacity-0 group-hover/file:opacity-100 rounded-lg hover:bg-gray-100"
                                >
                                  <Trash2Icon size={14} />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {activeConsultSection === 'urgency' && (
                    <div className="max-w-2xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-gray-900">Visit Urgency</h3>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Classify the clinical priority of this visit</p>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        {([
                          { value: 'Routine', label: 'Routine', desc: 'Standard appointment, no immediate risk', color: 'gray-400', bg: 'bg-gray-50', border: 'border-gray-200' },
                          { value: 'Urgent', label: 'Urgent', desc: 'Requires prompt attention within hours', color: 'gray-600', bg: 'bg-gray-100', border: 'border-gray-400' },
                          { value: 'Emergency', label: 'Emergency', desc: 'Immediate treatment required', color: 'gray-900', bg: 'bg-gray-200', border: 'border-gray-900' },
                        ] as const).map(opt => (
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
                    </div>
                  )}


                  {activeConsultSection === 'appointment' && (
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
                  )}

                  {activeConsultSection === 'lab' && (
                    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300">
                      <div className="space-y-1">
                        <h3 className="text-2xl font-black text-gray-900">Lab Diagnostics</h3>
                        <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">View recent lab results and investigations</p>
                      </div>

                      <div className="space-y-6">
                        <div className="flex flex-col gap-4">
                          <div className="space-y-1">
                            <h4 className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Request Lab Investigation</h4>
                            <p className="text-[10px] font-bold text-gray-400 capitalize">Select services to request from the laboratory</p>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="relative">
                              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                              <select
                                className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-gray-100 focus:border-gray-400 outline-none text-sm font-bold appearance-none"
                                onChange={(e) => {
                                  if (e.target.value) {
                                    const serviceId = parseInt(e.target.value);
                                    if (!formData.selectedServices.includes(serviceId)) {
                                      setFormData({
                                        ...formData,
                                        selectedServices: [...formData.selectedServices, serviceId]
                                      });
                                    }
                                    e.target.value = "";
                                  }
                                }}
                              >
                                <option value="">Select Lab Service...</option>
                                {(() => {
                                  const hasType = services.some(s => s.serviceType);
                                  const labServices = hasType
                                    ? services.filter(s => s.serviceType === "Lab")
                                    : services.filter(s => {
                                      const n = s.name.toLowerCase();
                                      return n.includes("lab") || n.includes("blood") || n.includes("x-ray") || n.includes("urine") || n.includes("culture") || n.includes("biopsy");
                                    });
                                  return labServices.map(s => (
                                    <option key={s.id} value={s.id}>{s.name} — Birr {s.price}</option>
                                  ));
                                })()}
                              </select>
                            </div>

                            <div className="flex flex-wrap gap-2">
                              {formData.selectedServices.map(sid => {
                                const service = services.find(s => s.id === sid);
                                return (
                                  <div key={sid} className="flex items-center gap-2 px-3 py-1.5 bg-gray-100 border border-gray-200 rounded-full text-[10px] font-black text-gray-700 animate-in zoom-in-95">
                                    {service?.name}
                                    <button
                                      type="button"
                                      onClick={() => setFormData({
                                        ...formData,
                                        selectedServices: formData.selectedServices.filter(id => id !== sid)
                                      })}
                                      className="hover:text-gray-900 transition-colors"
                                    >
                                      <XIcon size={12} />
                                    </button>
                                  </div>
                                );
                              })}
                              {formData.selectedServices.length === 0 && (
                                <p className="text-[10px] font-bold text-gray-300 italic py-2">No services selected for request</p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}



                </div>
              </div>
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
                  <button type="button" onClick={() => { setCreatingForPatient(null); resetForm(); }} className="px-6 py-3 font-bold text-sm text-gray-400 hover:text-gray-600 transition-colors">Cancel</button>
                  <button disabled={submitting} type="submit" className="bg-gray-900 text-white px-10 py-4 rounded-xl font-black text-sm shadow-xl shadow-black/10 hover:opacity-90 active:scale-95 transition-all flex items-center gap-2 disabled:bg-gray-300">
                    {submitting ? <Loader2 className="animate-spin h-5 w-5" /> : <SaveIcon size={20} />}
                    {editingRecord ? 'Save Changes' : 'Submit Consultation'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )
      }

      {/* Medical Certificate Modal */}
      {(() => {
        const certPatient = viewingPatient || creatingForPatient;
        return isCertificateModalOpen && certPatient && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl flex flex-col relative animate-in zoom-in-95 duration-200 overflow-hidden">
              <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-gray-50">
                <div>
                  <h3 className="text-xl font-black text-gray-900">Clinical Certificate</h3>
                  <p className="text-xs font-bold text-gray-400">Issue documentation for {certPatient.firstName}</p>
                </div>
                <button type="button" onClick={resetCertificateForm} className="p-3 hover:bg-white rounded-2xl transition-all"><XIcon size={20} /></button>
              </div>

              <div className="p-8 space-y-6 overflow-y-auto max-h-[70vh]">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Certificate Type</label>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {(['Medical Certificate', 'Referral', 'Prescription'] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setCertificateData({ ...certificateData, type: t })}
                        className={`py-3 px-2 rounded-xl text-[10px] font-black uppercase tracking-widest border transition-all ${certificateData.type === t ? 'bg-gray-900 text-white border-gray-900 shadow-lg shadow-black/10' : 'bg-gray-50 text-gray-400 border-gray-100 hover:border-gray-200'}`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>



                {certificateData.type === 'Referral' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Refer to Facility/Specialist</label>
                    <input placeholder="e.g. St. Paul Hospital - Maxillofacial Dept" className="w-full p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold focus:bg-white focus:border-gray-900 outline-none transition-all" value={certificateData.referralTo} onChange={e => setCertificateData({ ...certificateData, referralTo: e.target.value })} />
                  </div>
                )}

                {certificateData.type === 'Prescription' && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Medications List</label>
                      <button
                        type="button"
                        onClick={() => setCertificateData({
                          ...certificateData,
                          medications: [...certificateData.medications, { drug: "", dosage: "" }]
                        })}
                        className="p-2 bg-gray-100 text-gray-900 rounded-lg hover:bg-gray-200 transition-all font-black text-[9px] uppercase tracking-widest"
                      >
                        + Add Drug
                      </button>
                    </div>
                    <div className="space-y-3">
                      {certificateData.medications.map((med, idx) => (
                        <div key={idx} className="flex gap-3 items-start animate-in slide-in-from-right-4 duration-200">
                          <input
                            placeholder="Drug Name (e.g. Amoxicillin)"
                            className="flex-1 p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold focus:bg-white focus:border-gray-900 outline-none"
                            value={med.drug}
                            onChange={e => {
                              const newMeds = [...certificateData.medications];
                              newMeds[idx].drug = e.target.value;
                              setCertificateData({ ...certificateData, medications: newMeds });
                            }}
                          />
                          <input
                            placeholder="Dosage (e.g. 500mg 3x/day)"
                            className="flex-1 p-3 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold focus:bg-white focus:border-gray-900 outline-none"
                            value={med.dosage}
                            onChange={e => {
                              const newMeds = [...certificateData.medications];
                              newMeds[idx].dosage = e.target.value;
                              setCertificateData({ ...certificateData, medications: newMeds });
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => setCertificateData({
                              ...certificateData,
                              medications: certificateData.medications.filter((_, i) => i !== idx)
                            })}
                            className="p-3 text-gray-400 hover:text-gray-900 transition-all"
                          >
                            <XIcon size={16} />
                          </button>
                        </div>
                      ))}
                      {certificateData.medications.length === 0 && (
                        <p className="text-center py-4 border-2 border-dashed border-gray-100 rounded-2xl text-[10px] font-bold text-gray-400">No medications added to prescription</p>
                      )}
                    </div>
                  </div>
                )}

                {certificateData.type !== 'Prescription' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Diagnosis / Findings</label>
                    <textarea placeholder="Clinical justification for this certificate..." className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold focus:bg-white focus:border-gray-900 outline-none min-h-[80px]" value={certificateData.diagnosis || ""} onChange={e => setCertificateData({ ...certificateData, diagnosis: e.target.value })} />
                  </div>
                )}

                {certificateData.type !== 'Prescription' && (
                  <div className="space-y-1">
                    <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Recommendations</label>
                    <textarea placeholder="Bed rest, light duties, specific care instructions..." className="w-full p-4 bg-gray-50 border border-gray-100 rounded-xl text-xs font-bold focus:bg-white focus:border-gray-900 outline-none min-h-[80px]" value={certificateData.recommendations || ""} onChange={e => setCertificateData({ ...certificateData, recommendations: e.target.value })} />
                  </div>
                )}

                <div className="flex gap-2 pt-4 items-end">
                  <button onClick={resetCertificateForm} className="px-6 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-200 transition-all active:scale-95">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCreateCertificate(certPatient, certificateData.recordId)}
                    className="px-5 py-4 bg-gray-100 text-gray-900 border border-gray-200 rounded-2xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-gray-200 transition-all"
                  >
                    <SaveIcon size={14} /> Save
                  </button>
                  <button
                    type="button"
                    onClick={() => handlePrintCertificate(certificateData, certPatient)}
                    className="flex-1 py-4 bg-gray-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-black transition-all shadow-lg shadow-black/10"
                  >
                    <EyeIcon size={14} /> View & Print
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Transfer Modal */}
      {isTransferModalOpen && viewingPatient && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl flex flex-col relative animate-in zoom-in-95 duration-200 overflow-hidden">
            <div className="p-8 border-b border-gray-100 flex justify-between items-center bg-brand-orange/5">
              <div>
                <h3 className="text-xl font-black text-brand-dark">Transfer Patient</h3>
                <p className="text-xs font-bold text-gray-400">Reassign {viewingPatient.firstName} to a colleague</p>
              </div>
              <button type="button" onClick={() => setIsTransferModalOpen(false)} className="p-3 hover:bg-white rounded-2xl transition-all"><XIcon size={20} /></button>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-3">
                <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Select Receiving Doctor</label>
                <div className="relative">
                  <UserIcon className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <select
                    className="w-full pl-10 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-xl focus:ring-4 focus:ring-brand-orange/10 outline-none text-sm font-bold appearance-none transition-all"
                    value={transferDoctorId}
                    onChange={(e) => setTransferDoctorId(e.target.value)}
                  >
                    <option value="">Choose Physician...</option>
                    {doctors?.filter(d => d.id !== doctorId).map(doc => (
                      <option key={doc.id} value={doc.id}>{doc.username}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="p-4 bg-brand-orange/10 border border-brand-orange/20 rounded-2xl flex gap-4 items-start">
                <div className="p-2 bg-white rounded-lg text-brand-orange shadow-sm"><ActivityIcon size={16} /></div>
                <p className="text-[11px] font-bold text-brand-orange-dark leading-relaxed">Transferring will move all medical history, lab results, and future appointments to the selected doctor's roster.</p>
              </div>
              <div className="flex gap-4 pt-4">
                <button
                  onClick={() => setIsTransferModalOpen(false)}
                  className="flex-1 py-4 bg-gray-100 text-gray-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-gray-200 transition-all active:scale-95"
                >
                  Cancel
                </button>
                <button
                  disabled={isTransferring || !transferDoctorId}
                  onClick={handleTransfer}
                  className="flex-[2] py-4 bg-black text-white rounded-2xl text-[10px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-opacity-90 transition-all shadow-xl shadow-black/20 active:scale-95 disabled:bg-gray-200"
                >
                  {isTransferring ? <Loader2 className="animate-spin h-4 w-4" /> : <ArrowLeftRight size={16} />}
                  {isTransferring ? 'Processing...' : 'Confirm Transfer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Intake Profile Viewer - Removed edit modal as it moves to registration */}
    </div>
  );
}
