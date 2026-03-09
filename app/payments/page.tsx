"use client";

import { useEffect, useState, useCallback } from "react";
import api, { BASE_API_URL } from "@/lib/api";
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
import { Pagination } from "@/components/ui/pagination";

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
  requestedService: {
    id: number;
    baseService: {
      id: number;
      name: string;
    };
  };
  service: {
    id: number;
    name: string;
  };
  amountPaid: number;
  serviceCost: number;
  remainingBalance: number;
  method: string;
  bankName: string | null;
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
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-center justify-between">
      <div className="flex flex-col gap-1">
        <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{title}</p>
        <p className="text-2xl font-extrabold text-brand-dark">{value}</p>
      </div>
      <div className="p-3 rounded-2xl bg-gray-50 text-brand-blue shadow-inner">{icon}</div>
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
  const [method, setMethod] = useState("Cash");
  const [bankName, setBankName] = useState("");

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
  const [pageSize, setPageSize] = useState(10);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

  // ------------------ Fetching ------------------
  const fetchTotals = useCallback(async () => {
    try {
      const res = await api.get<Totals>(`${PAYMENT_API_URL}?totals=true`);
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
      const res = await api.get<Service[]>(SERVICE_API_URL);
      setServices(res.data.map((s) => ({ ...s, price: Number(s.price) || 0 })));
    } catch (error) {
      console.error(error);
      toast.error("Failed to load service list.");
    }
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      const res = await api.get<Patient[]>(PATIENT_API_URL);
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

        const res = await api.get<Payment[]>(url);

        const sanitizedPayments = res.data.map((p: any) => ({
          ...p,
          amountPaid: Number(p.amountPaid || 0),
          serviceCost: Number(p.serviceCost || 0),
          remainingBalance: Number(p.remainingBalance || 0),
          service: p.requestedService?.baseService || { id: 0, name: "Unknown" },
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
      const res = await api.get<{ count: number; records: any[] }>(
        `${BASE_API_URL}/record/patient/${patientId}`
      );
      const pending: PendingService[] = [];
      res.data.records.forEach((record) => {
        record.services
          ?.filter((s: any) => s.payment_status !== "Paid")
          .forEach((s: any) => {
            pending.push({
              recordId: record.id,
              service: {
                id: s.id,
                name: s.baseService?.name || "Unknown Service",
                price: Number(s.baseService?.price || 0)
              },
              doctor: record.doctor,
              createdAt: record.createdAt,
            });
          });
      });
      setPendingRequestedServices(pending);
    } catch (error: any) {
      console.error(error);
      if (error.response?.status !== 404) {
        toast.error("Failed to load pending requested services.");
      }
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

  // Handle query params for pre-filling
  useEffect(() => {
    if (typeof window !== "undefined" && auxDataLoaded) {
      const urlParams = new URLSearchParams(window.location.search);
      const qPatientId = urlParams.get("patientId");
      const qService = urlParams.get("service");

      if (qPatientId) setPatientId(qPatientId);
      if (qService) {
        const found = services.find(s => s.name.toLowerCase() === qService.toLowerCase());
        if (found) {
          setServiceId(found.id.toString());
          setAmountPaid(found.price);
        }
      }
    }
  }, [auxDataLoaded, services]);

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
      const res = await api.post(
        PAYMENT_API_URL,
        {
          patientId,
          serviceId,
          amountPaid,
          method,
          bankName: method === "Bank" ? bankName : null,
        }
      );
      toast.success(
        `✅ Payment recorded. Patient total unpaid: Birr ${Number(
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
      await api.post(
        `${PAYMENT_API_URL}`,
        {
          patientId,
          requestedServiceId: pendingServiceId,
          amountPaid,
          method,
          bankName: method === "Bank" ? bankName : null,
        }
      );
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
      const res = await api.delete(`${PAYMENT_API_URL}/${id}`);
      toast.success(
        `Payment deleted. Patient total unpaid: Birr ${Number(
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
    setCurrentPage(page);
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
          ? "bg-red-50 text-brand-red"
          : "bg-green-50 text-brand-green";

      return (
        <tr key={p.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
          <td className="p-4 font-semibold text-gray-900">{patientName}</td>
          <td className="p-4 text-gray-600 font-mono text-xs">{patientData?.cardNumber || "—"}</td>
          <td className="p-4 text-gray-600">{p.service.name}</td>
          <td className="p-4 text-right font-bold text-gray-900">
            Birr {p.serviceCost.toFixed(2)}
          </td>
          <td className="p-4 text-right font-bold text-brand-green">
            Birr {p.amountPaid.toFixed(2)}
          </td>
          <td className="p-4 text-right">
            <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${balanceStyle}`}>
              Birr {p.remainingBalance.toFixed(2)}
            </span>
          </td>
          <td className="p-4 text-right font-extrabold text-brand-dark">
            Birr {patientTotals[p.patient.id]?.toFixed(2) || 0}
          </td>
          <td className="p-4">
            <div className="flex flex-col gap-0.5">
              <span className="text-[10px] font-bold text-gray-900 uppercase tracking-tight">{p.method}</span>
              {p.bankName && <span className="text-[9px] text-gray-500 font-medium italic">{p.bankName}</span>}
            </div>
          </td>
          <td className="p-4 flex items-center justify-between">
            <span className="text-gray-400 text-xs font-medium">{formatDate(p.createdAt)}</span>
            <button
              onClick={() => handleDeletePayment(p.id)}
              className="text-brand-red hover:text-opacity-80 transition-colors p-1"
              title="Delete"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </td>
        </tr >
      );
    });
  };

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-8">
        <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark text-left w-full">
          <DollarSign className="text-brand-blue" size={28} /> Payment Log
        </h1>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <SummaryCard
          title="Total Paid"
          value={`Birr ${totals.totalPaid.toFixed(2)}`}
          icon={<DollarSign className="text-green-500 w-5 h-5" />}
        />
        <SummaryCard
          title="Total Unpaid Balance"
          value={`Birr ${totals.totalBalance.toFixed(2)}`}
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
      <div className="mb-6 flex items-center gap-4 bg-white p-2 pl-4 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center flex-1 min-w-[300px]">
          <input
            type="text"
            placeholder="Search by patient name or ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-full py-2 text-sm focus:outline-none bg-transparent placeholder:text-gray-400"
          />
          <X className={`w-4 h-4 text-gray-300 mr-3 cursor-pointer hover:text-gray-500 transition-colors ${searchQuery ? 'opacity-100' : 'opacity-0'}`} onClick={handleClearSearch} />
          <span className="text-gray-400 px-3 border-r border-gray-100">
            <Search size={18} />
          </span>
        </div>
        <button
          onClick={handleSearch}
          className="flex items-center gap-2 bg-blue text-white px-5 py-2 rounded-xl text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
        >
          {isSearching ? <Loader2 className="animate-spin w-4 h-4" /> : <Search className="w-4 h-4" />}
          Search
        </button>
      </div>

      {/* Regular Payment Form */}
      <form
        onSubmit={handleCreatePayment}
        className="bg-white shadow-sm rounded-2xl p-6 mb-8 border border-gray-100"
      >
        <h2 className="text-lg font-bold mb-5 text-brand-dark flex items-center gap-2">
          <Calendar className="text-brand-green" size={20} /> Record New Payment
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <select
            value={patientId}
            onChange={(e) => setPatientId(e.target.value)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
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
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            disabled={isSubmitting || isLoading || !auxDataLoaded}
          >
            <option value="">
              {isLoading ? "Loading Services..." : "Select Service"}
            </option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} (Birr {s.price.toFixed(2)})
              </option>
            ))}
          </select>

          <input
            type="number"
            placeholder="Amount Paid"
            value={amountPaid || ""}
            onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            min="0"
            step="0.01"
            disabled={isSubmitting}
          />

          <select
            value={method}
            onChange={(e) => setMethod(e.target.value)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            disabled={isSubmitting}
          >
            <option value="Cash">Cash</option>
            <option value="Bank">Bank Transfer</option>
          </select>

          {method === "Bank" && (
            <input
              type="text"
              placeholder="Bank Name (e.g., CBE, BOA)"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all md:col-span-1"
              disabled={isSubmitting}
            />
          )}

          <div className={method === "Bank" ? "md:col-span-2" : "md:col-span-1"} />

          <button
            type="submit"
            className="bg-green text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95 disabled:bg-gray-200 disabled:text-gray-400"
            disabled={isSubmitting || isLoading || !auxDataLoaded}
          >
            {isSubmitting ? (
              <Loader2 className="animate-spin w-4 h-4 inline mr-1" />
            ) : (
              "Record Payment"
            )}
          </button>
        </div>
      </form>

      {/* Pending Requested Service Payment Form */}
      {pendingRequestedServices.length > 0 && (
        <form
          onSubmit={handleCreatePendingPayment}
          className="bg-white shadow-sm rounded-2xl p-6 mb-8 border border-gray-100"
        >
          <h2 className="text-lg font-bold mb-5 text-brand-dark flex items-center gap-2">
            <Calendar className="text-brand-blue" size={20} /> Pay Pending Requested Service
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <select
              value={patientId}
              onChange={(e) => setPatientId(e.target.value)}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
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
              onChange={(e) => {
                const id = e.target.value;
                setPendingServiceId(id);
                const found = pendingRequestedServices.find(ps => ps.service.id.toString() === id);
                if (found) setAmountPaid(found.service.price);
              }}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
              disabled={isSubmitting || isLoading || !auxDataLoaded}
            >
              <option value="">Select Pending Service</option>
              {pendingRequestedServices.map((ps) => (
                <option key={ps.recordId + ps.service.id} value={ps.service.id}>
                  {ps.service.name} (Birr {ps.service.price.toFixed(2)})
                </option>
              ))}
            </select>
            <input
              type="number"
              placeholder="Amount Paid"
              value={amountPaid || ""}
              onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
              min="0"
              step="0.01"
              disabled={isSubmitting}
            />

            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
              disabled={isSubmitting}
            >
              <option value="Cash">Cash</option>
              <option value="Bank">Bank Transfer</option>
            </select>

            {method === "Bank" && (
              <input
                type="text"
                placeholder="Bank Name"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isSubmitting}
              />
            )}

            <div className={method === "Bank" ? "md:col-span-2" : "md:col-span-1"} />

            <button
              type="submit"
              className="bg-blue text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95 disabled:bg-gray-200 disabled:text-gray-400"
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
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
        <table className="w-full text-sm text-left">
          <thead className="bg-black/85 text-white">
            <tr>
              <th className="p-4 font-bold tracking-wide">Patient</th>
              <th className="p-4 font-bold tracking-wide">Card Number</th>
              <th className="p-4 font-bold tracking-wide">Service</th>
              <th className="p-4 font-bold tracking-wide text-right">Service Cost</th>
              <th className="p-4 font-bold tracking-wide text-right">Amount Paid</th>
              <th className="p-4 font-bold tracking-wide text-right">Remaining Balance</th>
              <th className="p-4 font-bold tracking-wide text-right">Total Unpaid</th>
              <th className="p-4 font-bold tracking-wide">Method</th>
              <th className="p-4 font-bold tracking-wide">Date & Actions</th>
            </tr>
          </thead>
          <tbody>{renderPaymentRows()}</tbody>
        </table>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalResults={payments.length}
        onPageChange={handlePageChange}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
