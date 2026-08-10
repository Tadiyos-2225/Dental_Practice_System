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
  AlertCircle,
} from "lucide-react";
import toast from "react-hot-toast";
import { Pagination } from "@/components/ui/pagination";
import ReceiptModal from "@/components/Billing/ReceiptModal";
import { Printer } from "lucide-react";

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  cardNumber: string;
  phoneNumber?: string;
}

interface Service {
  id: number;
  name: string;
  price: number;
  isPerUnit?: boolean;
  unit?: string;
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
    discount: number;
    baseService: {
      id: number;
      name: string;
    };
  };
  service: {
    id: number;
    name: string;
  };
  discount: number;
  amountPaid: number;
  serviceCost: number;
  remainingBalance: number;
  method: string;
  bankName: string | null;
  ftNumber: string | null;
  companyName: string | null;
  note: string | null;
  createdAt: string;
  splits?: {
    amountPaid: number;
    method: string;
    bankName: string | null;
    ftNumber: string | null;
    companyName: string | null;
    note: string | null;
  }[];
}

interface PendingServiceData {
  id: number;
  name: string;
  price: number;
  dueBalance: number;
  paidBalance: number;
  paymentStatus: string;
  isPerUnit?: boolean;
  unit?: string;
}

interface PendingService {
  recordId: string;
  service: PendingServiceData;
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

  // ── Regular payment form state ──
  const [patientId, setPatientId] = useState("");
  const [patientSearch, setPatientSearch] = useState("");
  const [showPatientDropdown, setShowPatientDropdown] = useState(false);
  const [serviceId, setServiceId] = useState("");
  const [quantity, setQuantity] = useState<number>(1);
  const [amountPaid, setAmountPaid] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [method, setMethod] = useState("Cash");
  const [bankName, setBankName] = useState("");
  const [ftNumber, setFtNumber] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [note, setNote] = useState("");

  // ── Pending payment form state (SEPARATE from regular form) ──
  const [pendingPatientId, setPendingPatientId] = useState("");
  const [pendingPatientSearch, setPendingPatientSearch] = useState("");
  const [showPendingPatientDropdown, setShowPendingPatientDropdown] = useState(false);
  const [pendingServiceId, setPendingServiceId] = useState("");
  const [pendingQuantity, setPendingQuantity] = useState<number>(1);
  const [pendingAmountPaid, setPendingAmountPaid] = useState<number>(0);
  const [pendingDiscountAmount, setPendingDiscountAmount] = useState<number>(0);
  const [pendingMethod, setPendingMethod] = useState("Cash");
  const [pendingBankName, setPendingBankName] = useState("");
  const [pendingFtNumber, setPendingFtNumber] = useState("");
  const [pendingCompanyName, setPendingCompanyName] = useState("");
  const [pendingNote, setPendingNote] = useState("");

  // UI state
  const [totals, setTotals] = useState<Totals>({
    totalPaid: 0,
    totalBalance: 0,
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearching, setIsSearching] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isPendingSubmitting, setIsPendingSubmitting] = useState(false);
  const [auxDataLoaded, setAuxDataLoaded] = useState(false);
  const [showReceipt, setShowReceipt] = useState<Payment | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  // Filter patients by search query
  const filterPatients = (query: string) => {
    if (!query) return patients;
    const lowerQ = query.toLowerCase();
    return patients.filter(p =>
      `${p.firstName} ${p.lastName}`.toLowerCase().includes(lowerQ) ||
      (p.cardNumber && String(p.cardNumber).includes(lowerQ)) ||
      (p.phoneNumber && String(p.phoneNumber).includes(lowerQ))
    );
  };

  const filteredPatients = filterPatients(patientSearch);
  const filteredPendingPatients = filterPatients(pendingPatientSearch);

  // Helper to get selected service details
  const selectedService = services.find(s => s.id.toString() === serviceId);
  const selectedPendingService = pendingRequestedServices.find(
    (ps) => ps.service.id.toString() === pendingServiceId
  );

  // ------------------ Fetching ------------------
  const fetchTotals = useCallback(async () => {
    try {
      const res = await api.get<Totals>(`${PAYMENT_API_URL}?totals=true`);
      setTotals({
        totalPaid: Number(res.data.totalPaid || 0),
        totalBalance: Number(res.data.totalBalance || 0),
      });
    } catch (error) {
      toast.error("Failed to load totals");
    }
  }, []);

  const fetchServices = useCallback(async () => {
    try {
      const res = await api.get<Service[]>(SERVICE_API_URL);
      setServices(res.data.map((s) => ({ ...s, price: Number(s.price) || 0 })));
    } catch (error) {
      toast.error("Failed to load service list.");
    }
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      const res = await api.get<Patient[]>(PATIENT_API_URL);
      setPatients(res.data);
    } catch (error) {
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
          discount: Number(p.requestedService?.discount || 0),
          service: p.requestedService?.baseService || { id: 0, name: "Unknown" },
        }));

        setPayments(sanitizedPayments);
        setCurrentPage(1);

        // Group by requestedService to get latest remaining balance for each service
        const latestRemainingPerService: { [serviceId: number]: { patientId: string; balance: number } } = {};
        sanitizedPayments.forEach((p) => {
          const reqServId = p.requestedService?.id || Number(p.id);
          if (!(reqServId in latestRemainingPerService)) {
            latestRemainingPerService[reqServId] = {
              patientId: p.patient.id,
              balance: p.remainingBalance,
            };
          }
        });

        const totalsPerPatient: PatientTotals = {};
        Object.values(latestRemainingPerService).forEach(({ patientId, balance }) => {
          totalsPerPatient[patientId] = (totalsPerPatient[patientId] || 0) + balance;
        });
        setPatientTotals(totalsPerPatient);

        fetchTotals();
      } catch (error: any) {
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

  const fetchPendingRequestedServices = useCallback(async (targetPatientId: string) => {
    if (!targetPatientId) return setPendingRequestedServices([]);
    try {
      const res = await api.get<{ count: number; records: any[] }>(
        `${BASE_API_URL}/record/patient/${targetPatientId}`
      );
      const pending: PendingService[] = [];
      res.data.records.forEach((record) => {
        record.services
          ?.filter((s: any) => s.payment_status !== "Paid")
          .forEach((s: any) => {
            const basePrice = Number(s.baseService?.price || 0);
            const paidBalance = Number(s.paid_balance || 0);
            const dueBalance = Number(s.due_balance ?? (basePrice - paidBalance));
            pending.push({
              recordId: record.id,
              service: {
                id: s.id,
                name: s.baseService?.name || "Unknown Service",
                price: basePrice,
                dueBalance: Math.max(dueBalance, 0),
                paidBalance,
                paymentStatus: s.payment_status || "Unpaid",
                isPerUnit: s.baseService?.isPerUnit,
                unit: s.baseService?.unit,
              },
              doctor: record.doctor,
              createdAt: record.createdAt,
            });
          });
      });
      setPendingRequestedServices(pending);
    } catch (error: any) {
      if (error.response?.status !== 404) {
        toast.error("Failed to load pending requested services.");
      }
      setPendingRequestedServices([]);
    }
  }, []);

  const fetchAllAuxData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchPatients(), fetchServices(), fetchTotals()]);
    setAuxDataLoaded(true);
    setIsLoading(false);
  }, [fetchPatients, fetchServices, fetchTotals]);

  // ------------------ Effects ------------------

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
          const qty = found.isPerUnit ? 1 : 1;
          setQuantity(qty);
          setAmountPaid(found.price * qty);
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

  // Fetch pending services when pendingPatientId changes
  useEffect(() => {
    fetchPendingRequestedServices(pendingPatientId);
    setPendingServiceId("");
    setPendingAmountPaid(0);
    setPendingDiscountAmount(0);
  }, [pendingPatientId, fetchPendingRequestedServices]);

  useEffect(() => {
    if (selectedService && selectedService.isPerUnit) {
      const qty = quantity || 1;
      const newTotal = selectedService.price * qty;
      setAmountPaid(newTotal);
    }
  }, [quantity, selectedService]);

  useEffect(() => {
    if (selectedPendingService && selectedPendingService.service.isPerUnit) {
      const qty = pendingQuantity || 1;
      setPendingAmountPaid(selectedPendingService.service.price * qty);
    }
  }, [pendingQuantity, selectedPendingService]);

  // ------------------ Handlers ------------------

  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !serviceId || amountPaid <= 0)
      return toast.error("Please select patient/service and enter amount");
    if (method === "Bank" && (!bankName || !ftNumber))
      return toast.error("Bank Name and FT Number are required for Bank payments");
    if (method === "Credit" && !companyName)
      return toast.error("Company Name is required for Credit payments");

    setIsSubmitting(true);
    try {
      const res = await api.post(PAYMENT_API_URL, {
        patientId,
        serviceId,
        amountPaid,
        method,
        bankName: method === "Bank" ? bankName : null,
        ftNumber: method === "Bank" ? ftNumber : null,
        companyName: method === "Credit" ? companyName : null,
        note: method === "Credit" ? note : null,
        quantity,
        ...(discountAmount > 0 && { discount: discountAmount }),
      });
      toast.success(
        `✅ Payment recorded. Patient total unpaid: Birr ${Number(
          res.data.totalRemainingBalance ?? res.data.totalRemainingBalanceForPatient ?? 0
        ).toFixed(2)}`
      );
      setPatientId("");
      setServiceId("");
      setQuantity(1);
      setAmountPaid(0);
      setDiscountAmount(0);
      setBankName("");
      setFtNumber("");
      setCompanyName("");
      setNote("");
      fetchPayments(searchQuery);
    } catch (error) {
      toast.error("Error creating payment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreatePendingPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingServiceId || !pendingPatientId || pendingAmountPaid <= 0)
      return toast.error("Please select a patient, a pending service and enter amount paid");
    if (pendingMethod === "Bank" && (!pendingBankName || !pendingFtNumber))
      return toast.error("Bank Name and FT Number are required for Bank payments");
    if (pendingMethod === "Credit" && !pendingCompanyName)
      return toast.error("Company Name is required for Credit payments");

    setIsPendingSubmitting(true);
    try {
      const res = await api.post(PAYMENT_API_URL, {
        patientId: pendingPatientId,
        requestedServiceId: Number(pendingServiceId),
        amountPaid: pendingAmountPaid,
        method: pendingMethod,
        bankName: pendingMethod === "Bank" ? pendingBankName : null,
        ftNumber: pendingMethod === "Bank" ? pendingFtNumber : null,
        companyName: pendingMethod === "Credit" ? pendingCompanyName : null,
        note: pendingMethod === "Credit" ? pendingNote : null,
        quantity: pendingQuantity,
        ...(pendingDiscountAmount > 0 && { discount: pendingDiscountAmount }),
      });
      toast.success(
        `✅ Pending service payment recorded. Patient total unpaid: Birr ${Number(
          res.data.totalRemainingBalance ?? res.data.totalRemainingBalanceForPatient ?? 0
        ).toFixed(2)}`
      );
      setPendingServiceId("");
      setPendingQuantity(1);
      setPendingAmountPaid(0);
      setPendingDiscountAmount(0);
      setPendingBankName("");
      setPendingFtNumber("");
      setPendingCompanyName("");
      setPendingNote("");
      fetchPayments(searchQuery);
      fetchPendingRequestedServices(pendingPatientId);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || "Error recording pending service payment");
    } finally {
      setIsPendingSubmitting(false);
    }
  };

  const handleDeletePayment = (id: string) => {
    toast((t) => (
      <div className="flex flex-col gap-3">
        <p className="font-bold text-gray-800">Delete Payment?</p>
        <p className="text-xs text-gray-500">Are you sure you want to permanently delete this payment?</p>
        <div className="flex justify-end gap-2 mt-2">
          <button
            onClick={() => toast.dismiss(t.id)}
            className="px-3 py-1.5 text-[10px] font-black uppercase tracking-widest text-gray-400 hover:text-gray-600 transition-all"
          >
            Cancel
          </button>
          <button
            onClick={async () => {
              toast.dismiss(t.id);
              try {
                const res = await api.delete(`${PAYMENT_API_URL}/${id}`);
                toast.success(
                  `Payment deleted. Patient total unpaid: Birr ${Number(
                    res.data.totalRemainingBalance ?? res.data.totalRemainingBalanceForPatient ?? 0
                  ).toFixed(2)}`
                );
                fetchPayments(searchQuery);
              } catch (error: any) {
                toast.error(error.response?.data?.message || error.message || "Error deleting payment");
              }
            }}
            className="px-4 py-1.5 bg-red-600 text-white text-[10px] font-black uppercase tracking-widest rounded-lg shadow-lg shadow-red-600/10 hover:bg-red-700 transition-all"
          >
            Delete
          </button>
        </div>
      </div>
    ), { duration: 6000 });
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

  const renderPaymentRows = () => {
    if (isLoading)
      return (
        <tr>
          <td colSpan={10} className="p-4 text-center text-blue-600">
            <Loader2 className="animate-spin inline mr-2 w-5 h-5" /> Loading...
          </td>
        </tr>
      );

    if (paginatedPayments.length === 0)
      return (
        <tr>
          <td colSpan={10} className="p-4 text-center text-gray-500">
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
          <td className="p-4 text-right font-bold text-purple-600">
            {p.discount > 0 ? `Birr ${p.discount.toFixed(2)}` : "—"}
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
          <td className="p-4">
            <div className="flex flex-col gap-0.5">
              {p.ftNumber && <span className="text-sm font-medium text-gray-700">FT: {p.ftNumber}</span>}
              {p.companyName && <span className="text-sm font-medium text-gray-700">Company: {p.companyName}</span>}
              {p.note && <span className="text-xs text-gray-500 italic">Note: {p.note}</span>}
              {!p.ftNumber && !p.companyName && !p.note && <span className="text-gray-300 text-xs">—</span>}
            </div>
          </td>
          <td className="p-4 flex items-center justify-between">
            <span className="text-gray-400 text-xs font-medium">{formatDate(p.createdAt)}</span>
            <div className="flex items-center gap-1">
              <button
                onClick={() => setShowReceipt(p)}
                className="text-brand-blue hover:text-opacity-80 transition-colors p-1"
                title="Print Receipt"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                onClick={() => handleDeletePayment(p.id)}
                className="text-brand-red hover:text-opacity-80 transition-colors p-1"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </td>
        </tr>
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

      {/* Search */}
      <div className="mb-6 flex items-center gap-4 bg-white p-2 pl-4 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex items-center flex-1 min-w-[300px]">
          <input
            type="text"
            placeholder="Search by patient name, card number, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="w-full py-2 text-sm focus:outline-none bg-transparent placeholder:text-gray-400"
          />
          <X
            className={`w-4 h-4 text-gray-300 mr-3 cursor-pointer hover:text-gray-500 transition-colors ${searchQuery ? "opacity-100" : "opacity-0"}`}
            onClick={handleClearSearch}
          />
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

      {/* ── Regular Payment Form ── */}
      <form
        onSubmit={handleCreatePayment}
        className="bg-white shadow-sm rounded-2xl p-6 mb-8 border border-gray-100"
      >
        <h2 className="text-lg font-bold mb-5 text-brand-dark flex items-center gap-2">
          <Calendar className="text-brand-green" size={20} /> Record New Payment
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="relative">
            <input
              type="text"
              placeholder="Search patient by name, card, or phone *"
              value={
                patientId
                  ? patients.find(p => p.id === patientId)?.fullName ||
                    `${patients.find(p => p.id === patientId)?.firstName} ${
                      patients.find(p => p.id === patientId)?.lastName
                    }`
                  : patientSearch
              }
              onFocus={() => setShowPatientDropdown(true)}
              onChange={(e) => {
                setPatientSearch(e.target.value);
                setPatientId("");
                setShowPatientDropdown(true);
              }}
              onBlur={() => setTimeout(() => setShowPatientDropdown(false), 200)}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all w-full"
              disabled={isSubmitting || isLoading || !auxDataLoaded}
            />
            {showPatientDropdown && (
              <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-gray-100 rounded-xl shadow-lg max-h-60 overflow-y-auto">
                {filteredPatients.length === 0 ? (
                  <div className="p-3 text-sm text-gray-500">No patients found</div>
                ) : (
                  filteredPatients.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => {
                        setPatientId(p.id);
                        setPatientSearch("");
                        setShowPatientDropdown(false);
                      }}
                      className="p-3 hover:bg-gray-50 cursor-pointer text-sm"
                    >
                      <div className="font-medium">
                        {p.fullName || `${p.firstName} ${p.lastName}`}
                      </div>
                      {p.cardNumber && (
                        <div className="text-xs text-gray-500">Card: {p.cardNumber}</div>
                      )}
                      {p.phoneNumber && (
                        <div className="text-xs text-gray-500">Phone: {p.phoneNumber}</div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          <select
            value={serviceId}
            onChange={(e) => {
              const s = services.find(sv => sv.id.toString() === e.target.value);
              setServiceId(e.target.value);
              if (s) {
                if (s.isPerUnit) {
                  setQuantity(1);
                  setAmountPaid(s.price);
                } else {
                  setAmountPaid(s.price);
                }
              }
            }}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            disabled={isSubmitting || isLoading || !auxDataLoaded}
            required
          >
            <option value="">
              {isLoading ? "Loading Services..." : "Select Service *"}
            </option>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} {s.isPerUnit ? `(per ${s.unit || 'unit'})` : ""} (Birr {s.price.toFixed(2)})
              </option>
            ))}
          </select>

          {selectedService?.isPerUnit && (
            <input
              type="number"
              placeholder="Quantity / Teeth Count *"
              value={quantity || ""}
              onChange={(e) => setQuantity(Math.max(Number(e.target.value) || 1, 1))}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
              min="1"
              step="1"
              disabled={isSubmitting}
              required
            />
          )}

          <input
            type="number"
            placeholder="Amount Paid *"
            value={amountPaid || ""}
            onChange={(e) => setAmountPaid(parseFloat(e.target.value) || 0)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            min="0"
            step="0.01"
            disabled={isSubmitting || !!selectedService?.isPerUnit}
            required
          />

          <input
            type="number"
            placeholder="Discount (Birr)"
            value={discountAmount || ""}
            onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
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
            required
          >
            <option value="Cash">Cash</option>
            <option value="Bank">Bank Transfer</option>
            <option value="Credit">Credit</option>
          </select>

          {method === "Bank" && (
            <>
              <input
                type="text"
                placeholder="Bank Name (e.g., CBE, BOA) *"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isSubmitting}
                required
              />
              <input
                type="text"
                placeholder="FT Number / Transaction ID *"
                value={ftNumber}
                onChange={(e) => setFtNumber(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isSubmitting}
                required
              />
            </>
          )}

          {method === "Credit" && (
            <>
              <input
                type="text"
                placeholder="Company Name *"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isSubmitting}
                required
              />
              <input
                type="text"
                placeholder="Note (Optional)"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isSubmitting}
              />
            </>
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

      {/* ── Pay Pending Requested Service Form ── */}
      <form
        onSubmit={handleCreatePendingPayment}
        className="bg-white shadow-sm rounded-2xl p-6 mb-8 border border-gray-100"
      >
        <h2 className="text-lg font-bold mb-1 text-brand-dark flex items-center gap-2">
          <Briefcase className="text-brand-blue" size={20} /> Pay Pending Requested Service
        </h2>
        <p className="text-xs text-gray-400 mb-5 font-medium">
          Select a patient to view their unpaid requested services from medical records.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {/* Patient selector — independent from regular form */}
          <select
            value={pendingPatientId}
            onChange={(e) => setPendingPatientId(e.target.value)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            disabled={isPendingSubmitting || isLoading || !auxDataLoaded}
            required
          >
            <option value="">
              {isLoading ? "Loading Patients..." : "Select Patient *"}
            </option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.fullName || `${p.firstName} ${p.lastName}`}
              </option>
            ))}
          </select>

          {/* Pending service selector */}
          <select
            value={pendingServiceId}
            onChange={(e) => {
              const id = e.target.value;
              setPendingServiceId(id);
              const found = pendingRequestedServices.find(
                (ps) => ps.service.id.toString() === id
              );
              if (found) {
                setPendingAmountPaid(found.service.dueBalance > 0 ? found.service.dueBalance : found.service.price);
                if (found.service.isPerUnit) {
                  setPendingQuantity(1);
                }
              }
            }}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            disabled={isPendingSubmitting || !pendingPatientId || isLoading}
            required
          >
            <option value="">
              {!pendingPatientId
                ? "Select patient first"
                : pendingRequestedServices.length === 0
                  ? "No pending services"
                  : "Select Pending Service *"}
            </option>
            {pendingRequestedServices.map((ps) => (
              <option key={ps.recordId + ps.service.id} value={ps.service.id}>
                {ps.service.name} {ps.service.isPerUnit ? `(per ${ps.service.unit || 'unit'})` : ""} — Due: Birr {ps.service.dueBalance.toFixed(2)}
                {ps.service.paidBalance > 0 ? ` (Paid: Birr ${ps.service.paidBalance.toFixed(2)})` : ""}
              </option>
            ))}
          </select>

          {selectedPendingService?.service.isPerUnit && (
            <input
              type="number"
              placeholder="Quantity / Teeth Count *"
              value={pendingQuantity || ""}
              onChange={(e) => setPendingQuantity(Math.max(Number(e.target.value) || 1, 1))}
              className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
              min="1"
              step="1"
              disabled={isPendingSubmitting}
              required
            />
          )}

          <input
            type="number"
            placeholder="Amount Paid *"
            value={pendingAmountPaid || ""}
            onChange={(e) => setPendingAmountPaid(parseFloat(e.target.value) || 0)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            min="0"
            step="0.01"
            disabled={isPendingSubmitting || !!selectedPendingService?.service.isPerUnit}
            required
          />

          <input
            type="number"
            placeholder="Discount (Birr)"
            value={pendingDiscountAmount || ""}
            onChange={(e) => setPendingDiscountAmount(parseFloat(e.target.value) || 0)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            min="0"
            step="0.01"
            disabled={isPendingSubmitting}
          />

          <select
            value={pendingMethod}
            onChange={(e) => setPendingMethod(e.target.value)}
            className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
            disabled={isPendingSubmitting}
            required
          >
            <option value="Cash">Cash</option>
            <option value="Bank">Bank Transfer</option>
            <option value="Credit">Credit</option>
          </select>

          {pendingMethod === "Bank" && (
            <>
              <input
                type="text"
                placeholder="Bank Name *"
                value={pendingBankName}
                onChange={(e) => setPendingBankName(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isPendingSubmitting}
                required
              />
              <input
                type="text"
                placeholder="FT Number / Transaction ID *"
                value={pendingFtNumber}
                onChange={(e) => setPendingFtNumber(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isPendingSubmitting}
                required
              />
            </>
          )}

          {pendingMethod === "Credit" && (
            <>
              <input
                type="text"
                placeholder="Company Name *"
                value={pendingCompanyName}
                onChange={(e) => setPendingCompanyName(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isPendingSubmitting}
                required
              />
              <input
                type="text"
                placeholder="Note (Optional)"
                value={pendingNote}
                onChange={(e) => setPendingNote(e.target.value)}
                className="border border-gray-100 bg-gray-50 p-3 rounded-xl text-sm focus:ring-2 focus:ring-brand-blue/20 outline-none transition-all"
                disabled={isPendingSubmitting}
              />
            </>
          )}


          {/* Service info preview */}
          {selectedPendingService && (
            <div className="md:col-span-4 flex flex-wrap gap-4 px-4 py-3 bg-blue-50 border border-blue-100 rounded-xl text-xs font-bold text-blue-700">
              <span>Service: <span className="text-gray-700">{selectedPendingService.service.name}</span></span>
              <span>Total Cost: <span className="text-gray-700">Birr {selectedPendingService.service.price.toFixed(2)}</span></span>
              <span>Already Paid: <span className="text-green-600">Birr {selectedPendingService.service.paidBalance.toFixed(2)}</span></span>
              <span>Remaining Due: <span className="text-red-600">Birr {selectedPendingService.service.dueBalance.toFixed(2)}</span></span>
              <span>Status: <span className={selectedPendingService.service.paymentStatus === "Partial" ? "text-yellow-600" : "text-red-600"}>{selectedPendingService.service.paymentStatus}</span></span>
              <span>Doctor: <span className="text-gray-700">Dr. {selectedPendingService.doctor?.username || "Unknown"}</span></span>
            </div>
          )}

          {/* No patient selected info */}
          {!pendingPatientId && (
            <div className="md:col-span-4 flex items-center gap-2 text-xs text-gray-400 font-medium px-1">
              <AlertCircle size={14} />
              Select a patient above to see their unpaid requested services.
            </div>
          )}

          {/* Patient selected but no pending services */}
          {pendingPatientId && pendingRequestedServices.length === 0 && (
            <div className="md:col-span-4 flex items-center gap-2 text-xs text-green-600 font-bold px-1">
              <AlertCircle size={14} />
              No pending requested services found for this patient. All services are paid.
            </div>
          )}

          <div className={pendingMethod === "Bank" ? "md:col-span-2" : "md:col-span-1"} />

          <button
            type="submit"
            className="bg-blue text-white px-5 py-3 rounded-xl text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95 disabled:bg-gray-200 disabled:text-gray-400"
            disabled={isPendingSubmitting || !pendingPatientId || !pendingServiceId || pendingAmountPaid <= 0}
          >
            {isPendingSubmitting ? (
              <Loader2 className="animate-spin w-4 h-4 inline mr-1" />
            ) : (
              "Pay Pending"
            )}
          </button>
        </div>
      </form>

      {/* Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
        <table className="w-full text-sm text-left">
          <thead className="bg-black/85 text-white">
            <tr>
              <th className="p-4 font-bold tracking-wide">Patient</th>
              <th className="p-4 font-bold tracking-wide">Card Number</th>
              <th className="p-4 font-bold tracking-wide">Service</th>
              <th className="p-4 font-bold tracking-wide text-right">Service Cost</th>
              <th className="p-4 font-bold tracking-wide text-right">Discount</th>
              <th className="p-4 font-bold tracking-wide text-right">Amount Paid</th>
              <th className="p-4 font-bold tracking-wide text-right">Remaining Balance</th>
              <th className="p-4 font-bold tracking-wide text-right">Total Unpaid</th>
              <th className="p-4 font-bold tracking-wide">Method</th>
              <th className="p-4 font-bold tracking-wide">Details</th>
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
        onPageChange={(page) => setCurrentPage(page)}
        onPageSizeChange={setPageSize}
      />
      {/* Receipt Modal */}
      {showReceipt && (
        <ReceiptModal
          patient={showReceipt.patient}
          service={showReceipt.service}
          payment={showReceipt}
          onClose={() => setShowReceipt(null)}
        />
      )}
    </div>
  );
}
