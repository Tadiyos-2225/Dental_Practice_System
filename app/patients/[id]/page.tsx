"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { BASE_API_URL } from "@/lib/api"; 
import toast from "react-hot-toast";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  Download,
  Printer,
  Calendar,
  DollarSign,
  User,
  MapPin,
  Heart,
  Stethoscope,
  ListChecks,
} from "lucide-react";

// --------------------- Interfaces ---------------------
interface Doctor { id: string; firstName?: string | null; lastName?: string | null; }
interface Service { id: string; name?: string | null; }
interface Appointment { id: string; appointmentDate: string; status: string; service: Service | null; }
interface Payment { id: string; amount: number; paymentDate: string; method: string; }
interface ServiceTaken { serviceName?: string | null; appointmentDate: string; status: string; }

interface PatientDetails {
    id: string;
    firstName?: string | null;
    lastName?: string | null;
    gender?: string | null;
    dateOfBirth?: string | null;
    phoneNumber?: string | null;
    email?: string | null;
    cardNumber?: string | null;
    city?: string | null;
    subcity?: string | null;
    houseNumber?: string | null;
    allergies?: string[];
    medicalHistory?: string | null;
    dentalHistory?: string | null;
    serviceEndDate?: string | null;
    assignedDoctor?: Doctor | null; 
    createdAt?: string | null;
    updatedAt?: string | null;
    status?: string | null;
    appointments?: Appointment[]; 
    payments?: Payment[];
    servicesTaken?: ServiceTaken[]; 
}

// --------------------- Utilities ---------------------
const formatDate = (date?: string | null, includeTime = false) =>
  date ? new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }) : "N/A";

const truncate = (text?: string | null, length = 50) =>
  text ? (text.length > length ? text.slice(0, length) + "..." : text) : "N/A";

const getFullName = (first?: string | null, last?: string | null) =>
  first || last ? `${first ?? ""} ${last ?? ""}`.trim() : "N/A";

// --------------------- Components ---------------------
function Detail({ label, value, fullWidth = false }: { label: string; value?: string | null; fullWidth?: boolean }) {
  return (
    <div className={`flex flex-col border-b border-gray-100 pb-1 ${fullWidth ? "col-span-3" : ""}`}>
      <span className="text-gray-500 text-xs font-semibold">{label}</span>
      <span className="text-gray-900 font-medium break-words text-sm">{value || "N/A"}</span>
    </div>
  );
}

function Card({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-xl p-5 border border-gray-200 shadow-sm">
      <h2 className="text-xl font-semibold mb-4 border-b pb-2 flex items-center gap-2">
        {icon} {title}
      </h2>
      <div className="grid grid-cols-2 gap-4">{children}</div>
    </div>
  );
}

function PatientSummaryCard({ patient }: { patient: PatientDetails }) {
  const totalPayments = patient.payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

  return (
    <div className="p-6 bg-white rounded-xl border border-gray-200">
      <h2 className="text-2xl font-bold text-blue-700 border-b-2 border-blue-100 pb-2 mb-4 flex items-center gap-2">
        <ListChecks className="w-6 h-6" /> Comprehensive Patient Summary
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-gray-800 text-sm mb-6 pb-4 border-b border-gray-200">
        <div className="space-y-1">
          <h3 className="font-bold text-base text-gray-600 mb-1">Personal Details</h3>
          <Detail label="Name" value={getFullName(patient.firstName, patient.lastName)} />
          <Detail label="Card Number" value={patient.cardNumber} />
          <Detail label="Date of Birth" value={formatDate(patient.dateOfBirth)} />
          <Detail label="Phone" value={patient.phoneNumber} />
        </div>
        <div className="space-y-1">
          <h3 className="font-bold text-base text-gray-600 mb-1">Status & Medical</h3>
          <Detail label="Current Status" value={patient.status} />
          <Detail label="Doctor" value={getFullName(patient.assignedDoctor?.firstName, patient.assignedDoctor?.lastName)} />
          <Detail label="Allergies" value={patient.allergies?.length ? patient.allergies.join(", ") : "None"} />
          <Detail label="Medical History" value={truncate(patient.medicalHistory)} />
        </div>
        <div className="space-y-1">
          <h3 className="font-bold text-base text-gray-600 mb-1">Financial Overview</h3>
          <Detail label="Total Payments" value={`$${totalPayments.toFixed(2)}`} />
          <Detail label="Latest Payment" value={patient.payments?.length ? formatDate(patient.payments[0].paymentDate) : "N/A"} />
          <Detail label="Service End Date" value={formatDate(patient.serviceEndDate)} />
          <Detail label="Joined Date" value={formatDate(patient.createdAt)} />
        </div>
      </div>
    </div>
  );
}

// --------------------- Main Page ---------------------
export default function PatientViewPage() {
  const { id } = useParams();
  const router = useRouter();
  const [patient, setPatient] = useState<PatientDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Simulate logged-in doctor; replace with actual auth logic
    setCurrentDoctor({ id: "doctor-123", firstName: "John", lastName: "Doe" });
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    const fetchPatient = async () => {
      try {
        const res = await fetch(`${BASE_API_URL}/patients/${id}`, { signal: controller.signal });
        if (!res.ok) throw new Error("Failed to fetch patient details");
        const data = await res.json();
        setPatient(data);
      } catch (err) {
        console.error(err);
        toast.error("❌ Error fetching patient details!");
      } finally { setLoading(false); }
    };

    if (id) fetchPatient();
    return () => controller.abort();
  }, [id]);

  const canEditMedical = currentDoctor?.id && patient?.assignedDoctor?.id === currentDoctor.id;

  const handleDownloadPdfSummary = useCallback(async () => {
    if (!patient || !summaryRef.current) return toast.error("No patient data available for PDF.");
    try {
      const canvas = await html2canvas(summaryRef.current, { scale: 2, backgroundColor: "#fff" });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const margin = 10;
      const pdfWidth = pdf.internal.pageSize.getWidth() - margin * 2;
      const scaleFactor = pdfWidth / canvas.width;
      const pdfHeight = canvas.height * scaleFactor;
      pdf.addImage(imgData, "PNG", margin, margin, pdfWidth, pdfHeight);
      pdf.save(`${patient.firstName}_${patient.lastName}_Summary.pdf`);
      toast.success("✅ PDF downloaded!");
    } catch (error) {
      console.error(error);
      toast.error("❌ Failed to generate PDF.");
    }
  }, [patient]);

  const handlePrint = () => window.print();

  if (loading) return <div className="p-8 text-center text-blue-600 font-medium">Loading patient record...</div>;
  if (!patient) return (
    <div className="p-8 text-center text-red-500">
      Patient not found.
      <button onClick={() => router.push("/patients")} className="ml-4 bg-gray-300 px-4 py-2 rounded hover:bg-gray-400">Back</button>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto bg-gray-50 min-h-screen p-8">
      {/* Header */}
      <div className="flex justify-between items-center mb-8 print:hidden">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <User className="text-blue-600" /> {getFullName(patient.firstName, patient.lastName)}
        </h1>
        <div className="flex space-x-3">
          <button onClick={handlePrint} className="flex items-center bg-gray-500 text-white px-4 py-2 rounded-lg shadow hover:bg-gray-600 transition">
            <Printer className="w-5 h-5 mr-2" /> Print Page
          </button>
          <button onClick={handleDownloadPdfSummary} className="flex items-center bg-teal-600 text-white px-4 py-2 rounded-lg shadow hover:bg-teal-700 transition">
            <Download className="w-5 h-5 mr-2" /> Download PDF
          </button>
          <button onClick={() => router.push("/patients")} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition">
            Back to List
          </button>
        </div>
      </div>

      {/* Patient Summary */}
      <div ref={summaryRef}>
        <PatientSummaryCard patient={patient} />
      </div>

      {/* Detailed Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-1 space-y-6">
          <Card title="Address" icon={<MapPin className="text-orange-600" />}>
            <Detail label="City" value={patient.city} />
            <Detail label="Subcity" value={patient.subcity} />
            <Detail label="House Number" value={patient.houseNumber} />
          </Card>
        </div>
        <div className="lg:col-span-2 space-y-6">
          <Card title="Medical History" icon={<Heart className="text-red-600" />}>
            <Detail label="Allergies" value={patient.allergies?.length ? patient.allergies.join(", ") : "None"} fullWidth />
            <Detail label="General Medical History" value={truncate(patient.medicalHistory)} fullWidth />
            <Detail label="Dental History" value={truncate(patient.dentalHistory)} fullWidth />
            {canEditMedical && (
              <button
                onClick={() => router.push(`/patients/${patient.id}/edit-medical`)}
                className="mt-2 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
              >
                Edit Medical History
              </button>
            )}
          </Card>
        </div>
      </div>

      <div className="mt-6 text-xs text-gray-500 text-right print:hidden">
        Last Updated: {formatDate(patient.updatedAt, true)}
      </div>
    </div>
  );
}
