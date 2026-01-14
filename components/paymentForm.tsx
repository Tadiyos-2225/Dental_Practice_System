"use client";

import React, { useEffect, useState } from "react";
import axios from "axios";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL
    ? `${process.env.NEXT_PUBLIC_API_URL}/payments`
    : "http://localhost:9000/payments";

const DOCTORS_API_URL =
  process.env.NEXT_PUBLIC_API_URL
    ? `${process.env.NEXT_PUBLIC_API_URL}/user/doctor`
    : "http://localhost:9000/user/doctor";

interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
}

export interface PatientFormData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  gender: "Male" | "Female" | "";
  dateOfBirth: string;
  email: string;
  cardNumber: string;
  assignedDoctorId: string;
  city: string;
  subcity: string;
  houseNumber: string;
  allergies: string;
  medicalHistory: string;
  dentalHistory: string;
}

// ✅ Updated Props interface to include lists for PaymentForm
interface PatientFormProps {
  patientId?: string;
  initialData?: Partial<PatientFormData>;
  patientsList?: { id: string; firstName: string; lastName: string }[];
  servicesList?: { id: string; name: string }[];
}

const initializeState = (initialData?: Partial<PatientFormData>): PatientFormData => ({
  firstName: initialData?.firstName || "",
  lastName: initialData?.lastName || "",
  phoneNumber: initialData?.phoneNumber || "",
  gender: (initialData?.gender || "") as PatientFormData["gender"],
  dateOfBirth: initialData?.dateOfBirth?.split("T")[0] || "",
  email: initialData?.email || "",
  cardNumber: initialData?.cardNumber || "",
  assignedDoctorId: initialData?.assignedDoctorId || "",
  city: initialData?.city || "",
  subcity: initialData?.subcity || "",
  houseNumber: initialData?.houseNumber || "",
  allergies: initialData?.allergies?.toString() || "",
  medicalHistory: initialData?.medicalHistory || "",
  dentalHistory: initialData?.dentalHistory || "",
});

export default function PatientForm({
  patientId,
  initialData,
  patientsList,
  servicesList,
}: PatientFormProps) {
  const router = useRouter();
  const [formData, setFormData] = useState<PatientFormData>(() =>
    initializeState(initialData)
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);

  const isEditMode = !!patientId;

  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axios.get(DOCTORS_API_URL);
        setDoctors(res.data || []);
      } catch (error) {
        console.error("Error fetching doctors list:", error);
        toast.error("Failed to load doctors list");
      } finally {
        setDoctorsLoading(false);
      }
    };
    fetchDoctors();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload: any = {
      ...formData,
      gender: formData.gender || null,
      dateOfBirth: formData.dateOfBirth || null,
      email: formData.email || null,
      city: formData.city || null,
      subcity: formData.subcity || null,
      houseNumber: formData.houseNumber || null,
      allergies: formData.allergies
        ? formData.allergies.split(",").map((a) => a.trim())
        : null,
      medicalHistory: formData.medicalHistory || null,
      dentalHistory: formData.dentalHistory || null,
      assignedDoctorId: formData.assignedDoctorId || null,
    };

    try {
      if (isEditMode) {
        await axios.put(`${BASE_URL}/${patientId}`, payload);
        toast.success("✅ Patient updated successfully!");
      } else {
        await axios.post(BASE_URL, payload);
        toast.success("🎉 Patient registered successfully!");
      }
      setTimeout(() => router.push("/patients"), 1000);
    } catch (error: any) {
      console.error("Error submitting form:", error);
      toast.error(error.response?.data?.message || "Something went wrong");
    } finally {
      setIsSubmitting(false);
    }
  };

  const title = isEditMode ? "Edit Patient Record" : "Register New Patient";

  return (
    <div className="max-w-4xl mx-auto p-6 bg-white shadow-xl rounded-lg">
      <h1 className="text-3xl font-bold mb-8 text-blue-800">{title}</h1>
      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Personal Details */}
        <div className="border p-4 rounded-lg bg-gray-50">
          <h2 className="text-xl font-semibold mb-3 text-gray-700">Personal Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} required />
            <InputField label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} required />
            <InputField label="Phone Number" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} required />
            <SelectField label="Gender" name="gender" value={formData.gender} onChange={handleChange} options={["Male", "Female"]} required />
            <InputField label="Date of Birth" name="dateOfBirth" type="date" value={formData.dateOfBirth} onChange={handleChange} />
            <InputField label="Email" name="email" type="email" value={formData.email} onChange={handleChange} />
          </div>
        </div>

        {/* Administrative & Health */}
        <div className="border p-4 rounded-lg bg-gray-50">
          <h2 className="text-xl font-semibold mb-3 text-gray-700">Administrative & Health</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InputField label="Card Number" name="cardNumber" value={formData.cardNumber} onChange={handleChange} required/>
            <div>
              <label className="block text-sm font-medium text-gray-700">Assigned Doctor</label>
              <select
                name="assignedDoctorId"
                value={formData.assignedDoctorId}
                onChange={handleChange}
                className="mt-1 block w-full border border-gray-300 rounded-md p-2"
                disabled={doctorsLoading}
              >
                {doctorsLoading ? (
                  <option value="">Loading doctors...</option>
                ) : (
                  <>
                    <option value="">Select Doctor</option>
                    {doctors.map((doctor) => (
                      <option key={doctor.id} value={doctor.id}>
                        {doctor.firstName} {doctor.lastName}
                      </option>
                    ))}
                  </>
                )}
              </select>
            </div>
          </div>
          <TextAreaField label="Allergies (comma separated)" name="allergies" value={formData.allergies} onChange={handleChange} />
          <TextAreaField label="Medical History" name="medicalHistory" value={formData.medicalHistory} onChange={handleChange} />
          <TextAreaField label="Dental History" name="dentalHistory" value={formData.dentalHistory} onChange={handleChange} />
        </div>

        {/* Address */}
        <div className="border p-4 rounded-lg bg-gray-50">
          <h2 className="text-xl font-semibold mb-3 text-gray-700">Address</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <InputField label="City" name="city" value={formData.city} onChange={handleChange} />
            <InputField label="Subcity" name="subcity" value={formData.subcity} onChange={handleChange} />
            <InputField label="House Number" name="houseNumber" value={formData.houseNumber} onChange={handleChange} />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full bg-blue-600 text-white py-3 rounded-md text-lg font-semibold hover:bg-blue-700 transition disabled:bg-gray-400"
        >
          {isSubmitting ? "Processing..." : isEditMode ? "Save Changes" : "Register Patient"}
        </button>
      </form>
    </div>
  );
}

/* --- Reusable Components --- */
function InputField({ label, name, value, onChange, type = "text", required = false }: any) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label} {required && <span className="text-red-500">*</span>}</label>
      <input type={type} id={name} name={name} value={value} onChange={onChange} required={required} className="mt-1 block w-full border border-gray-300 rounded-md p-2"/>
    </div>
  );
}

function TextAreaField({ label, name, value, onChange }: any) {
  return (
    <div className="mt-4">
      <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label}</label>
      <textarea id={name} name={name} rows={3} value={value} onChange={onChange} className="mt-1 block w-full border border-gray-300 rounded-md p-2"/>
    </div>
  );
}

function SelectField({ label, name, value, onChange, options }: any) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-gray-700">{label}</label>
      <select id={name} name={name} value={value} onChange={onChange} className="mt-1 block w-full border border-gray-300 rounded-md p-2">
        <option value="">Select {label}</option>
        {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    </div>
  );
}
