import PatientForm from "@/components/patientForm";
import { BASE_API_URL } from "@/lib/api";
import { notFound } from "next/navigation";

// ---------------------
// 🧩 Interface
// ---------------------
interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: "Male" | "Female" | "Other";
  phoneNumber: string;
  email: string;
  address: string;
}

// ---------------------
// ⚙️ Fetch Utility
// ---------------------
async function fetchPatient(id: string): Promise<Patient | null> {
  try {
    const res = await fetch(`${BASE_API_URL}/patients/${id}`, {
      method: "GET",
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
      },
    });

    if (res.status === 404) return null;
    if (!res.ok) {
      console.error(`❌ Fetch failed (${res.status}): ${res.statusText}`);
      throw new Error("Failed to fetch patient data.");
    }

    const data = (await res.json()) as Patient;
    return data;
  } catch (error) {
    console.error(`⚠️ Error fetching patient ID ${id}:`, error);
    return null;
  }
}

// ---------------------
// 🌐 Page Component
// ---------------------
export default async function EditPatientPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  // 🧩 Await the params promise before using
  const { id } = await params;

  // ✅ Fetch patient
  const patient = await fetchPatient(id);

  if (!patient) return notFound();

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
      <PatientForm patientId={id} initialData={patient} />
    </section>
  );
}
