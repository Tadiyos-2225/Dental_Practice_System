"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  Save,
  Loader2,
  User,
  Phone,
  Mail,
  MapPin,
  ClipboardList,
  Activity,
  HeartPulse,
  Smile,
  FileText,
  CheckCircle2
} from "lucide-react";

import api, { BASE_API_URL } from "@/lib/api";
import toast from "react-hot-toast";

/* ---------------- DISEASE LIST ---------------- */

const DISEASE_LIST = [
  "High blood pressure",
  "Asthma",
  "Cancer",
  "Diabetes",
  "Epilepsy",
  "Gastrointestinal Disease",
  "Mental illness",
  "Rheumatic fever",
  "Stroke",
  "Tuberculosis",
  "Heart murmur",
  "Heart problems",
  "Hepatitis A/B/C",
  "HIV / AIDS",
  "Jaundice",
  "Thyroid disease",
  "Kidney disease",
  "Ulcers"
];

/* ---------------- PAGE ---------------- */

export default function PatientCreatePage() {

  const router = useRouter();

  const [loading, setLoading] = useState(false);
  const [showIntake, setShowIntake] = useState(false);

  const [doctors, setDoctors] = useState<any[]>([]);

  const [formData, setFormData] = useState({

    firstName: "",
    lastName: "",
    gender: "Male",
    age: "",
    phoneNumber: "",
    email: "",
    cardNumber: "",

    city: "Addis Ababa",
    subcity: "",
    houseNumber: "",

    allergies: "",
    medicalHistory: "",
    dentalHistory: "",

    assignedDoctorId: "",

    intake: {

      hospitalized: false,
      hospitalizationReason: "",
      hospitalizationYear: "",

      medications: "",

      tobaccoUse: false,
      chatUse: false,

      anemiaOrBleed: false,

      diseases: [] as string[],
      diseaseNotes: "",

      otherMedicalProblems: false,
      otherMedicalDetails: "",

      pregnant: false,

      pastDentalDifficulty: false,
      pastDentalDetails: "",

      lastDentalVisit: "",
      lastProcedure: "",

      painSensitivity: false,
      jawProblem: false,
      bleedingGums: false,
      badBreath: false,
      headaches: false,
      teethGrinding: false,

      smileRating: 8,
      anxietyLevel: 5

    }

  });

  /* ---------------- FETCH DOCTORS ---------------- */

  useEffect(() => {

    const loadDoctors = async () => {

      try {
        const res = await api.get(`${BASE_API_URL}/users/doctors`);
        setDoctors(res.data);
      } catch {
        console.log("Doctor load failed");
      }

    };

    loadDoctors();

  }, []);

  /* ---------------- INPUT HANDLERS ---------------- */

  const handleInputChange = (e: any) => {

    const { name, value } = e.target;

    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

  };

  const handleIntakeChange = (e: any) => {

    const { name, value, type, checked } = e.target;

    setFormData(prev => ({
      ...prev,
      intake: {
        ...prev.intake,
        [name]: type === "checkbox" ? checked : value
      }
    }));

  };

  /* ---------------- DISEASE TOGGLE ---------------- */

  const toggleDisease = (disease: string) => {

    const exists = formData.intake.diseases.includes(disease);

    const updated = exists
      ? formData.intake.diseases.filter(d => d !== disease)
      : [...formData.intake.diseases, disease];

    setFormData({
      ...formData,
      intake: { ...formData.intake, diseases: updated }
    });

  };

  /* ---------------- BUILD MEDICAL HISTORY ---------------- */

  const buildMedicalHistory = () => {

    let history = formData.medicalHistory || "";

    if (formData.intake.hospitalized)
      history += `\nHospitalized: ${formData.intake.hospitalizationReason} (${formData.intake.hospitalizationYear})`;

    if (formData.intake.medications)
      history += `\nMedications: ${formData.intake.medications}`;

    if (formData.intake.tobaccoUse)
      history += "\nSmokes tobacco";

    if (formData.intake.chatUse)
      history += "\nChews chat";

    if (formData.intake.diseases.length)
      history += `\nDiseases: ${formData.intake.diseases.join(", ")}`;

    if (formData.intake.otherMedicalProblems)
      history += `\nOther problems: ${formData.intake.otherMedicalDetails}`;

    return history;

  };

  /* ---------------- BUILD DENTAL HISTORY ---------------- */

  const buildDentalHistory = () => {

    let history = formData.dentalHistory || "";

    if (formData.intake.pastDentalDifficulty)
      history += `\nPast difficulty: ${formData.intake.pastDentalDetails}`;

    if (formData.intake.lastDentalVisit)
      history += `\nLast dental visit: ${formData.intake.lastDentalVisit}`;

    if (formData.intake.lastProcedure)
      history += `\nProcedure: ${formData.intake.lastProcedure}`;

    if (formData.intake.teethGrinding)
      history += "\nTeeth grinding";

    if (formData.intake.jawProblem)
      history += "\nJaw joint problems";

    if (formData.intake.bleedingGums)
      history += "\nBleeding gums";

    if (formData.intake.badBreath)
      history += "\nBad breath";

    return history;

  };

  /* ---------------- SUBMIT ---------------- */

  const handleSubmit = async (e: any) => {

    e.preventDefault();
    setLoading(true);

    try {

      const payload = {

        ...formData,
        medicalHistory: buildMedicalHistory(),
        dentalHistory: buildDentalHistory()

      };

      await api.post(`${BASE_API_URL}/patients`, payload);

      toast.success("Patient created successfully");

      router.push("/patients");

    } catch (err: any) {

      toast.error(err?.response?.data?.message || "Error");

    } finally {

      setLoading(false);

    }

  };

  /* ---------------- UI ---------------- */

  return (

    <div className="min-h-screen w-full bg-slate-50">

      <form onSubmit={handleSubmit}>

        {/* HEADER */}

        <header className="w-full bg-white border-b px-10 py-6 flex justify-between items-center">

          <div className="flex items-center gap-4">

            <button
              type="button"
              onClick={() => router.back()}
              className="p-3 border rounded-xl"
            >
              <ChevronLeft />
            </button>

            <div>

              <h1 className="text-lg font-black">
                SEBEN DENTAL
              </h1>

              <p className="text-xs text-red-600">
                Dedicated to Excellence • 0911248702
              </p>

            </div>

          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex items-center gap-2 bg-red-600 text-white px-8 py-3 rounded-xl font-bold"
          >
            {loading ? <Loader2 className="animate-spin" /> : <Save />}
            Save Patient
          </button>

        </header>

        {/* BODY */}

        <main className="w-full px-10 py-10 grid grid-cols-12 gap-10">

          {/* LEFT SIDE */}

          <div className="col-span-8 space-y-8">

            {/* PATIENT INFO */}

            <Card title="Patient Information" icon={<User />}>

              <div className="grid grid-cols-3 gap-6">

                <Input label="First Name" name="firstName" value={formData.firstName} onChange={handleInputChange} />

                <Input label="Last Name" name="lastName" value={formData.lastName} onChange={handleInputChange} />

                <Input label="Age" name="age" value={formData.age} onChange={handleInputChange} />

                <Input label="Phone" name="phoneNumber" value={formData.phoneNumber} onChange={handleInputChange} />

                <Input label="Email" name="email" value={formData.email} onChange={handleInputChange} />

                <select
                  name="gender"
                  value={formData.gender}
                  onChange={handleInputChange}
                  className="border p-3 rounded-xl"
                >
                  <option>Male</option>
                  <option>Female</option>
                </select>

              </div>

            </Card>

            {/* HISTORY */}

            <Card title="Medical Information" icon={<HeartPulse />}>

              <div className="grid grid-cols-3 gap-6">

                <TextArea label="Allergies" name="allergies" value={formData.allergies} onChange={handleInputChange} />

                <TextArea label="Medical History" name="medicalHistory" value={formData.medicalHistory} onChange={handleInputChange} />

                <TextArea label="Dental History" name="dentalHistory" value={formData.dentalHistory} onChange={handleInputChange} />

              </div>

            </Card>

            {/* INTAKE BUTTON */}

            <div className="flex justify-center">

              <button
                type="button"
                onClick={() => setShowIntake(true)}
                className="bg-black text-white px-12 py-4 rounded-2xl font-bold flex items-center gap-3"
              >
                <ClipboardList />
                Open Intake Questionnaire
              </button>

            </div>

          </div>

          {/* RIGHT SIDE */}

          <div className="col-span-4 space-y-8">

            <Card title="Location" icon={<MapPin />}>

              <Input label="City" name="city" value={formData.city} onChange={handleInputChange} />
              <Input label="Subcity" name="subcity" value={formData.subcity} onChange={handleInputChange} />
              <Input label="House Number" name="houseNumber" value={formData.houseNumber} onChange={handleInputChange} />

            </Card>

            <Card title="Doctor Assignment" icon={<User />}>

              <select
                name="assignedDoctorId"
                value={formData.assignedDoctorId}
                onChange={handleInputChange}
                className="border p-3 rounded-xl w-full"
              >

                <option value="">Select Doctor</option>

                {doctors.map(d => (
                  <option key={d.id} value={d.id}>
                    {d.username}
                  </option>
                ))}

              </select>

            </Card>

          </div>

        </main>

      </form>

    </div>

  );

}

/* ---------------- COMPONENTS ---------------- */

function Card({ title, icon, children }: any) {

  return (
    <div className="bg-white rounded-3xl border p-8 space-y-6">

      <div className="flex items-center gap-3 font-black">
        {icon}
        {title}
      </div>

      {children}

    </div>
  );

}

function Input({ label, name, value, onChange }: any) {

  return (

    <div className="flex flex-col gap-1">

      <label className="text-xs font-bold">{label}</label>

      <input
        name={name}
        value={value}
        onChange={onChange}
        className="border p-3 rounded-xl"
      />

    </div>

  );

}

function TextArea({ label, name, value, onChange }: any) {

  return (

    <div className="flex flex-col gap-1">

      <label className="text-xs font-bold">{label}</label>

      <textarea
        name={name}
        value={value}
        onChange={onChange}
        rows={4}
        className="border p-3 rounded-xl"
      />

    </div>

  );

}