"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Plus, Edit, Trash2, Search, Eye, Users, X, Loader2, Upload, Download } from "lucide-react";
import api, { BASE_API_URL } from "@/lib/api";
import toast from "react-hot-toast";
import * as XLSX from "xlsx";
import { Pagination } from "@/components/ui/pagination";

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
  serviceEndDate?: string | null;
  totalUnpaidBalance?: number;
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
  const [statusFilter, setStatusFilter] = useState<string>("All"); // All | New | Seen | Completed | In Treatment | Follow-up Required

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [isUploading, setIsUploading] = useState(false);
  const [showInvalidRecords, setShowInvalidRecords] = useState(false);
  const [invalidRecords, setInvalidRecords] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const BASE_URL = `${BASE_API_URL}/patients`;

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
        toast.error("User session corrupted.");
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

      const res = await api.get(url);
      const data: Patient[] = res.data.map((p: Patient) => ({
        ...p,
        assignedDoctor: p.assignedDoctor ?? { id: "", username: null },
      }));
      setPatients(data);
      setCurrentPage(1); // Reset to first page on search
    } catch (error) {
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

  // Paginated Data
  const filteredPatients = React.useMemo(() => {
    return patients
      .filter(p => {
        if (statusFilter === "All") return true;
        return (p.status || "").toLowerCase() === statusFilter.toLowerCase();
      })
      .sort((a, b) => {
        const dateA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
        const dateB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
        return dateB - dateA; // Sort descending (newest first)
      });
  }, [patients, statusFilter]);

  const paginatedPatients = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredPatients.slice(start, start + pageSize);
  }, [filteredPatients, currentPage, pageSize]);

  const totalPages = Math.ceil(filteredPatients.length / pageSize);

  const handleDelete = (id: string) => {
    toast(
      (t: { id: any; }) => (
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
                    await api.delete(`${BASE_URL}/${id}`);
                    setPatients((prev) => prev.filter((p) => p.id !== id));
                    toast.success("🗑️ Patient deleted successfully!");
                  } catch (error: any) {
                    toast.error(error.response?.data?.message || error.message || "Failed to delete patient");
                  }
                }}
              >
              Delete
            </button>
          </div>
        </div>
      ),
      { duration: 5000 }
    );
  };

  const handleBatchDelete = () => {
    if (selectedIds.length === 0) return;

    toast(
      (t: { id: any; }) => (
        <div className="flex flex-col gap-2">
          <span>⚠️ Are you sure you want to delete {selectedIds.length} patients?</span>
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
                    await api.post(`${BASE_URL}/batch-delete`, { ids: selectedIds });
                    setPatients((prev) => prev.filter((p) => !selectedIds.includes(p.id)));
                    setSelectedIds([]);
                    toast.success(`🗑️ ${selectedIds.length} patients deleted successfully!`);
                  } catch (error: any) {
                    toast.error(error.response?.data?.message || error.message || "Failed to delete selected patients");
                  }
                }}
              >
              Delete All
            </button>
          </div>
        </div>
      ),
      { duration: 5000 }
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredPatients.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredPatients.map(p => p.id));
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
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

  const handleBulkUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("excel", file);

    setIsUploading(true);
    const loadingToast = toast.loading("Uploading patients...");

    try {
      const response = await api.post(`${BASE_URL}/bulk-upload`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      toast.success(response.data.message, { id: loadingToast });

      if (response.data.invalidRecords && response.data.invalidRecords.length > 0) {
        setInvalidRecords(response.data.invalidRecords);
        setShowInvalidRecords(true);
      }

      fetchPatients();
    } catch (error: any) {
      let errorMessage = "Bulk upload failed.";
      
      if (error.response) {
        if (error.response.data?.message) {
          errorMessage = error.response.data.message;
        } else if (typeof error.response.data === "string") {
          errorMessage = error.response.data;
        }
      } else if (error.request) {
        // The request was made but no response was received
        errorMessage = "No response from server. Please check your connection.";
      } else {
        errorMessage = error.message || "An unknown error occurred.";
      }
      
      toast.error(errorMessage, { id: loadingToast, duration: 10000 });
    } finally {
      setIsUploading(false);
      if (e.target) e.target.value = ""; // Reset input
    }
  };

  const downloadTemplate = () => {
    // Calculate a past date as an example
    const exampleDate = new Date();
    exampleDate.setDate(exampleDate.getDate() - 30);
    const formattedExampleDate = exampleDate.toISOString().split('T')[0]; // YYYY-MM-DD

    const templateData = [
      {
        "First Name": "John",
        "Last Name": "Doe",
        "Phone": "0911223344",
        "Gender": "Male",
        "Age": 30,
        "CardNumber": "C001",
        "City": "Addis Ababa",
        "Subcity": "Bole",
        "HouseNumber": "123",
        "Created Date": formattedExampleDate,
      },
      {
        "First Name": "Jane",
        "Last Name": "Smith",
        "Phone": "0911556677",
        "Gender": "Female",
        "Age": 25,
        "CardNumber": "C002",
        "City": "Addis Ababa",
        "Subcity": "Kirkos",
        "HouseNumber": "456",
        "Created Date": "", // Optional - leave empty to use current date
      }
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Patient Template");
    XLSX.writeFile(workbook, "Patient_Bulk_Upload_Template.xlsx");
    toast.success("📥 Template downloaded!");
  };

  const downloadInvalidRecords = () => {
    // Format invalid records for Excel
    const excelData = invalidRecords.map((record: any) => ({
      "Row": record.row,
      "First Name": record.data["First Name"] || record.data["FirstName"] || "",
      "Last Name": record.data["Last Name"] || record.data["LastName"] || "",
      "Phone": record.data["Phone"] || record.data["PhoneNumber"] || "",
      "Gender": record.data["Gender"] || "",
      "Age": record.data["Age"] || "",
      "CardNumber": record.data["CardNumber"] || record.data["Card"] || "",
      "City": record.data["City"] || "",
      "Subcity": record.data["Subcity"] || "",
      "HouseNumber": record.data["HouseNumber"] || "",
      "Created Date": record.data["Created Date"] || record.data["CreatedDate"] || "",
      "Errors": record.errors.join("; "),
    }));

    const worksheet = XLSX.utils.json_to_sheet(excelData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Invalid Records");
    XLSX.writeFile(workbook, "Invalid_Records.xlsx");
    toast.success("📥 Invalid records downloaded!");
  };

  return (
    <div className="p-4 sm:p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-3 text-brand-dark">
          <Users className="text-brand-blue" size={24} /> Patient Records
        </h1>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 w-full md:w-auto">
          {currentUser?.role.name === "Doctor" && (
            <button
              onClick={goToAssignedPatients}
              className="flex items-center gap-2 bg-blue text-white px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95 flex-1 md:flex-none justify-center"
              title="View only patients assigned to you"
            >
              <Users size={16} /> My Patients
            </button>
          )}

          <button
            onClick={downloadTemplate}
            className="flex items-center gap-2 bg-white text-gray-600 border border-gray-200 px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold hover:bg-gray-50 transition-all shadow-sm active:scale-95 flex-1 md:flex-none justify-center"
            title="Download Excel Template for Bulk Upload"
          >
            <Download size={16} />
            <span className="hidden sm:inline">Download Template</span>
            <span className="sm:hidden">Template</span>
          </button>

          <input
            type="file"
            id="bulk-upload-input"
            className="hidden"
            accept=".xlsx, .xls, .csv"
            onChange={handleBulkUpload}
            disabled={isUploading}
          />
          {currentUser?.role.name !== "Doctor" && (
            <>
          <button
            onClick={() => document.getElementById("bulk-upload-input")?.click()}
            className="flex items-center gap-2 bg-brand-light text-brand-dark px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold hover:bg-gray-100 transition-all shadow-sm active:scale-95 disabled:opacity-50 flex-1 md:flex-none justify-center"
            disabled={isUploading}
          >
            {isUploading ? <Loader2 className="animate-spin" size={16} /> : <Upload size={16} />}
            <span className="hidden sm:inline">Bulk Upload</span>
            <span className="sm:hidden">Upload</span>
          </button>

          <button
            onClick={() => router.push("/patients/new")}
            className="flex items-center gap-2 bg-green text-white px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95 flex-1 md:flex-none justify-center"
          >
            <Plus size={16} /> 
            <span className="hidden sm:inline">Add Patient</span>
            <span className="sm:hidden">Add</span>
          </button>
          </>
          )}

          {selectedIds.length > 0 && (currentUser?.role.name === "Admin" || currentUser?.role.name === "Cashier") &&(
            <button
              onClick={handleBatchDelete}
              className="flex items-center gap-2 bg-red-600 text-white px-3 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold hover:bg-red-700 transition-all shadow-sm active:scale-95 animate-in fade-in zoom-in duration-200 w-full md:w-auto justify-center"
            >
              <Trash2 size={16} /> Batch Delete ({selectedIds.length})
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-white p-2 sm:pl-4 rounded-2xl shadow-sm border border-gray-100 mb-6">
        <div className="flex items-center flex-1 min-w-0">
          <Search className="text-gray-400 ml-2 sm:ml-0" size={18} />
          <input
            type="text"
            placeholder="Search by Name, Phone or Card..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full py-2 px-3 text-sm focus:outline-none placeholder:text-gray-400"
          />
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 text-xs sm:text-sm font-bold text-gray-600 focus:ring-1 focus:ring-brand-blue/20 outline-none flex-1 sm:flex-none"
          >
            <option value="All">All Statuses</option>
            <option value="New">New</option>
            <option value="Seen">Seen</option>
            <option value="Completed">Completed</option>
            <option value="In Treatment">In Treatment</option>
            <option value="Follow-up Required">Follow-up Required</option>
          </select>
          <button
            onClick={clearSearch}
            className="flex items-center gap-2 bg-gray-100 text-gray-600 px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold hover:bg-gray-200 transition-colors flex-1 sm:flex-none justify-center"
          >
            <X className="w-4 h-4" /> Clear
          </button>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center items-center py-12 sm:py-20 text-brand-blue">
          <Loader2 className="animate-spin" size={32} />
          <span className="ml-3 font-bold text-gray-400 uppercase tracking-widest text-xs sm:text-sm">Loading patients...</span>
        </div>
      ) : patients.length === 0 ? (
        <div className="text-center py-12 sm:py-20 bg-white rounded-2xl border border-dashed border-gray-200 text-gray-400">
          <Users size={40} className="mx-auto mb-4 opacity-20" />
          <p className="font-bold uppercase tracking-widest text-xs sm:text-sm">No patients found matching the criteria.</p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
            <table className="w-full text-sm text-left">
              <thead className="bg-black/85 text-white">
                <tr>
                  <th className="p-3 sm:p-4 w-10">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-gray-300 text-brand-blue focus:ring-brand-blue cursor-pointer"
                      checked={filteredPatients.length > 0 && selectedIds.length === filteredPatients.length}
                      onChange={toggleSelectAll}
                    />
                  </th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide">Name</th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide">Phone</th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide">Card Number</th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide">Gender</th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide">Assigned Doctor</th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide">Status</th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide">Date</th>
                  <th className="p-3 sm:p-4 font-bold tracking-wide text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className={`border-b border-gray-50 hover:bg-gray-50/80 transition-colors ${selectedIds.includes(patient.id) ? 'bg-blue/5' : ''}`}
                  >
                    <td className="p-3 sm:p-4">
                      <input
                        type="checkbox"
                        className="w-4 h-4 rounded border-gray-300 text-brand-blue focus:ring-brand-blue cursor-pointer"
                        checked={selectedIds.includes(patient.id)}
                        onChange={() => toggleSelect(patient.id)}
                      />
                    </td>
                    <td className="p-3 sm:p-4 font-semibold text-gray-900">{getFullName(patient.firstName, patient.lastName)}</td>
                    <td className="p-3 sm:p-4 text-gray-600">{patient.phoneNumber ?? "—"}</td>
                    <td className="p-3 sm:p-4 text-gray-600 font-mono text-xs font-bold tracking-widest">{getLastChars(patient.cardNumber, 4)}</td>
                    <td className="p-3 sm:p-4 text-gray-600 lowercase first-letter:uppercase">{patient.gender ?? "N/A"}</td>
                    <td className="p-3 sm:p-4 text-gray-900 font-medium whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-blue/10 flex items-center justify-center text-[10px] text-blue font-bold">DR</div>
                        Dr. {getFullName(patient.assignedDoctor?.username)}
                      </div>
                    </td>
                    <td className="p-3 sm:p-4">
                      <div className="flex flex-col gap-1">
                        <span className={`px-3 sm:px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                          patient.status === 'New' ? 'bg-blue-50 text-blue-700' :
                          patient.status === 'Seen' ? 'bg-yellow-50 text-yellow-700' :
                          patient.status === 'Completed' ? 'bg-green-50 text-green-700' :
                          patient.status === 'In Treatment' ? 'bg-purple-50 text-purple-700' :
                          patient.status === 'Follow-up Required' ? 'bg-orange-50 text-orange-700' :
                          'bg-gray-50 text-gray-500'
                        }`}>
                          {patient.status ?? "New"}
                        </span>
                        {patient.serviceEndDate && (
                          (() => {
                            // Calculate days left using UTC dates to avoid timezone issues
                            const today = new Date();
                            const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
                            const serviceEnd = new Date(patient.serviceEndDate);
                            const serviceEndUTC = new Date(Date.UTC(serviceEnd.getFullYear(), serviceEnd.getMonth(), serviceEnd.getDate()));
                            const daysLeft = Math.ceil((serviceEndUTC.getTime() - todayUTC.getTime()) / (1000 * 60 * 60 * 24));
                            
                            if (daysLeft <= 3 && daysLeft >= 0) {
                              return (
                                <span className="text-[9px] font-black text-brand-red animate-pulse flex items-center gap-1 justify-center">
                                  ⚠️ Expiring in {daysLeft}d
                                </span>
                              );
                            }
                            return null;
                          })()
                        )}
                      </div>
                    </td>
                    <td className="p-3 sm:p-4 text-gray-500 text-xs">
                      {patient.createdAt ? (() => {
                        const date = new Date(patient.createdAt);
                        // Get the date parts in UTC to avoid timezone shift
                        return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
                      })() : "—"}
                    </td>
                    <td className="p-3 sm:p-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2 sm:gap-3">
                        <button
                          onClick={() => router.push(`/patients/${patient.id}`)}
                          className="text-brand-blue hover:text-opacity-80 transition-colors p-1"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>

                        <button
                          onClick={() => router.push(`/patients/edit/${patient.id}`)}
                          className="text-brand-black hover:text-opacity-80 transition-colors p-1"
                          title="Edit"
                        >
                          <Edit size={16} />
                        </button>

                        {currentUser?.role.name === "Admin" && (
                          <button
                            onClick={() => handleDelete(patient.id)}
                            className="text-brand-red hover:text-opacity-80 transition-colors p-1"
                            title="Delete"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}

                        {/* Renew Card button - Only for Inactive */}
                        {patient.status === "Inactive" && (currentUser?.role.name === "Admin" || currentUser?.role.name === "Cashier") && (
                          <button
                            onClick={() => router.push(`/payments?patientId=${patient.id}&service=Card%20Renewal`)}
                            className="bg-red text-white px-2 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95 flex items-center gap-1 sm:gap-1.5"
                            title="Renew Card Service"
                          >
                            <Plus size={12} /> Renew
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Card View */}
          <div className="md:hidden space-y-4">
            {paginatedPatients.map((patient) => (
              <div key={patient.id} className={`bg-white rounded-xl shadow-sm border border-gray-100 p-4 transition-colors ${selectedIds.includes(patient.id) ? 'bg-blue/5 border-blue/20' : ''}`}>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      className="w-4 h-4 rounded border-gray-300 text-brand-blue focus:ring-brand-blue cursor-pointer mt-0.5"
                      checked={selectedIds.includes(patient.id)}
                      onChange={() => toggleSelect(patient.id)}
                    />
                    <div>
                      <h3 className="font-bold text-gray-900 text-base">{getFullName(patient.firstName, patient.lastName)}</h3>
                      <p className="text-sm text-gray-600">{patient.phoneNumber ?? "—"}</p>
                    </div>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                    patient.status === 'New' ? 'bg-blue-50 text-blue-700' :
                    patient.status === 'Seen' ? 'bg-yellow-50 text-yellow-700' :
                    patient.status === 'Completed' ? 'bg-green-50 text-green-700' :
                    patient.status === 'In Treatment' ? 'bg-purple-50 text-purple-700' :
                    patient.status === 'Follow-up Required' ? 'bg-orange-50 text-orange-700' :
                    'bg-gray-50 text-gray-500'
                  }`}>
                    {patient.status ?? "New"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 mb-3 text-sm">
                  <div>
                    <span className="text-xs font-bold text-gray-400 uppercase">Card</span>
                    <p className="font-mono text-gray-600">{getLastChars(patient.cardNumber, 4)}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-400 uppercase">Gender</span>
                    <p className="text-gray-600 lowercase first-letter:uppercase">{patient.gender ?? "N/A"}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-400 uppercase">Doctor</span>
                    <p className="text-gray-900 font-medium">Dr. {getFullName(patient.assignedDoctor?.username)}</p>
                  </div>
                  <div>
                    <span className="text-xs font-bold text-gray-400 uppercase">Date</span>
                    <p className="text-gray-500">
                      {patient.createdAt ? (() => {
                        const date = new Date(patient.createdAt);
                        return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
                      })() : "—"}
                    </p>
                  </div>
                </div>

                {patient.serviceEndDate && (
                  (() => {
                    const today = new Date();
                    const todayUTC = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
                    const serviceEnd = new Date(patient.serviceEndDate);
                    const serviceEndUTC = new Date(Date.UTC(serviceEnd.getFullYear(), serviceEnd.getMonth(), serviceEnd.getDate()));
                    const daysLeft = Math.ceil((serviceEndUTC.getTime() - todayUTC.getTime()) / (1000 * 60 * 60 * 24));
                    
                    if (daysLeft <= 3 && daysLeft >= 0) {
                      return (
                        <div className="mb-3">
                          <span className="text-[10px] font-black text-brand-red animate-pulse flex items-center gap-1">
                            ⚠️ Expiring in {daysLeft}d
                          </span>
                        </div>
                      );
                    }
                    return null;
                  })()
                )}

                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                  <button
                    onClick={() => router.push(`/patients/${patient.id}`)}
                    className="flex-1 flex items-center justify-center gap-2 text-brand-blue hover:text-opacity-80 transition-colors py-2 text-sm font-semibold"
                    title="View details"
                  >
                    <Eye size={16} /> View
                  </button>

                  <button
                    onClick={() => router.push(`/patients/edit/${patient.id}`)}
                    className="flex-1 flex items-center justify-center gap-2 text-brand-black hover:text-opacity-80 transition-colors py-2 text-sm font-semibold"
                    title="Edit"
                  >
                    <Edit size={16} /> Edit
                  </button>

                  {currentUser?.role.name === "Admin" && (
                    <button
                      onClick={() => handleDelete(patient.id)}
                      className="flex-1 flex items-center justify-center gap-2 text-brand-red hover:text-opacity-80 transition-colors py-2 text-sm font-semibold"
                      title="Delete"
                    >
                      <Trash2 size={16} /> Delete
                    </button>
                  )}
                  
                  {patient.status === "Inactive" && (currentUser?.role.name === "Admin" || currentUser?.role.name === "Cashier") && (
                    <button
                      onClick={() => router.push(`/payments?patientId=${patient.id}&service=Card%20Renewal`)}
                      className="flex-1 flex items-center justify-center gap-2 bg-red text-white px-3 py-2 rounded-lg text-xs font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
                      title="Renew Card Service"
                    >
                      <Plus size={14} /> Renew
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              pageSize={pageSize}
              totalResults={patients.length}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </>
      )}

      {/* Invalid Records Modal */}
      {showInvalidRecords && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] sm:max-h-[80vh] overflow-hidden">
            <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">Invalid Records ({invalidRecords.length})</h2>
              <button
                onClick={() => {
                  setShowInvalidRecords(false);
                  setInvalidRecords([]);
                }}
                className="text-gray-400 hover:text-gray-600 transition-colors p-1"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 sm:p-6 overflow-y-auto max-h-[calc(90vh-160px)] sm:max-h-[calc(80vh-140px)]">
              <div className="grid gap-3 sm:gap-4">
                {invalidRecords.map((record, index) => (
                  <div key={index} className="border border-red-200 bg-red-50 rounded-xl p-3 sm:p-4">
                    <div className="flex items-start justify-between mb-2 sm:mb-3">
                      <span className="bg-red-600 text-white px-3 py-1 rounded-full text-xs font-bold">
                        Row {record.row}
                      </span>
                    </div>
                    <div className="mb-2 sm:mb-3">
                      <h4 className="text-xs sm:text-sm font-bold text-gray-700 mb-2">Record Data:</h4>
                      <pre className="text-[10px] sm:text-xs bg-white p-2 rounded border border-gray-200 overflow-x-auto">
                        {JSON.stringify(record.data, null, 2)}
                      </pre>
                    </div>
                    <div>
                      <h4 className="text-xs sm:text-sm font-bold text-red-700 mb-2">Errors:</h4>
                      <ul className="space-y-1">
                        {record.errors.map((error: string, i: number) => (
                          <li key={i} className="text-xs sm:text-sm text-red-600 flex items-start gap-2">
                            <span className="mt-1">•</span>
                            {error}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div className="p-4 sm:p-6 border-t border-gray-200 flex flex-col sm:flex-row gap-2 sm:gap-3 justify-end">
              <button
                onClick={downloadInvalidRecords}
                className="bg-blue hover:bg-opacity-90 text-white px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all shadow-sm active:scale-95 flex items-center justify-center gap-2 w-full sm:w-auto"
              >
                <Download size={16} />
                Download Invalid Records
              </button>
              <button
                onClick={() => {
                  setShowInvalidRecords(false);
                  setInvalidRecords([]);
                }}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors w-full sm:w-auto"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
