// app/patients/new/page.tsx

import PatientForm from "@/components/patientForm"; // Adjust path as needed

export default function NewPatientPage() {
    return (
        <div className="p-6">
            <PatientForm />
        </div>
    );
}