"use client";

import PaymentForm from "@/components/paymentForm";
import { BASE_API_URL } from "@/lib/api";
import { notFound } from "next/navigation";

// ---------------------
// 🧩 Interfaces
// ---------------------
interface PatientSummary {
  id: string;
  firstName: string;
  lastName: string;
}

interface ServiceSummary {
  id: string;
  name: string;
}

interface PaymentFull {
  id: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
    phoneNumber: string;
    gender: "Male" | "Female" ;
    dateOfBirth?: string;
    email?: string;
    cardNumber?: string;
    assignedDoctor?: { id: string; firstName: string; lastName: string };
    city?: string;
    subcity?: string;
    houseNumber?: string;
    allergies?: string[];
    medicalHistory?: string;
    dentalHistory?: string;
  };
  serviceId: string;
  amount: number;
  date: string;
}

// ---------------------
// 🚀 Data Fetching (Server Component functions)
// ---------------------
async function fetchPatientsList(): Promise<PatientSummary[]> {
  try {
    const res = await fetch(`${BASE_API_URL}/patients`);
    return res.ok ? res.json() : [];
  } catch (error) {
    console.error("Error fetching patients:", error);
    return [];
  }
}

async function fetchServicesList(): Promise<ServiceSummary[]> {
  try {
    const res = await fetch(`${BASE_API_URL}/services`);
    return res.ok ? res.json() : [];
  } catch (error) {
    console.error("Error fetching services:", error);
    return [];
  }
}

async function fetchPayment(id: string): Promise<PaymentFull | null> {
  try {
    const res = await fetch(`${BASE_API_URL}/payments/${id}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`Failed to fetch payment: ${res.statusText}`);
    return res.json();
  } catch (error) {
    console.error(`Error fetching payment ${id}:`, error);
    return null;
  }
}

// ---------------------
// ⚡ EditPaymentPage Component
// ---------------------
export default async function EditPaymentPage({ params }: { params: { id: string } }) {
  const paymentId = params.id;

  // Fetch all data in parallel
  const [patientsList, servicesList, paymentData] = await Promise.all([
    fetchPatientsList(),
    fetchServicesList(),
    fetchPayment(paymentId),
  ]);

  if (!paymentData) return notFound();

  // Map PaymentFull.patient to initialData expected by PatientForm
  const initialData = {
    firstName: paymentData.patient.firstName,
    lastName: paymentData.patient.lastName,
    phoneNumber: paymentData.patient.phoneNumber,
    gender: paymentData.patient.gender,
    dateOfBirth: paymentData.patient.dateOfBirth || "",
    email: paymentData.patient.email || "",
    cardNumber: paymentData.patient.cardNumber || "",
    assignedDoctorId: paymentData.patient.assignedDoctor?.id || "",
    city: paymentData.patient.city || "",
    subcity: paymentData.patient.subcity || "",
    houseNumber: paymentData.patient.houseNumber || "",
    allergies: paymentData.patient.allergies?.join(",") || "",
    medicalHistory: paymentData.patient.medicalHistory || "",
    dentalHistory: paymentData.patient.dentalHistory || "",
  };

  return (
    <div className="p-6">
      <PaymentForm
        patientsList={patientsList}
        servicesList={servicesList}
        initialData={initialData}
      />
    </div>
  );
}
