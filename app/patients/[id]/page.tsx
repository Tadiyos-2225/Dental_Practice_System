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
  FileText,
} from "lucide-react";

/* -------------------------------------------------------------------------- */
/*                                   TYPES                                    */
/* -------------------------------------------------------------------------- */

interface Doctor {
  id: string;
  username?: string | null;
  firstName?: string | null;
  lastName?: string | null;
}

interface Service {
  id: number;
  name?: string | null;
  price?: string | null;
  status?: string | null;
  description?: string | null;
}

interface DocumentFile {
  filename: string;
  url: string;
}

interface MedicalRecord {
  id: string;
  description?: string | null;
  prescribedMedicine?: string | null;
  dosage?: string | null;
  doctor?: Doctor | null;
  services?: Service[];
  documents?: DocumentFile[] | null;
  files?: DocumentFile[] | null;
  createdAt: string;
}

interface MedicalHistoryResponse {
  count: number;
  histories: MedicalRecord[];
}

interface Appointment {
  id: string;
  appointmentDate: string;
  status: string;
}

interface Payment {
  id: string;
  amount: number;
  paymentDate: string;
  method: string;
}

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
}

/* -------------------------------------------------------------------------- */
/*                                  HELPERS                                   */
/* -------------------------------------------------------------------------- */

const formatDate = (date?: string | null, includeTime = false) =>
  date
    ? new Date(date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        ...(includeTime ? { hour: "2-digit", minute: "2-digit" } : {}),
      })
    : "N/A";

const truncate = (text?: string | null, length = 100) =>
  text ? (text.length > length ? text.slice(0, length) + "..." : text) : "N/A";

const getFullName = (first?: string | null, last?: string | null) =>
  first || last ? `${first ?? ""} ${last ?? ""}`.trim() : "N/A";

/* -------------------------------------------------------------------------- */
/*                              UI COMPONENTS                                 */
/* -------------------------------------------------------------------------- */

function Detail({
  label,
  value,
  fullWidth = false,
}: {
  label: string;
  value?: string | null;
  fullWidth?: boolean;
}) {
  return (
    <div
      className={`flex flex-col border-b border-gray-100 pb-1 ${
        fullWidth ? "col-span-3" : ""
      }`}
    >
      <span className="text-gray-500 text-xs font-semibold">{label}</span>
      <span className="text-gray-900 font-medium break-words text-sm">
        {value || "N/A"}
      </span>
    </div>
  );
}

function Card({
  title,
  icon,
  children,
}: {
  title: string;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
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
  const totalPayments =
    patient.payments?.reduce((sum, p) => sum + (p.amount || 0), 0) || 0;

  const latestPayment = patient.payments?.[0];

  return (
    <div className="p-6 bg-white rounded-xl border border-gray-200">
      <h2 className="text-2xl font-bold text-blue-700 border-b-2 border-blue-100 pb-2 mb-4 flex items-center gap-2">
        <ListChecks className="w-6 h-6" /> Comprehensive Patient Summary
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-x-6 gap-y-4 text-gray-800 text-sm mb-6 pb-4 border-b border-gray-200">
        <div className="space-y-1">
          <h3 className="font-bold text-base text-gray-600 mb-1">
            Personal Details
          </h3>
          <Detail
            label="Name"
            value={getFullName(patient.firstName, patient.lastName)}
          />
          <Detail label="Card Number" value={patient.cardNumber} />
          <Detail label="Date of Birth" value={formatDate(patient.dateOfBirth)} />
          <Detail label="Phone" value={patient.phoneNumber} />
        </div>

        <div className="space-y-1">
          <h3 className="font-bold text-base text-gray-600 mb-1">
            Status & Medical
          </h3>
          <Detail label="Current Status" value={patient.status} />
          <Detail
            label="Doctor"
            value={getFullName(
              patient.assignedDoctor?.firstName,
              patient.assignedDoctor?.lastName
            )}
          />
          <Detail
            label="Allergies"
            value={patient.allergies?.length ? patient.allergies.join(", ") : "None"}
          />
          <Detail label="Medical History" value={truncate(patient.medicalHistory)} />
        </div>

        <div className="space-y-1">
          <h3 className="font-bold text-base text-gray-600 mb-1">
            Financial Overview
          </h3>
          <Detail label="Total Payments" value={`$${totalPayments.toFixed(2)}`} />
          <Detail
            label="Latest Payment"
            value={latestPayment ? formatDate(latestPayment.paymentDate) : "N/A"}
          />
          <Detail label="Service End Date" value={formatDate(patient.serviceEndDate)} />
          <Detail label="Joined Date" value={formatDate(patient.createdAt)} />
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                            MEDICAL RECORD CARD                              */
/* -------------------------------------------------------------------------- */

function MedicalRecordCard({ record }: { record: MedicalRecord }) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 shadow-sm space-y-4">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-2">
        <div>
          <h3 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Stethoscope className="w-5 h-5 text-blue-600" />
            Visit on {formatDate(record.createdAt, true)}
          </h3>
          <p className="text-sm text-gray-500">
            Doctor: {record.doctor?.username || getFullName(record.doctor?.firstName, record.doctor?.lastName)}
          </p>
        </div>
      </div>

      {/* Clinical Info */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
        <Detail label="Diagnosis / Description" value={record.description} fullWidth />
        <Detail label="Prescribed Medicine" value={record.prescribedMedicine} />
        <Detail label="Dosage" value={record.dosage} />
      </div>

      {/* Services */}
      <div>
        <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
          <ListChecks className="w-4 h-4 text-green-600" />
          Requested Services
        </h4>

        {record.services && record.services.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="min-w-full border border-gray-200 rounded-lg overflow-hidden text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 border-b text-left font-semibold">Service</th>
                  <th className="px-3 py-2 border-b text-left font-semibold">Price</th>
                  <th className="px-3 py-2 border-b text-left font-semibold">Status</th>
                  <th className="px-3 py-2 border-b text-left font-semibold">Description</th>
                </tr>
              </thead>
              <tbody>
                {record.services.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-50">
                    <td className="px-3 py-2 border-b">{s.name || "N/A"}</td>
                    <td className="px-3 py-2 border-b">
                      {s.price ? `$${Number(s.price).toFixed(2)}` : "N/A"}
                    </td>
                    <td className="px-3 py-2 border-b">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          s.status === "Completed"
                            ? "bg-green-100 text-green-700"
                            : s.status === "Pending"
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {s.status || "Unknown"}
                      </span>
                    </td>
                    <td className="px-3 py-2 border-b">
                      {s.description || "-"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic">No services requested.</p>
        )}
      </div>

      {/* Documents */}
      <div>
        <h4 className="font-semibold text-gray-700 mb-2 flex items-center gap-2">
          <FileText className="w-4 h-4 text-purple-600" />
          Attachments
        </h4>

        {record.documents && record.documents.length > 0 ? (
          <div className="flex flex-wrap gap-3">
            {record.documents.map((doc, idx) => {
              const isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(doc.filename);
              return (
                <div
                  key={idx}
                  className="border rounded-lg p-3 w-44 bg-gray-50 hover:bg-gray-100 transition"
                >
                  {isImage ? (
                    <img
                      src={`${BASE_API_URL}${doc.url}`}
                      alt={doc.filename}
                      className="h-24 w-full object-cover rounded mb-2"
                    />
                  ) : (
                    <div className="h-24 flex items-center justify-center bg-white border rounded mb-2 text-gray-400">
                      <FileText className="w-8 h-8" />
                    </div>
                  )}

                  <p className="text-xs font-medium truncate mb-2">
                    {doc.filename}
                  </p>

                  <div className="flex gap-2">
                    <a
                      href={`${BASE_API_URL}${doc.url}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs px-2 py-1 rounded bg-blue-600 text-white hover:bg-blue-700 transition"
                    >
                      Preview
                    </a>
                    <a
                      href={`${BASE_API_URL}${doc.url}`}
                      download
                      className="text-xs px-2 py-1 rounded bg-gray-600 text-white hover:bg-gray-700 transition"
                    >
                      Download
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500 italic">No documents uploaded.</p>
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                MAIN PAGE                                   */
/* -------------------------------------------------------------------------- */

export default function PatientViewPage() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const router = useRouter();

  const [patient, setPatient] = useState<PatientDetails | null>(null);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);
  const [error, setError] = useState<string | null>(null);
  const summaryRef = useRef<HTMLDivElement>(null);

  /* ---------------------- Simulated logged-in doctor ---------------------- */
  useEffect(() => {
    setCurrentDoctor({ id: "doctor-123", firstName: "John", lastName: "Doe" });
  }, []);

  /* --------------------------- Fetch Patient ------------------------------ */
  useEffect(() => {
    const controller = new AbortController();

    const fetchPatient = async () => {
      if (!id) {
        setError("Missing patient ID in route.");
        toast.error("❌ Invalid patient ID.");
        setLoading(false);
        return;
      }

      try {
        const res = await fetch(`${BASE_API_URL}/patients/${id}`, {
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
        });

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`HTTP ${res.status}: ${body}`);
        }

        const data: PatientDetails = await res.json();
        setPatient(data);
        setError(null);
      } catch (err: any) {
        if (err.name === "AbortError") return;
        console.error("Failed to fetch patient:", err);
        setError("Unable to load patient details.");
        setPatient(null);
        toast.error("❌ Failed to fetch patient details.");
      }
    };

    fetchPatient();
    return () => controller.abort();
  }, [id]);

  /* ----------------------- Fetch Medical Records -------------------------- */
  useEffect(() => {
    const controller = new AbortController();

    const fetchMedicalRecords = async () => {
      if (!id) return;

      try {
        const res = await fetch(`${BASE_API_URL}/patients/medhis/${id}`, {

          

          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
        });

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`HTTP ${res.status}: ${body}`);
        }

        const data: MedicalHistoryResponse = await res.json();
        setMedicalRecords(data.histories || []);
      } catch (err: any) {
        if (err.name === "AbortError") return;
        console.error("Failed to fetch medical records:", err);
        toast.error("❌ Failed to fetch medical records.");
        setMedicalRecords([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMedicalRecords();
    return () => controller.abort();
  }, [id]);

  /* ---------------------------- Permissions ------------------------------- */
  const canEditMedical =
    !!currentDoctor?.id &&
    !!patient?.assignedDoctor?.id &&
    currentDoctor.id === patient.assignedDoctor.id;

  /* -------------------------- PDF Download -------------------------------- */
  const handleDownloadPdfSummary = useCallback(async () => {
    if (!patient || !summaryRef.current) {
      toast.error("No patient data available for export.");
      return;
    }

    try {
      const canvas = await html2canvas(summaryRef.current, {
        scale: 2,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      const margin = 10;
      const pdfWidth = pdf.internal.pageSize.getWidth() - margin * 2;
      const scaleFactor = pdfWidth / canvas.width;
      const pdfHeight = canvas.height * scaleFactor;

      pdf.addImage(imgData, "PNG", margin, margin, pdfWidth, pdfHeight);
      pdf.save(
        `${patient.firstName ?? "Patient"}_${patient.lastName ?? ""}_Summary.pdf`
      );
      toast.success("✅ PDF downloaded successfully.");
    } catch (err) {
      console.error("PDF generation failed:", err);
      toast.error("❌ Failed to generate PDF.");
    }
  }, [patient]);

  const handlePrint = () => window.print();

  /* ------------------------------- UI STATES ------------------------------ */

  if (loading) {
    return (
      <div className="p-10 text-center text-blue-600 font-medium">
        Loading patient record...
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div className="p-10 text-center text-red-600">
        <p className="mb-4 font-semibold">{error || "Patient not found."}</p>
        <button
          onClick={() => router.push("/patients")}
          className="bg-gray-300 px-4 py-2 rounded hover:bg-gray-400 transition"
        >
          Back to Patients
        </button>
      </div>
    );
  }

  /* ------------------------------- RENDER -------------------------------- */

  return (
    <div className="max-w-7xl mx-auto bg-gray-50 min-h-screen p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 print:hidden">
        <h1 className="text-3xl font-bold text-gray-800 flex items-center gap-2">
          <User className="text-blue-600" />
          {getFullName(patient.firstName, patient.lastName)}
        </h1>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={handlePrint}
            className="flex items-center bg-gray-500 text-white px-4 py-2 rounded-lg shadow hover:bg-gray-600 transition"
          >
            <Printer className="w-5 h-5 mr-2" />
            Print
          </button>

          <button
            onClick={handleDownloadPdfSummary}
            className="flex items-center bg-teal-600 text-white px-4 py-2 rounded-lg shadow hover:bg-teal-700 transition"
          >
            <Download className="w-5 h-5 mr-2" />
            Download PDF
          </button>

          <button
            onClick={() => router.push("/patients")}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition"
          >
            Back to List
          </button>
        </div>
      </div>

      {/* Patient Summary */}
      <div ref={summaryRef}>
        <PatientSummaryCard patient={patient} />
      </div>

      {/* Detail Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Address */}
        <div className="lg:col-span-1 space-y-6">
          <Card title="Address" icon={<MapPin className="text-orange-600" />}>
            <Detail label="City" value={patient.city} />
            <Detail label="Subcity" value={patient.subcity} />
            <Detail label="House Number" value={patient.houseNumber} />
          </Card>
        </div>

        {/* Medical */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Medical History (General)" icon={<Heart className="text-red-600" />}>
            <Detail
              label="Allergies"
              value={patient.allergies?.length ? patient.allergies.join(", ") : "None"}
              fullWidth
            />
            <Detail
              label="General Medical History"
              value={truncate(patient.medicalHistory)}
              fullWidth
            />
            <Detail
              label="Dental History"
              value={truncate(patient.dentalHistory)}
              fullWidth
            />

            {canEditMedical && (
              <button
                onClick={() => router.push(`/patients/${patient.id}/edit-medical`)}
                className="mt-3 bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700 transition"
              >
                Edit Medical History
              </button>
            )}
          </Card>
        </div>
      </div>

      {/* ------------------------ MEDICAL RECORDS --------------------------- */}
      <div className="space-y-5">
        <h2 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
          <Stethoscope className="text-blue-600" />
          Medical Records ({medicalRecords.length})
        </h2>

        {medicalRecords.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-lg p-6 text-gray-500 text-sm">
            No medical records found for this patient.
          </div>
        ) : (
          <div className="space-y-6">
            {medicalRecords.map((record) => (
              <MedicalRecordCard key={record.id} record={record} />
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-6 text-xs text-gray-500 text-right print:hidden">
        Last Updated: {formatDate(patient.updatedAt, true)}
      </div>
    </div>
  );
}
