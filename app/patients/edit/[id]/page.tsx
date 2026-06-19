"use client";

import PatientForm from "@/components/patientForm";
import { BASE_API_URL, authFetch } from "@/lib/api";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

// ---------------------
// 🧩 Interface
// ---------------------
interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  age: number | null;
  gender: "Male" | "Female" | "Other";
  phoneNumber: string;
  email: string;
  address: string;
}

// ---------------------
// 🌐 Page Component
// ---------------------
export default function EditPatientPage() {
  const params = useParams();
  const id = params?.id as string;
  const [patient, setPatient] = useState<Patient | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const res = await authFetch(`${BASE_API_URL}/patients/${id}`);
        if (res.status === 404) {
          setLoading(false);
          return;
        }
        if (!res.ok) throw new Error();
        const data = await res.json();
        setPatient(data);
      } catch (error) {
        console.error("Error fetching patient:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex items-center justify-center min-h-screen px-6">
        <div className="text-center rounded-3xl border border-slate-200 bg-white p-10 shadow-lg">
          <h2 className="text-2xl font-bold text-gray-900">Patient not found</h2>
          <p className="mt-3 text-sm text-gray-500">The requested patient record could not be loaded. Please return to the patients list and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <section className="p-6">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Edit Patient</h1>
        <p className="text-gray-500 mt-1">
          Update information for{" "}
          <span className="font-semibold text-gray-700">
            {patient.firstName} {patient.lastName}
          </span>
        </p>
      </header>

      {/* 🧾 Reusable Form Component */}
      <PatientForm patientId ={id} initialData={patient} />
    </section>
  );
}
