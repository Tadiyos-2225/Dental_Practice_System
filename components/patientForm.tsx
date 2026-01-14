'use client';

import React, { useEffect, useState } from "react";
// Assuming axios and toast are available in the environment
import axios from "axios";
import toast from "react-hot-toast";

// ---------------------
// Types
// ---------------------

interface Doctor {
  id: string;
  firstName: string;
  lastName: string;
}

interface UserFromAPI {
  id: string;
  username: string;
  email: string;
  role: { id: string; name: string };
}

// Type for the Doctor object received when fetching a single patient (for initialData)
interface AssignedDoctorAPI {
    id: string;
    username: string;
    email: string;
    // Other properties may exist but are not strictly needed for form initialization
}

// Type reflecting the structure of the API response for a Patient (used by initialData)
interface PatientAPIResponse {
    id: string;
    firstName: string;
    lastName: string;
    gender: "Male" | "Female" | "Other";
    dateOfBirth: string; // e.g., "2025-11-13" or ISO string
    phoneNumber: string;
    email: string;
    cardNumber: string;
    city: string;
    subcity: string;
    houseNumber: string;
    allergies: string[] | null; // API sends this as an array of strings or null
    assignedDoctor: AssignedDoctorAPI | null; // Nested Doctor object
    // Other fields like medicalHistory, serviceEndDate, etc.
}

// Type reflecting the structure of the state used by the form (what is SENT to the API)
interface PatientFormData {
  firstName: string;
  lastName: string;
  phoneNumber: string;
  gender: "Male" | "Female" | "Other" | "";
  dateOfBirth: string; // YYYY-MM-DD
  email: string;
  cardNumber: string;
  assignedDoctorId: string; // Only the ID is stored in the state/sent to API
  city: string;
  subcity: string;
  houseNumber: string;
  allergies: string; // The form field is a single string
}

interface PatientSummary {
  id: string;
  firstName: string;
  lastName: string;
  cardNumber?: string;
}

interface ServiceSummary {
  id: string;
  name: string;
  price?: number;
}

interface PatientFormProps {
  patientId?: string;
  // Use the API response type for initialData structure
  initialData?: Partial<PatientAPIResponse>; 
  patientsList?: PatientSummary[];
  servicesList?: ServiceSummary[];
}


// ---------------------
// Helper: Initialize state (Handles API response -> Form Data mapping)
// ---------------------
const initializeState = (initialData?: Partial<PatientAPIResponse>): PatientFormData => {
    // 1. Handle allergies: Convert string array from API to a comma-separated string for the form input
    const allergiesString = Array.isArray(initialData?.allergies) 
        ? initialData.allergies.join(", ") 
        : initialData?.allergies || ""; // Handles null or if API returned an unexpected non-array string

    return {
        firstName: initialData?.firstName || "",
        lastName: initialData?.lastName || "",
        phoneNumber: initialData?.phoneNumber || "",
        gender: (initialData?.gender || "") as PatientFormData["gender"],
        // 2. Handle date: Ensure date is in YYYY-MM-DD format (stripping any time component if present)
        dateOfBirth: initialData?.dateOfBirth?.split("T")[0] || "",
        email: initialData?.email || "",
        cardNumber: initialData?.cardNumber || "",
        // 3. KEY FIX: Set assignedDoctorId from the nested 'assignedDoctor' object
        assignedDoctorId: initialData?.assignedDoctor?.id || "",
        city: initialData?.city || "",
        subcity: initialData?.subcity || "",
        houseNumber: initialData?.houseNumber || "",
        allergies: allergiesString,
    };
};


// ---------------------
// Component
// ---------------------
export default function PatientForm({
  patientId,
  initialData,
  // These props are available but not directly used in the current form structure
  patientsList = [], 
  servicesList = [],
}: PatientFormProps) {
  const [formData, setFormData] = useState<PatientFormData>(() => initializeState(initialData));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);

  const isEditMode = !!patientId;

  // Environment variable placeholders
  const NEXT_PUBLIC_API_URL = "http://localhost:9000"; // Fallback URL

  const BASE_URL = `${NEXT_PUBLIC_API_URL}/patients`;
  const USERS_API_URL = `${NEXT_PUBLIC_API_URL}/users`; 

  // ---------------------
  // Fetch doctors (Updated logic to handle JSON structure and username mapping)
  // ---------------------
  useEffect(() => {
    const fetchDoctors = async () => {
      try {
        const res = await axios.get(USERS_API_URL);
        
        // Ensure the response data structure is handled (assuming response has a 'users' key)
        const users: UserFromAPI[] = res.data.users || res.data || [];

        const doctorsList = users
          // Filter the general list down to only Doctors
          .filter(user => user.role?.name === "Doctor") 
          .map(user => {
            // Map username to firstName/lastName for display
            // This is crucial for separating a full name (username) into parts
            const parts = user.username ? user.username.trim().split(/\s+/) : [];
            const firstName = parts.length > 0 ? parts[0] : user.email.split('@')[0];
            const lastName = parts.length > 1 ? parts.slice(1).join(' ') : '';
            
            return {
              id: user.id,
              firstName: firstName,
              lastName: lastName,
            };
          });
          
        setDoctors(doctorsList);
      } catch (error: any) {
        console.error("Error fetching doctors list:", error);
        
        let errorMessage = "Failed to load doctors list. Check API endpoint and response structure.";

        if (error.response) {
            errorMessage = `Failed to load doctors list. Status: ${error.response.status}. See console for details.`;
        } else if (error.request) {
            errorMessage = "Network error: Could not connect to the API server.";
        }
        
        toast.error(errorMessage);
      } finally {
        setDoctorsLoading(false);
      }
    };

    fetchDoctors();
  }, [USERS_API_URL]);

  // ---------------------
  // Handle input change
  // ---------------------
  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    // TypeScript ensures the name is a key of PatientFormData
    setFormData({ ...formData, [e.target.name]: e.target.value } as PatientFormData);
  };

  // ---------------------
  // Handle form submission
  // ---------------------
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // 1. Prepare data for API: Convert allergies string back to an array
      const dataForApi = {
        ...formData,
        allergies: formData.allergies 
            ? formData.allergies.split(",").map(a => a.trim()).filter(a => a.length > 0)
            : null
      };

      if (isEditMode) {
        await axios.put(`${BASE_URL}/${patientId}`, dataForApi);
        toast.success("✅ Patient updated successfully!");
      } else {
        await axios.post(BASE_URL, dataForApi);
        toast.success("🎉 Patient registered successfully!");
      }

      // FIX: Use window.location.assign for navigation
      setTimeout(() => {
        // You might want to navigate to a patient details page or the list
        window.location.assign("/patients"); 
      }, 800);
    } catch (error: any) {
      console.error("Error submitting form:", error);
      const message =
        error.response?.data?.message ||
        (isEditMode ? "Failed to update patient." : "Failed to register patient.");
      toast.error(`❌ ${message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ---------------------
  // Render
  // ---------------------
  const title = isEditMode ? "Edit Patient Record" : "Register New Patient";

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-4xl w-full bg-white shadow-2xl rounded-xl p-6 sm:p-8">
        <h1 className="text-3xl font-extrabold mb-8 text-blue-700 border-b-4 border-blue-100 pb-3">{title}</h1>
        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* Personal Details */}
          <FormSection title="Personal Details" iconPath="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14c-4.418 0-8 2.022-8 5v2h16v-2c0-2.978-3.582-5-8-5z">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <InputField label="First Name" name="firstName" value={formData.firstName} onChange={handleChange} required />
              <InputField label="Last Name" name="lastName" value={formData.lastName} onChange={handleChange} required />
              <InputField label="Phone Number" name="phoneNumber" value={formData.phoneNumber} onChange={handleChange} required />
              <SelectField 
                label="Gender" 
                name="gender" 
                value={formData.gender} 
                onChange={handleChange} 
                options={["Male", "Female", "Other"]} 
                required 
              />
              <InputField label="Date of Birth" name="dateOfBirth" type="date" value={formData.dateOfBirth} onChange={handleChange} />
              <InputField label="Email" name="email" type="email" value={formData.email} onChange={handleChange} placeholder="patient@example.com" />
            </div>
          </FormSection>

          {/* Administrative & Assignment */}
          <FormSection title="Administrative & Assignment" iconPath="M10 6H5a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-5m-7-5a2 2 0 002 2h3a2 2 0 002-2V7a2 2 0 00-2-2h-3a2 2 0 00-2 2v10a2 2 0 002 2h3a2 2 0 002-2V7a2 2 0 00-2-2h-3z">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <InputField label="Card Number" name="cardNumber" value={formData.cardNumber} onChange={handleChange} required />
              <div>
                <label className="block text-sm font-medium text-gray-700">Assigned Doctor <span className="text-red-500">*</span></label>
                <select
                  name="assignedDoctorId"
                  value={formData.assignedDoctorId}
                  onChange={handleChange}
                  required
                  className="mt-1 block w-full border border-gray-300 rounded-lg shadow-sm p-2.5 focus:border-blue-500 focus:ring-blue-500 transition disabled:bg-gray-100"
                  disabled={doctorsLoading}
                >
                  {doctorsLoading ? (
                    <option value="">Loading doctors...</option>
                  ) : (
                    <>
                      <option value="">Select Doctor</option>
                      {doctors.map((doctor) => (
                        <option key={doctor.id} value={doctor.id}>
                          Dr. {doctor.firstName} {doctor.lastName}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>
            </div>
            
            <TextAreaField 
              label="Allergies (comma separated)" 
              name="allergies" 
              value={formData.allergies} 
              onChange={handleChange} 
              placeholder="e.g., Penicillin, Peanuts, Bee Stings" 
            />
          </FormSection>

          {/* Address */}
          <FormSection title="Address" iconPath="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <InputField label="City" name="city" value={formData.city} onChange={handleChange} />
              <InputField label="Subcity" name="subcity" value={formData.subcity} onChange={handleChange} />
              <InputField label="House Number" name="houseNumber" value={formData.houseNumber} onChange={handleChange} />
            </div>
          </FormSection>

          <button
            type="submit"
            disabled={isSubmitting || doctorsLoading}
            className="w-full bg-blue-600 text-white py-3 rounded-lg text-xl font-semibold hover:bg-blue-700 transition duration-300 shadow-lg disabled:bg-gray-400 disabled:cursor-not-allowed transform hover:scale-[1.005] active:scale-[0.99]"
          >
            {isSubmitting ? (
                <div className="flex items-center justify-center">
                    <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                </div>
            ) : isEditMode ? "Save Changes" : "Register Patient"}
          </button>
        </form>
      </div>
    </div>
  );
}

// -------------------------
// Reusable Components
// -------------------------

// Type for generic input props
interface InputProps {
    label: string;
    name: keyof PatientFormData;
    value: string;
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => void;
    type?: string;
    required?: boolean;
    placeholder?: string;
}

// Custom Section Wrapper
function FormSection({ title, iconPath, children }: { title: string, iconPath: string, children: React.ReactNode }) {
    return (
        <div className="border border-blue-200 p-6 rounded-xl bg-blue-50/50 shadow-inner">
            <h2 className="text-xl font-bold mb-6 text-blue-800 flex items-center">
                <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d={iconPath}></path>
                </svg>
                {title}
            </h2>
            {children}
        </div>
    );
}

function InputField({ label, name, value, onChange, type = "text", required = false, placeholder = "" }: InputProps) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
      <input 
        type={type} 
        name={name} 
        value={value} 
        onChange={onChange} 
        required={required} 
        placeholder={placeholder}
        className="mt-1 block w-full border border-gray-300 rounded-lg shadow-sm p-2.5 focus:border-blue-500 focus:ring-blue-500 transition duration-150 text-gray-800" 
      />
    </div>
  );
}

function TextAreaField({ label, name, value, onChange, placeholder = "" }: InputProps) {
  return (
    <div className="mt-5">
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label}</label>
      <textarea 
        name={name} 
        value={value} 
        onChange={onChange} 
        rows={3} 
        placeholder={placeholder}
        className="mt-1 block w-full border border-gray-300 rounded-lg shadow-sm p-2.5 focus:border-blue-500 focus:ring-blue-500 transition duration-150 text-gray-800" 
      />
    </div>
  );
}

function SelectField({ label, name, value, onChange, options, required = false }: Omit<InputProps, 'type' | 'placeholder'> & { options: string[] }) {
  return (
    <div>
      <label className="block text-sm font-semibold text-gray-700 mb-1">{label} {required && <span className="text-red-500">*</span>}</label>
      <select 
        name={name} 
        value={value} 
        onChange={onChange} 
        required={required}
        className="mt-1 block w-full border border-gray-300 rounded-lg shadow-sm p-2.5 focus:border-blue-500 focus:ring-blue-500 transition duration-150 text-gray-800 bg-white appearance-none pr-8"
      >
        <option value="">Select {label}</option>
        {options.map((opt: string) => (
          <option key={opt} value={opt}>{opt}</option>
        ))}
      </select>
    </div>
  );
}