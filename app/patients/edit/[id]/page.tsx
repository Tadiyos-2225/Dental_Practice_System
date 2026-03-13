"use client";

import PatientForm from "@/components/patientForm";

// PatientForm reads the [id] param via useParams() and handles
// its own data fetching, loading state and form submission.
export default function EditPatientPage() {
  return <PatientForm />;
}
