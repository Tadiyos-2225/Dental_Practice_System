"use client";

import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import {
  DollarSign,
  Calendar,
  Users,
  Briefcase,
  Search,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import toast from "react-hot-toast";

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  cardNumber: string;
}

interface Service {
  id: number;
  name: string;
  price: number;
}

interface Payment {
  id: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
  };
  service: {
    id: number;
    name: string;
  };
  amountPaid: number;
  serviceCost: number;
  remainingBalance: number;
  createdAt: string;
}

interface PendingService {
  recordId: string;
  service: Service;
  doctor: { id: string; username: string };
  createdAt: string;
}

interface Totals {
  totalPaid: number;
  totalBalance: number;
}

interface PatientTotals {
  [patientId: string]: number;
}

const BASE_API_URL = "http://localhost:9000";
const PAYMENT_API_URL = `${BASE_API_URL}/payments`;
const PATIENT_API_URL = `${BASE_API_URL}/patients`;
const SERVICE_API_URL = `${BASE_API_URL}/services`;

interface SummaryCardProps {
  title: string;
  value: string;
  icon: React.ReactNode;
}

function SummaryCard({ title, value, icon }: SummaryCardProps) {
  return (
    <div className="bg-white p-3 rounded-lg shadow-sm border-l-4 border-blue-500 flex items-center justify-between">
      <div>
        <p className="text-xs font-medium text-gray-500 uppercase">{title}</p>
        <p className="text-xl font-bold text-gray-900 mt-0.5">{value}</p>
      </div>
      <div className="p-2 rounded-full bg-gray-100">{icon}</div>
    </div>
  );
}

export default function PaymentPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [pendingRequestedServices, setPendingRequestedServices] =
    useState<PendingService[]>([]);
  const [patientTotals, setPatientTotals] = useState<PatientTotals>({});

  // Form state
  const [patientId, setPatientId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [pendingServiceId, setPendingServiceId] = useState("");

  // UI state
  const [totals, setTotals] = useState<Totals>({
    totalPaid: 0,
    totalBalance: 0,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [auxDataLoaded, setAuxDataLoaded] = useState(false);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  // ------------------ Fetching ------------------

  const fetchTotals = useCallback(async () => {
    try {
      const res = await axios.get<Totals>(`${PAYMENT_API_URL}?totals=true`);
      setTotals({
        totalPaid: Number(res.data.totalPaid || 0),
        totalBalance: Number(res.data.totalBalance || 0),
      });
    } catch (error) {
      console.error(error);
    }
  }, []);

  const fetchServices = useCallback(async () => {
    try {
      const res = await axios.get<Service[]>(SERVICE_API_URL);
      setServices(res.data.map((s) => ({ ...s, price: Number(s.price) || 0 })));
    } catch (error) {
      console.error(error);
      toast.error("Failed to load service list.");
    }
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      const res = await axios.get<Patient[]>(PATIENT_API_URL);
      setPatients(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load patient list.");
    }
  }, []);

  const fetchPayments = useCallback(
    async (query: string = "") => {
      if (auxDataLoaded) setIsLoading(true);
      try {
        let url = PAYMENT_API_URL;
        if (query) url = `${PAYMENT_API_URL}/search?query=${encodeURIComponent(query)}`;

        const res = await axios.get<Payment[]>(url);

        const sanitizedPayments = res.data.map((p: any) => ({
          ...p,
          amountPaid: Number(p.amountPaid || 0),
          serviceCost: Number(p.serviceCost || 0),
          remainingBalance: Number(p.remainingBalance || 0),
        }));

        setPayments(sanitizedPayments);
        setCurrentPage(1);

        const totalsPerPatient: PatientTotals = {};
        sanitizedPayments.forEach((p) => {
          totalsPerPatient[p.patient.id] =
            (totalsPerPatient[p.patient.id] || 0) + p.remainingBalance;
        });
        setPatientTotals(totalsPerPatient);

        fetchTotals();
      } catch (error: any) {
        console.error(error);

        // 🔥 If search fails, fallback to full list
        if (query) {
          toast.error("Search failed. Showing all payments.");
          fetchPayments("");
        } else {
          toast.error("Failed to load payments");
          setPayments([]);
        }
      } finally {
        setIsLoading(false);
        setIsSearching(false);
      }
    },
    [auxDataLoaded, fetchTotals]
  );

  const fetchPendingRequestedServices = useCallback(async () => {
    if (!patientId) return setPendingRequestedServices([]);
    try {
      const res = await axios.get<{ count: number; histories: any[] }>(
        `${PATIENT_API_URL}/medhis/${patientId}`
      );
      const pending: PendingService[] = [];
      res.data.histories.forEach((record) => {
        record.services
          ?.filter((s: any) => s.status === "Pending")
          .forEach((s: any) => {
            pending.push({
              recordId: record.id,
              service: { id: s.id, name: s.name, price: Number(s.price) || 0 },
              doctor: record.doctor,
              createdAt: record.createdAt,
            });
          });
      });
      setPendingRequestedServices(pending);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load pending requested services.");
      setPendingRequestedServices([]);
    }
  }, [patientId]);

  const fetchAllAuxData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchPatients(), fetchServices(), fetchTotals()]);
    setAuxDataLoaded(true);
    setIsLoading(false);
  }, [fetchPatients, fetchServices, fetchTotals]);

  // ------------------ Effects ------------------

  useEffect(() => {
    fetchAllAuxData();
  }, [fetchAllAuxData]);

  useEffect(() => {
    if (auxDataLoaded) fetchPayments();
  }, [auxDataLoaded, fetchPayments]);

  useEffect(() => {
    fetchPendingRequestedServices();
  }, [patientId, fetchPendingRequestedServices]);

  // ------------------ Handlers ------------------

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !serviceId || amountPaid <= 0)
      return toast.error("Please select patient/service and enter amount");

    setIsSubmitting(true);
    try {
      const res = await axios.post(PAYMENT_API_URL, {
        patientId,
        serviceId,
        amountPaid,
      });
      toast.success(
        `✅ Payment recorded. Patient total unpaid: $${Number(
          res.data.totalRemainingBalanceForPatient
        ).toFixed(2)}`
      );
      setPatientId("");
      setServiceId("");
      setAmountPaid(0);
      fetchPayments(searchQuery);
    } catch (error) {
      console.error(error);
      toast.error("Error creating payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePendingPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingServiceId || !patientId || amountPaid <= 0)
      return toast.error("Please select a pending service and enter amount");

    setIsSubmitting(true);
    try {
      await axios.post(`${PAYMENT_API_URL}`, {
        patientId,
        pendingServiceId,
        amountPaid,
      });
      toast.success("✅ Pending service payment recorded");
      setPendingServiceId("");
      setAmountPaid(0);
      fetchPayments(searchQuery);
      fetchPendingRequestedServices();
    } catch (error) {
      console.error(error);
      toast.error("Error recording pending service payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeletePayment = async (id: string) => {
    if (!window.confirm("Delete this payment?")) return;
    try {
      const res = await axios.delete(`${PAYMENT_API_URL}/${id}`);
      toast.success(
        `Payment deleted. Patient total unpaid: $${Number(
          res.data.totalRemainingBalanceForPatient
        ).toFixed(2)}`
      );
      fetchPayments(searchQuery);
    } catch (error) {
      console.error(error);
      toast.error("Error deleting payment");
    }
  };

  const handleSearch = () => {
    if (!searchQuery.trim()) {
      fetchPayments("");
      return;
    }
    setIsSearching(true);
    fetchPayments(searchQuery.trim());
  };

  const handleClearSearch = () => {
    setSearchQuery("");
    fetchPayments("");
  };

  // 🔥 Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchQuery.trim() === "") {
        fetchPayments("");
      } else {
        setIsSearching(true);
        fetchPayments(searchQuery.trim());
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, fetchPayments]);

  // ------------------ Pagination ------------------

  const paginatedPayments = payments.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );
  const totalPages = Math.ceil(payments.length / pageSize);

  const handlePageChange = (page: number) => {
    if (page >= 1 && page <= totalPages) setCurrentPage(page);
  };

  const renderPaymentRows = () => {
    if (isLoading)
      return (
        <tr>
          <td colSpan={8} className="p-4 text-center text-blue-600">
            <Loader2 className="animate-spin inline mr-2 w-5 h-5" /> Loading...
          </td>
        </tr>
      );

    if (paginatedPayments.length === 0)
      return (
        <tr>
          <td colSpan={8} className="p-4 text-center text-gray-500">
            No payments found
          </td>
        </tr>
      );

    return paginatedPayments.map((p) => {
      const patientName = `${p.patient.firstName} ${p.patient.lastName}`;
      const patientData = patients.find((pat) => pat.id === p.patient.id);
      const balanceStyle =
        p.remainingBalance > 0
          ? "text-red-600 font-semibold"
          : "text-green-600 font-medium";

      return (
        <tr key={p.id} className="border-t hover:bg-gray-50">
          <td className="p-2">{patientName}</td>
          <td className="p-2">{patientData?.cardNumber || "—"}</td>
          <td className="p-2">{p.service.name}</td>
          <td className="p-2 text-right text-purple-600 font-medium">
            ${p.serviceCost.toFixed(2)}
          </td>
          <td className="p-2 text-right text-green-700">
            ${p.amountPaid.toFixed(2)}
          </td>
          <td className={`p-2 text-right ${balanceStyle}`}>
            ${p.remainingBalance.toFixed(2)}
          </td>
          <td className="p-2 text-right font-semibold">
            ${patientTotals[p.patient.id]?.toFixed(2) || 0}
          </td>
          <td className="p-2 flex justify-between items-center">
            {formatDate(p.createdAt)}
            <button
              onClick={() => handleDeletePayment(p.id)}
              className="text-red-500 hover:text-red-700 ml-4 p-1 rounded"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </td>
        </tr>
      );
    });
  };

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl md:text-3xl font-extrabold mb-6 text-blue-800 flex items-center gap-3">
        <DollarSign className="w-6 h-6" /> Payment Log
      </h1>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <SummaryCard
          title="Total Paid"
          value={`$${totals.totalPaid.toFixed(2)}`}
          icon={<DollarSign className="text-green-500 w-5 h-5" />}
        />
        <SummaryCard
          title="Total Unpaid Balance"
          value={`$${totals.totalBalance.toFixed(2)}`}
          icon={<DollarSign className="text-red-500 w-5 h-5" />}
        />
        <SummaryCard
          title="Total Patients"
          value={patients.length.toString()}
          icon={<Users className="text-blue-500 w-5 h-5" />}
        />
        <SummaryCard
          title="Pending Requested Services"
          value={pendingRequestedServices.length.toString()}
          icon={<Briefcase className="text-purple-500 w-5 h-5" />}
        />
      </div>

      {/* 🔍 Search */}
      <div className="mb-4 flex items-center gap-3">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by patient name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-full pl-9 pr-10 py-2 border rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          {searchQuery && (
            <button
              onClick={handleClearSearch}
              className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600"
              title="Clear"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <button
          onClick={handleSearch}
          className="px-4 py-2 bg-blue-600 text-white rounded-md text-sm hover:bg-blue-700 flex items-center gap-2"
        >
          {isSearching ? (
            <Loader2 className="animate-spin w-4 h-4" />
          ) : (
            <Search className="w-4 h-4" />
          )}
          Search
        </button>
      </div>

      {/* Regular Payment Form */}
      <form
        onSubmit={handleCreatePayment}
        className="bg-white shadow-lg rounded-lg p-4 md:p-6 mb-6 border border-gray-100"
      >
        <h2 className="text-lg font-bold mb-3 text-gray-700 flex items-center gap-2">
          <Calendar className="w-5 h-5" /> Record New Payment
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="border p-2 rounded-md text-sm"
            disabled={isSubmitting || isLoading || !auxDataLoaded}
          >
            <option value="">
              {isLoading ? "Loading Patients..." : "Select Patient"}
            </option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName || `${p.firstName} ${p.lastName}`}
              </option>
            ))}
          </select>

          <select
            value={serviceId}
            onChange={(e) => setServiceId(e.target.value)}
            className="border p-2 rounded-md text-sm"
            disabled={isSubmitting || isLoading || !auxDataLoaded}
          >
            <option value="">
              {isLoading ? "Loading Services..." : "Select Service"}
            </option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (${s.price.toFixed(2)})
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Amount Paid"
            value={amountPaid || ""}
            onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
            className="border p-2 rounded-md text-sm"
            min="0"
            step="0.01"
            disabled={isSubmitting}
          />

          <button
            type="submit"
            className={`px-3 py-2 rounded-md text-white font-semibold text-sm ${
              isSubmitting
                ? "bg-green-400 cursor-not-allowed"
                : "bg-green-600 hover:bg-green-700"
            }`}
            disabled={isSubmitting || isLoading || !auxDataLoaded}
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin w-4 h-4 inline mr-1" />
            ) : (
              "Submit"
            )}
          </button>
        </div>
      </form>

      {/* Pending Requested Service Payment Form */}
      {pendingRequestedServices.length > 0 && (
        <form
          onSubmit={handleCreatePendingPayment}
          className="bg-white shadow-lg rounded-lg p-4 md:p-6 mb-6 border border-gray-100"
        >
          <h2 className="text-lg font-bold mb-3 text-gray-700 flex items-center gap-2">
            <Calendar className="w-5 h-5" /> Pay Pending Requested Service
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="border p-2 rounded-md text-sm"
              disabled={isSubmitting || isLoading || !auxDataLoaded}
            >
              <option value="">
                {isLoading ? "Loading Patients..." : "Select Patient"}
              </option>
              {patients.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName || `${p.firstName} ${p.lastName}`}
                </option>
              ))}
            </select>

            <select
              value={pendingServiceId}
              onChange={(e) => setPendingServiceId(e.target.value)}
              className="border p-2 rounded-md text-sm"
              disabled={isSubmitting || isLoading || !auxDataLoaded}
            >
              <option value="">Select Pending Service</option>
              {pendingRequestedServices.map((ps) => (
                <option key={ps.recordId + ps.service.id} value={ps.service.id}>
                  {ps.service.name} (${ps.service.price.toFixed(2)})
                </option>
              ))}
            </select>

            <input
              type="number"
              placeholder="Amount Paid"
              value={amountPaid || ""}
              onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
              className="border p-2 rounded-md text-sm"
              min="0"
              step="0.01"
              disabled={isSubmitting}
            />

            <button
              type="submit"
              className={`px-3 py-2 rounded-md text-white font-semibold text-sm ${
                isSubmitting
                  ? "bg-blue-400 cursor-not-allowed"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
              disabled={isSubmitting || isLoading || !auxDataLoaded}
            >
              {isSubmitting ? (
                <Loader2 className="animate-spin w-4 h-4 inline mr-1" />
              ) : (
                "Pay Pending"
              )}
            </button>
          </div>
        </form>
      )}

      {/* Table */}
      <div className="overflow-x-auto bg-white rounded-lg shadow-sm border border-gray-100">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-700 text-white">
            <tr>
              <th className="p-3 text-left">Patient</th>
              <th className="p-3 text-left">Card Number</th>
              <th className="p-3 text-left">Service</th>
              <th className="p-3 text-left">Service Cost</th>
              <th className="p-3 text-left">Amount Paid</th>
              <th className="p-3 text-left">Remaining Balance</th>
              <th className="p-3 text-left">Total Unpaid</th>
              <th className="p-3 text-left">Date & Actions</th>
            </tr>
          </thead>
          <tbody>{renderPaymentRows()}</tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center mt-4 gap-2">
          <button
            onClick={() => handlePageChange(currentPage - 1)}
            disabled={currentPage === 1}
            className="px-2 py-1 rounded border hover:bg-gray-100"
          >
            Prev
          </button>
          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => handlePageChange(i + 1)}
              className={`px-2 py-1 rounded border ${
                currentPage === i + 1
                  ? "bg-blue-500 text-white"
                  : "hover:bg-gray-100"
              }`}
            >
              {i + 1}
            </button>
          ))}
          <button
            onClick={() => handlePageChange(currentPage + 1)}
            disabled={currentPage === totalPages}
            className="px-2 py-1 rounded border hover:bg-gray-100"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
