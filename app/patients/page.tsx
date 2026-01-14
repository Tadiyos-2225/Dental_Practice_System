"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit, Trash2, Search, Eye, Users } from "lucide-react";
import axios from "axios";
import toast from "react-hot-toast";

interface Patient {
  id: string;
  firstName?: string;
  lastName?: string;
  phoneNumber?: string;
  cardNumber?: string | null;
  gender?: "Male" | "Female";
  createdAt?: string | null;
  assignedDoctor?: {
    id: string;
    username?: string | null;
  } | null;
  status?: string | null;
}

interface User {
  id: string;
  username: string;
  email: string;
  role: {
    id: string;
    name: string; // "Admin", "Doctor", etc.
  };
}

export default function PatientsPage() {
  const router = useRouter();
  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  const [currentUser, setCurrentUser] = useState<User | null>(null);

  const BASE_URL = "http://localhost:9000/patients";

  const getFullName = (first?: string | null, last?: string | null) =>
    first || last ? `${first ?? ""} ${last ?? ""}`.trim() : "—";

  const getLastChars = (str: string | null | undefined, length: number) =>
    str ? str.slice(-length) : "N/A";

  // Load user info from localStorage
  useEffect(() => {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try {
        const userObj: User = JSON.parse(storedUser);
        setCurrentUser(userObj);
      } catch (err) {
        console.error("Failed to parse user from localStorage", err);
      }
    }
  }, []);

  const fetchPatients = useCallback(async () => {
    setLoading(true);
    try {
      let url = BASE_URL;

      if (searchTerm.trim()) {
        url = `${BASE_URL}/search?query=${encodeURIComponent(searchTerm.trim())}`;
      }

      const res = await axios.get(url);
      const data: Patient[] = res.data.map((p: Patient) => ({
        ...p,
        assignedDoctor: p.assignedDoctor ?? { id: "", username: null },
      }));
      setPatients(data);
    } catch (error) {
      console.error("Error fetching patients:", error);
      toast.error("Failed to fetch patients");
      setPatients([]);
    } finally {
      setLoading(false);
    }
  }, [searchTerm]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  const clearSearch = () => setSearchTerm("");

  const handleDelete = (id: string) => {
    toast(
      (t) => (
        <div className="flex flex-col gap-2">
          <span>⚠️ Are you sure you want to delete this patient?</span>
          <div className="flex justify-end gap-2">
            <button
              className="bg-gray-200 px-3 py-1 rounded hover:bg-gray-300"
              onClick={() => toast.dismiss(t.id)}
            >
              Cancel
            </button>
            <button
              className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700"
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  await axios.delete(`${BASE_URL}/${id}`);
                  setPatients((prev) => prev.filter((p) => p.id !== id));
                  toast.success("🗑️ Patient deleted successfully!");
                } catch (error: any) {
                  console.error("Error deleting patient:", error);
                  toast.error(error.response?.data?.message || "Failed to delete patient");
                }
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ),
      { duration: Infinity }
    );
  };

  // Redirect doctor to their assigned patients page
  const goToAssignedPatients = () => {
    if (currentUser?.role.name === "Doctor") {
      router.push(`/patients/assigned/${currentUser.id}`);
    } else {
      toast.error("You are not authorized to view assigned patients.");
    }
  };

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-800">Patient Records</h1>
        <div className="flex space-x-3">
          {currentUser?.role.name === "Doctor" && (
            <button
              onClick={goToAssignedPatients}
              className="flex items-center bg-teal-600 text-white px-4 py-2 rounded-lg shadow hover:bg-teal-700 transition"
              title="View only patients assigned to you"
            >
              <Users className="w-5 h-5 mr-2" />
              My Patients
            </button>
          )}

          <button
            onClick={() => router.push("/patients/new")}
            className="flex items-center bg-blue-600 text-white px-4 py-2 rounded-lg shadow hover:bg-blue-700 transition"
          >
            <Plus className="w-5 h-5 mr-2" />
            Add Patient
          </button>
        </div>
      </div>

      <div className="bg-white p-4 rounded-xl shadow mb-6 space-y-4 border border-gray-200">
        <div className="flex items-center space-x-3">
          <Search className="text-gray-500 w-5 h-5 flex-shrink-0" />
          <input
            type="text"
            placeholder="Search by Name, Phone or Card..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-2 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={clearSearch}
            className="bg-gray-200 px-3 py-1 rounded hover:bg-gray-300"
          >
            Clear
          </button>
        </div>
      </div>

      {loading ? (
        <div className="text-center py-10 text-gray-500">Loading patients...</div>
      ) : patients.length === 0 ? (
        <div className="text-center py-10 text-gray-500">
          No patients found matching the criteria.
        </div>
      ) : (
        <div className="overflow-x-auto bg-white rounded-xl shadow border border-gray-300">
          <table className="min-w-full text-sm text-left border-collapse">
            <thead className="bg-gray-700 text-white">
              <tr>
                <th className="p-4 font-semibold">Name</th>
                <th className="p-4 font-semibold">Phone</th>
                <th className="p-4 font-semibold">Card Number</th>
                <th className="p-4 font-semibold">Gender</th>
                <th className="p-4 font-semibold">Assigned Doctor</th>
                <th className="p-4 font-semibold">Status</th>
                <th className="p-4 font-semibold">Date</th>
                <th className="p-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {patients.map((patient, index) => (
                <tr
                  key={patient.id}
                  className={`${index % 2 === 0 ? "bg-gray-50" : "bg-white"} border-b border-gray-200 hover:bg-gray-200 transition`}
                >
                  <td className="p-4">{getFullName(patient.firstName, patient.lastName)}</td>
                  <td className="p-4">{patient.phoneNumber ?? "—"}</td>
                  <td className="p-4">{getLastChars(patient.cardNumber, 4)}</td>
                  <td className="p-4">{patient.gender ?? "N/A"}</td>
                  <td className="p-4">Dr.{getFullName(patient.assignedDoctor?.username)}</td>
                  <td className="p-4">{patient.status ?? "N/A"}</td>
                  <td className="p-4">{patient.createdAt ? new Date(patient.createdAt).toLocaleDateString() : "—"}</td>
                  <td className="p-4 flex justify-center gap-4">
                    <button onClick={() => router.push(`/patients/${patient.id}`)} className="text-blue-600 hover:text-blue-800" title="View">
                      <Eye className="w-5 h-5" />
                    </button>
                    <button onClick={() => router.push(`/patients/edit/${patient.id}`)} className="text-green-600 hover:text-green-800" title="Edit">
                      <Edit className="w-5 h-5" />
                    </button>
                    <button onClick={() => handleDelete(patient.id)} className="text-red-600 hover:text-red-800" title="Delete">
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
