"use client";

import React, {
  useState,
  useEffect,
  useCallback,
  ChangeEvent,
  useRef,
} from "react";
import { useRouter, useParams } from "next/navigation";
import {
  Eye,
  FileText,
  Plus,
  BookOpen,
  Loader2,
  UploadCloud,
  X,
  FileIcon,
  Search,
} from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";
import Select from "react-select";

/* ===================== INTERFACES ===================== */

interface Patient {
  id: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  gender?: string;
  status?: string;
}

interface Service {
  id: number;
  name: string;
}

interface MedicalRecord {
  id: string;
  description: string | null;
  prescribedMedicine: string | null;
  dosage: string | null;
  createdAt: string;
  doctor: { username: string; id: string };
  services?: Service[];
  documents?: { filename: string; url: string }[];
}

/* ===================== COMPONENT ===================== */

export default function DoctorPatientPage() {
  const router = useRouter();
  const params = useParams();
  const doctorId = params?.doctorId as string;

  const BASE_URL = "http://localhost:9000";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  /* ---------------- STATE ---------------- */
  const [patients, setPatients] = useState<Patient[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [fetchingRecords, setFetchingRecords] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");

  const [newMedical, setNewMedical] = useState({
    description: "",
    prescribedMedicine: "",
    dosage: "",
    serviceIds: [] as number[],
    files: [] as File[],
  });

  /* ---------------- HELPERS ---------------- */
  const fullName = useCallback((p?: Patient) => {
    if (!p) return "—";
    const name = `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim();
    return name || "Unnamed Patient";
  }, []);

  /* ---------------- FETCH ---------------- */
  const fetchPatients = useCallback(async () => {
    try {
      const res = await axios.get(
        `${BASE_URL}/patients/assigned/${doctorId}`
      );
      setPatients(res.data || []);
    } catch {
      toast.error("Failed to load patients");
    } finally {
      setLoading(false);
    }
  }, [doctorId]);

  const fetchServices = useCallback(async () => {
    try {
      const res = await axios.get(`${BASE_URL}/services`);
      setServices(res.data || []);
    } catch (err) {
      console.error("Service fetch error", err);
    }
  }, []);

  const fetchMedicalRecords = async (patientId: string) => {
    setFetchingRecords(true);
    try {
      const res = await axios.get(
        `${BASE_URL}/patients/medhis/${patientId}`
      );
      setMedicalRecords(res.data.histories || res.data.records || []);
    } catch {
      toast.error("Could not retrieve medical history");
      setMedicalRecords([]);
    } finally {
      setFetchingRecords(false);
    }
  };

  /* ---------------- EFFECT ---------------- */
  useEffect(() => {
    if (doctorId) {
      fetchPatients();
      fetchServices();
    }
  }, [doctorId, fetchPatients, fetchServices]);

  /* ---------------- ACTIONS ---------------- */
  const handleSelectPatient = (p: Patient) => {
    setSelectedPatient(p);
    fetchMedicalRecords(p.id);
    setNewMedical({
      description: "",
      prescribedMedicine: "",
      dosage: "",
      serviceIds: [],
      files: [],
    });
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files) return;

    const allowedMimes = [
      "image/jpeg",
      "image/jpg",
      "image/png",
      "application/pdf",
      "application/vnd.ms-excel",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ];

    const selectedFiles = Array.from(e.target.files);
    const validFiles = selectedFiles.filter((f) =>
      allowedMimes.includes(f.type)
    );

    if (validFiles.length !== selectedFiles.length) {
      toast.error("Only JPG, PNG, PDF & Excel files allowed");
    }

    setNewMedical((prev) => ({
      ...prev,
      files: [...prev.files, ...validFiles],
    }));
  };

  const removeFile = (index: number) => {
    setNewMedical((prev) => ({
      ...prev,
      files: prev.files.filter((_, i) => i !== index),
    }));
  };

  const handleAddMedicalRecord = async () => {
    if (!selectedPatient) return;

    if (!newMedical.description.trim()) {
      toast.error("Description is required");
      return;
    }

    const formData = new FormData();
    formData.append("description", newMedical.description);
    formData.append("prescribedMedicine", newMedical.prescribedMedicine);
    formData.append("dosage", newMedical.dosage);
    formData.append("doctorId", doctorId);
    formData.append("serviceIds", JSON.stringify(newMedical.serviceIds));

    newMedical.files.forEach((file) =>
      formData.append("files", file)
    );

    setSaving(true);
    try {
      await axios.post(
        `${BASE_URL}/patients/medhis/${selectedPatient.id}`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );

      toast.success("Medical record saved");
      setNewMedical({
        description: "",
        prescribedMedicine: "",
        dosage: "",
        serviceIds: [],
        files: [],
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      fetchMedicalRecords(selectedPatient.id);
    } catch (err: any) {
      toast.error(
        err.response?.data?.message ||
          "Upload failed. Check backend config."
      );
    } finally {
      setSaving(false);
    }
  };

  /* ===================== UI ===================== */

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-6 md:px-8">
      <div className="max-w-7xl mx-auto space-y-8">

        {/* HEADER */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-900">
              Doctor Workspace
            </h1>
            <p className="text-sm text-slate-500">
              Manage patients and clinical records
            </p>
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search patients..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-sm focus:ring-2 focus:ring-blue-500 outline-none bg-white"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </header>

        {/* PATIENT LIST */}
        <div className="bg-white rounded-3xl border shadow-sm overflow-hidden">
          {loading ? (
            <div className="py-16 flex flex-col items-center text-slate-400">
              <Loader2 className="w-8 h-8 animate-spin mb-2 text-blue-500" />
              Loading patients...
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b">
                <tr>
                  <th className="p-4 text-left">Patient</th>
                  <th className="p-4 text-left">Phone</th>
                  <th className="p-4 text-left">Status</th>
                  <th className="p-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {patients
                  .filter((p) =>
                    fullName(p)
                      .toLowerCase()
                      .includes(searchTerm.toLowerCase())
                  )
                  .map((p) => (
                    <tr
                      key={p.id}
                      className={`hover:bg-blue-50 transition ${
                        selectedPatient?.id === p.id
                          ? "bg-blue-50"
                          : ""
                      }`}
                    >
                      <td className="p-4 font-medium">
                        {fullName(p)}
                      </td>
                      <td className="p-4">
                        {p.phoneNumber || "—"}
                      </td>
                      <td className="p-4">
                        <span className="px-2 py-1 rounded-full text-[10px] font-bold bg-slate-100">
                          {p.status || "Unknown"}
                        </span>
                      </td>
                      <td className="p-4 flex justify-center gap-2">
                        <button
                          onClick={() =>
                            router.push(`/patients/${p.id}`)
                          }
                          className="p-2 rounded-full hover:bg-slate-100"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleSelectPatient(p)}
                          className="p-2 rounded-full bg-blue-600 text-white"
                        >
                          <FileText className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          )}
        </div>

        {/* SELECTED PATIENT */}
        {selectedPatient && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

            {/* FORM */}
            <div className="lg:col-span-4 bg-white rounded-3xl border p-6 sticky top-6 h-fit">
              <h2 className="text-lg font-bold mb-4">
                Add Medical Entry
              </h2>

              <textarea
                className="w-full min-h-[100px] p-3 rounded-xl border mb-3"
                placeholder="Diagnosis / notes"
                value={newMedical.description}
                onChange={(e) =>
                  setNewMedical({
                    ...newMedical,
                    description: e.target.value,
                  })
                }
              />

              <input
                className="w-full p-3 rounded-xl border mb-3"
                placeholder="Medicine"
                value={newMedical.prescribedMedicine}
                onChange={(e) =>
                  setNewMedical({
                    ...newMedical,
                    prescribedMedicine: e.target.value,
                  })
                }
              />

              <input
                className="w-full p-3 rounded-xl border mb-3"
                placeholder="Dosage"
                value={newMedical.dosage}
                onChange={(e) =>
                  setNewMedical({
                    ...newMedical,
                    dosage: e.target.value,
                  })
                }
              />

              <Select
                isMulti
                options={services.map((s) => ({
                  value: s.id,
                  label: s.name,
                }))}
                placeholder="Select services"
                onChange={(opts) =>
                  setNewMedical({
                    ...newMedical,
                    serviceIds: opts
                      ? opts.map((o) => o.value)
                      : [],
                  })
                }
              />

              <div
                onClick={() => fileInputRef.current?.click()}
                className="mt-4 border-2 border-dashed rounded-xl p-4 text-center cursor-pointer hover:bg-blue-50"
              >
                <UploadCloud className="mx-auto mb-1" />
                <p className="text-xs text-slate-500">
                  Upload documents
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  className="hidden"
                  onChange={handleFileChange}
                />
              </div>

              {newMedical.files.map((f, i) => (
                <div
                  key={i}
                  className="flex justify-between items-center text-xs mt-2"
                >
                  {f.name}
                  <button onClick={() => removeFile(i)}>
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}

              <button
                disabled={saving}
                onClick={handleAddMedicalRecord}
                className="mt-6 w-full bg-blue-600 text-white py-3 rounded-xl font-bold"
              >
                {saving ? "Saving..." : "Save Record"}
              </button>
            </div>

            {/* HISTORY */}
            <div className="lg:col-span-8">
              <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                <BookOpen className="w-6 h-6 text-blue-600" /> Clinical History
              </h2>

              {fetchingRecords ? (
                <div className="flex flex-col items-center justify-center p-20 bg-white rounded-3xl border border-slate-100 shadow-sm">
                  <Loader2 className="animate-spin w-8 h-8 text-blue-500 mb-2" />
                  <p className="text-slate-400 text-sm font-medium">Loading history...</p>
                </div>
              ) : medicalRecords.length === 0 ? (
                <div className="text-center p-20 bg-white rounded-3xl border border-dashed border-slate-200 text-slate-400">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
                  <p className="font-medium">No medical records on file.</p>
                  <p className="text-xs">Select a patient and create an entry to get started.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {medicalRecords.map((r) => (
                    <div
                      key={r.id}
                      className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm hover:shadow-md transition-shadow"
                    >
                      {/* Description & Date */}
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <h3 className="font-bold text-slate-900 text-lg leading-tight">{r.description}</h3>
                          <p className="text-xs text-slate-400 font-medium mt-1">
                            {new Date(r.createdAt).toLocaleDateString(undefined, { dateStyle: 'long' })} at{" "}
                            {new Date(r.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="text-[10px] bg-slate-100 text-slate-600 px-3 py-1.5 rounded-full font-bold uppercase tracking-wider border border-slate-200">
                            Dr. {r.doctor?.username?.trim() || "Attending Physician"}
                          </span>
                        </div>
                      </div>

                      {/* Prescription & Dosage */}
                      {(r.prescribedMedicine || r.dosage) && (
                        <div className="bg-slate-50/80 rounded-2xl p-4 mb-4 flex flex-col sm:flex-row gap-6 border border-slate-100">
                          <div className="flex-1">
                            <p className="text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-widest">Prescription</p>
                            <p className="text-sm text-slate-700 font-semibold">{r.prescribedMedicine || "No medicine prescribed"}</p>
                          </div>
                          <div className="w-full sm:w-32">
                            <p className="text-[10px] uppercase text-slate-400 font-bold mb-1 tracking-widest">Dosage</p>
                            <p className="text-sm text-slate-700 font-semibold">{r.dosage || "N/A"}</p>
                          </div>
                        </div>
                      )}

                      {/* Services */}
                      {r.services && r.services.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-5">
                          {r.services.map((s) => (
                            <span key={s.id} className="text-[9px] bg-blue-50 text-blue-600 px-2.5 py-1 rounded-full font-bold border border-blue-100">
                              {s.name}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Documents / Attachments */}
                      {r.documents && r.documents.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-4 border-t border-slate-50">
                          {r.documents.map((doc, idx) => (
                            <a
                              key={idx}
                              href={`${BASE_URL}${doc.url}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-[11px] font-bold text-slate-700 hover:border-blue-500 hover:text-blue-600 transition shadow-sm group"
                            >
                              <FileIcon className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500" />
                              <span className="max-w-[120px] truncate">{doc.filename}</span>
                            </a>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
            

          </div>
        )}
      </div>
    </div>
  );
}
