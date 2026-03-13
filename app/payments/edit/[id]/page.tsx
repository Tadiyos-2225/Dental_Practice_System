"use client";

import PaymentForm from "@/components/paymentForm";
import toast from "react-hot-toast";
import { BASE_API_URL, authFetch } from "@/lib/api";
import { notFound, useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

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
    gender: "Male" | "Female";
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
// ⚡ EditPaymentPage Component
// ---------------------
export default function EditPaymentPage() {
  const params = useParams();
  const paymentId = params?.id as string;

  const [patientsList, setPatientsList] = useState<PatientSummary[]>([]);
  const [servicesList, setServicesList] = useState<ServiceSummary[]>([]);
  const [paymentData, setPaymentData] = useState<PaymentFull | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadAllData = async () => {
      if (!paymentId) return;
      try {
        const [patientsRes, servicesRes, paymentRes] = await Promise.all([
          authFetch(`${BASE_API_URL}/patients`),
          authFetch(`${BASE_API_URL}/services`),
          authFetch(`${BASE_API_URL}/payments/${paymentId}`)
        ]);

        if (paymentRes.status === 404) {
          setLoading(false);
          return;
        }

        const [patients, services, payment] = await Promise.all([
          patientsRes.ok ? patientsRes.json() : [],
          servicesRes.ok ? servicesRes.json() : [],
          paymentRes.ok ? paymentRes.json() : null
        ]);

        setPatientsList(patients);
        setServicesList(services);
        setPaymentData(payment);
      } catch (error) {
        toast.error("Failed to load payment edit data.");
      } finally {
        setLoading(false);
      }
    };
    loadAllData();
  }, [paymentId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue" />
      </div>
    );
  }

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
      <div className="max-w-4xl mx-auto">
        <PaymentForm
          patientsList={patientsList}
          servicesList={servicesList}
          initialData={initialData}
        />
      </div>
    </div>
  );
}
