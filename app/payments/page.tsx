"use client";
import { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { DollarSign, Calendar, Users, Briefcase, Search, Loader2, Trash2, Filter } from "lucide-react";
import toast from "react-hot-toast";

interface Patient {
  id: string;
  firstName: string;
  lastName: string;
  fullName?: string;
  cardNumber: string;
}

interface Service {
  id: string;
  name: string;
  price: number | string;
}

interface Payment {
  id: string;
  patient: {
    id: string;
    firstName: string;
    lastName: string;
  };
  service: {
    id: string;
    name: string;
  };
  amountPaid: number;
  serviceCost: number;
  remainingBalance: number;
  createdAt: string;
}

interface Totals {
  totalPaid: number;
  totalBalance: number;
}

interface PatientTotals {
  [patientId: string]: number; // total unpaid per patient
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
  const [services, setServices] = useState<(Omit<Service, "price"> & { price: number })[]>([]);
  const [patientTotals, setPatientTotals] = useState<PatientTotals>({});

  // Form state
  const [patientId, setPatientId] = useState("");
  const [serviceId, setServiceId] = useState("");
  const [amountPaid, setAmountPaid] = useState<number>(0);

  // UI state
  const [totals, setTotals] = useState<Totals>({ totalPaid: 0, totalBalance: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [auxDataLoaded, setAuxDataLoaded] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);

  // Utilities
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });

  // --- Fetching ---
  const fetchTotals = useCallback(async () => {
    try {
      const res = await axios.get<Totals>(`${PAYMENT_API_URL}?totals=true`);
      setTotals({ totalPaid: Number(res.data.totalPaid || 0), totalBalance: Number(res.data.totalBalance || 0) });
    } catch (error) {
      console.error(error);
    }
  }, []);

  const fetchServices = useCallback(async () => {
    try {
      const res = await axios.get(SERVICE_API_URL);
      const sanitizedServices = res.data.map((s: Service) => ({ ...s, price: parseFloat(s.price as unknown as string) }));
      setServices(sanitizedServices);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load service list.");
    }
  }, []);

  const fetchPatients = useCallback(async () => {
    try {
      const res = await axios.get(PATIENT_API_URL);
      setPatients(res.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to load patient list.");
    }
  }, []);

  const fetchPayments = useCallback(async (query: string = "") => {
    if (auxDataLoaded) setIsLoading(true);
    let url = PAYMENT_API_URL;
    if (query) url = `${PAYMENT_API_URL}/search?query=${encodeURIComponent(query)}`;
    try {
      const res = await axios.get<Payment[]>(url);
      const sanitizedPayments = res.data.map((p: any) => ({
        ...p,
        amountPaid: Number(p.amountPaid),
        serviceCost: Number(p.serviceCost),
        remainingBalance: Number(p.remainingBalance),
      }));
      setPayments(sanitizedPayments);

      // Compute total unpaid per patient
      const totalsPerPatient: PatientTotals = {};
      sanitizedPayments.forEach(p => {
        totalsPerPatient[p.patient.id] = (totalsPerPatient[p.patient.id] || 0) + p.remainingBalance;
      });
      setPatientTotals(totalsPerPatient);

      fetchTotals();
    } catch (error) {
      console.error(error);
      toast.error("Failed to load payments");
      setPayments([]);
    } finally {
      setIsLoading(false);
    }
  }, [auxDataLoaded, fetchTotals]);

  const fetchAllAuxData = useCallback(async () => {
    setIsLoading(true);
    await Promise.all([fetchPatients(), fetchServices(), fetchTotals()]);
    setAuxDataLoaded(true);
    setIsLoading(false);
  }, [fetchPatients, fetchServices, fetchTotals]);

  useEffect(() => { fetchAllAuxData(); }, [fetchAllAuxData]);
  useEffect(() => { if (auxDataLoaded) fetchPayments(); }, [auxDataLoaded, fetchPayments]);

  // --- Handlers ---
  const handleCreatePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !serviceId || amountPaid <= 0) return toast.error("Please select patient/service and enter amount");

    setIsSubmitting(true);
    try {
      const res = await axios.post(PAYMENT_API_URL, { patientId, serviceId, amountPaid });
      toast.success(`✅ Payment recorded. Patient total unpaid: $${res.data.totalRemainingBalanceForPatient.toFixed(2)}`);
      setPatientId(""); setServiceId(""); setAmountPaid(0);
      fetchPayments(searchQuery);
    } catch (error) {
      console.error(error); toast.error("Error creating payment");
    } finally { setIsSubmitting(false); }
  };

  const handleDeletePayment = async (id: string) => {
    if (!window.confirm("Delete this payment?")) return;
    try {
      const res = await axios.delete(`${PAYMENT_API_URL}/${id}`);
      toast.success(`Payment deleted. Patient total unpaid: $${res.data.totalRemainingBalanceForPatient.toFixed(2)}`);
      fetchPayments(searchQuery);
    } catch (error) {
      console.error(error); toast.error("Error deleting payment");
    }
  };

  const handleSearch = () => { fetchPayments(searchQuery.trim()); };

  // --- Pagination ---
  const paginatedPayments = payments.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const totalPages = Math.ceil(payments.length / pageSize);

  const handlePageChange = (page: number) => { if (page >= 1 && page <= totalPages) setCurrentPage(page); };

  // --- Render ---
  const renderPaymentRows = () => {
    if (isLoading) return (
      <tr><td colSpan={8} className="p-4 text-center text-blue-600"><Loader2 className="animate-spin inline mr-2 w-5 h-5"/> Loading...</td></tr>
    );
    if (paginatedPayments.length === 0) return <tr><td colSpan={8} className="p-4 text-center text-gray-500">No payments found</td></tr>;

    return paginatedPayments.map(p => {
      const patientName = `${p.patient.firstName} ${p.patient.lastName}`;
      const patientData = patients.find(pat => pat.id === p.patient.id);
      const balanceStyle = p.remainingBalance > 0 ? "text-red-600 font-semibold" : "text-green-600 font-medium";
      return (
        <tr key={p.id} className="border-t hover:bg-gray-50">
          <td className="p-2">{patientName}</td>
          <td className="p-2">{patientData?.cardNumber || "—"}</td>
          <td className="p-2">{p.service.name}</td>
          <td className="p-2 text-right text-purple-600 font-medium">${p.serviceCost.toFixed(2)}</td>
          <td className="p-2 text-right text-green-700">${p.amountPaid.toFixed(2)}</td>
          <td className={`p-2 text-right ${balanceStyle}`}>${p.remainingBalance.toFixed(2)}</td>
          <td className="p-2 text-right font-semibold">${patientTotals[p.patient.id]?.toFixed(2) || 0}</td>
          <td className="p-2 flex justify-between items-center">{formatDate(p.createdAt)}
            <button onClick={() => handleDeletePayment(p.id)} className="text-red-500 hover:text-red-700 ml-4 p-1 rounded" title="Delete"><Trash2 className="w-4 h-4"/></button>
          </td>
        </tr>
      );
    });
  };

  return (
    <div className="p-4 md:p-6 bg-gray-50 min-h-screen">
      <h1 className="text-2xl md:text-3xl font-extrabold mb-6 text-blue-800 flex items-center gap-3"><DollarSign className="w-6 h-6"/> Payment Log</h1>

      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <SummaryCard title="Total Paid" value={`$${totals.totalPaid.toFixed(2)}`} icon={<DollarSign className="text-green-500 w-5 h-5"/>}/>
        <SummaryCard title="Total Unpaid Balance" value={`$${totals.totalBalance.toFixed(2)}`} icon={<DollarSign className="text-red-500 w-5 h-5"/>}/>
        <SummaryCard title="Total Patients" value={patients.length.toString()} icon={<Users className="text-blue-500 w-5 h-5"/>}/>
        <SummaryCard title="Total Services" value={services.length.toString()} icon={<Briefcase className="text-purple-500 w-5 h-5"/>}/>
      </div>

      {/* Payment Form */}
      <form onSubmit={handleCreatePayment} className="bg-white shadow-lg rounded-lg p-4 md:p-6 mb-6 border border-gray-100">
        <h2 className="text-lg font-bold mb-3 text-gray-700 flex items-center gap-2"><Calendar className="w-5 h-5"/> Record New Payment</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <select value={patientId} onChange={e => setPatientId(e.target.value)} className="border p-2 rounded-md text-sm" disabled={isSubmitting || isLoading || !auxDataLoaded}>
            <option value="">{isLoading ? "Loading Patients..." : "Select Patient"}</option>
            {patients.map(p => <option key={p.id} value={p.id}>{p.fullName || `${p.firstName} ${p.lastName}`}</option>)}
          </select>

          <select value={serviceId} onChange={e => setServiceId(e.target.value)} className="border p-2 rounded-md text-sm" disabled={isSubmitting || isLoading || !auxDataLoaded}>
            <option value="">{isLoading ? "Loading Services..." : "Select Service"}</option>
            {services.map(s => <option key={s.id} value={s.id}>{s.name} (${(s.price as number).toFixed(2)})</option>)}
          </select>

          <input type="number" placeholder="Amount Paid" value={amountPaid || ""} onChange={e => setAmountPaid(parseFloat(e.target.value) || 0)} className="border p-2 rounded-md text-sm" min="0" step="0.01" disabled={isSubmitting}/>

          <button type="submit" className={`px-3 py-2 rounded-md text-white font-semibold text-sm ${isSubmitting ? "bg-green-400 cursor-not-allowed" : "bg-green-600 hover:bg-green-700"}`} disabled={isSubmitting || isLoading || !auxDataLoaded}>
            {isSubmitting ? <Loader2 className="animate-spin w-4 h-4 inline mr-1"/> : "Submit"}
          </button>
        </div>
      </form>

      {/* Search */}
      <div className="flex items-center mb-4 gap-2">
        <input type="text" placeholder="Search patient by name or ID..." value={searchQuery} onChange={e => setSearchQuery(e.target.value)} className="p-2 border rounded-md w-full md:w-1/3"/>
        <button onClick={handleSearch} className="bg-blue-600 text-white px-3 py-1 rounded-md hover:bg-blue-700 flex items-center gap-1"><Search className="w-4 h-4"/> Search</button>
      </div>

      {/* Payment Table */}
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
          <tbody>
            {renderPaymentRows()}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex justify-center mt-4 gap-2">
          <button onClick={() => handlePageChange(currentPage - 1)} disabled={currentPage === 1} className="px-2 py-1 rounded border hover:bg-gray-100">Prev</button>
          {[...Array(totalPages)].map((_, i) => (
            <button key={i} onClick={() => handlePageChange(i + 1)} className={`px-2 py-1 rounded border ${currentPage === i + 1 ? "bg-blue-500 text-white" : "hover:bg-gray-100"}`}>{i + 1}</button>
          ))}
          <button onClick={() => handlePageChange(currentPage + 1)} disabled={currentPage === totalPages} className="px-2 py-1 rounded border hover:bg-gray-100">Next</button>
        </div>
      )}
    </div>
  );
}
