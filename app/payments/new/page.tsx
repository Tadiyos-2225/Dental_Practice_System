"use client";

import React, { useEffect, useState, useCallback } from "react";
import { toast } from "react-hot-toast";
import { BASE_API_URL, authFetch } from "@/lib/api";
import { Pagination } from "@/components/ui/pagination";
import { Search, Loader2 } from "lucide-react";

type Patient = {
  id: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
};

type Service = {
  id: string;
  name: string;
  price?: number;
};

type Payment = {
  id: number;
  patient: Patient;
  requestedService?: {
    baseService: {
      name: string;
    }
  };
  service: Service;
  amount: number;
  amountPaid: number; // For consistency
  paymentMethod: string;
  status: "Paid" | "Unpaid";
  paymentDate: string;
};

const PAYMENT_API = `${BASE_API_URL}/payments`;

export default function PaymentPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "Paid" | "Unpaid">("");
  const [totals, setTotals] = useState<{ totalPaid: number; totalUnpaid: number; grandTotal: number } | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Fetch all payments or totals
  const fetchPayments = useCallback(async (fetchTotals = false) => {
    try {
      const res = await authFetch(`${PAYMENT_API}${fetchTotals ? "?totals=true" : ""}`);
      const data = await res.json();
      if (fetchTotals) {
        setTotals(data);
      } else {
        const sanitized = data.map((p: any) => ({
          ...p,
          service: p.service || p.requestedService?.baseService || { name: "Unknown" },
          amount: Number(p.amount || p.amountPaid || 0)
        }));
        setPayments(sanitized);
        setCurrentPage(1);
      }
    } catch (error) {
      console.error("Error fetching payments:", error);
      toast.error("Failed to fetch payments.");
    }
  }, []);

  // Search payments by patient
  const handleSearch = async () => {
    if (!searchQuery.trim()) return fetchPayments();
    try {
      const res = await authFetch(`${PAYMENT_API}/search?query=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      const sanitized = data.map((p: any) => ({
        ...p,
        service: p.service || p.requestedService?.baseService || { name: "Unknown" },
        amount: Number(p.amount || p.amountPaid || 0)
      }));
      setPayments(sanitized);
      setCurrentPage(1);
    } catch (error) {
      console.error("Search failed:", error);
      toast.error("Failed to search payments.");
    }
  };

  // Filter by status
  const handleFilter = async (status: "Paid" | "Unpaid" | "") => {
    setStatusFilter(status);
    try {
      const res = await authFetch(`${PAYMENT_API}/filter?status=${status}`);
      const data = await res.json();
      const sanitized = data.map((p: any) => ({
        ...p,
        service: p.service || p.requestedService?.baseService || { name: "Unknown" },
        amount: Number(p.amount || p.amountPaid || 0)
      }));
      setPayments(sanitized);
      setCurrentPage(1);
    } catch (error) {
      console.error("Filter failed:", error);
      toast.error("Failed to filter payments.");
    }
  };

  useEffect(() => {
    fetchPayments();
    fetchPayments(true); // fetch totals
  }, [fetchPayments]);

  // Paginated payments
  const paginatedPayments = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return payments.slice(start, start + pageSize);
  }, [payments, currentPage, pageSize]);

  const totalPages = Math.ceil(payments.length / pageSize);

  return (
    <div className="p-6 bg-gray-50 min-h-screen">
      <h1 className="text-3xl font-black mb-8 text-brand-dark">Payments Management</h1>

      <div className="flex flex-col md:flex-row gap-4 mb-6 bg-white p-4 rounded-lg shadow-sm border border-gray-100">
        <div className="relative flex-1">
          <input
            type="text"
            placeholder="Search by patient name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full border border-gray-200 p-2.5 rounded-lg focus:ring-4 focus:ring-red/10 focus:border-red outline-none transition-all"
          />
        </div>
        <button onClick={handleSearch} className="bg-red text-white px-8 py-2.5 rounded-lg font-bold hover:bg-opacity-90 transition-all shadow-lg shadow-red/20 active:scale-95">
          Search
        </button>
        <select
          value={statusFilter}
          onChange={(e) => handleFilter(e.target.value as "" | "Paid" | "Unpaid")}
          className="border border-gray-200 p-2.5 rounded-lg focus:ring-4 focus:ring-red/10 focus:border-red outline-none transition-all bg-white font-medium"
        >
          <option value="">All Status</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
        </select>
      </div>

      {totals && (
        <div className="mb-8 p-6 border border-gray-100 rounded-lg bg-white shadow-sm grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-4 bg-green/5 border border-green/10 rounded-lg group hover:shadow-md transition-all">
            <p className="text-xs font-bold text-green uppercase tracking-widest">Total Paid</p>
            <p className="text-3xl font-black text-brand-dark mt-1">${totals.totalPaid.toFixed(2)}</p>
          </div>
          <div className="p-4 bg-red/5 border border-red/10 rounded-lg group hover:shadow-md transition-all">
            <p className="text-xs font-bold text-red uppercase tracking-widest">Total Unpaid</p>
            <p className="text-3xl font-black text-brand-dark mt-1">${totals.totalUnpaid.toFixed(2)}</p>
          </div>
          <div className="p-4 bg-blue/5 border border-blue/10 rounded-lg group hover:shadow-md transition-all">
            <p className="text-xs font-bold text-blue uppercase tracking-widest">Grand Total</p>
            <p className="text-3xl font-black text-brand-dark mt-1">${totals.grandTotal.toFixed(2)}</p>
          </div>
        </div>
      )}

      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
        <table className="w-full text-sm text-left">
          <thead className="bg-black/85 text-white">
            <tr>
              <th className="p-4 font-bold tracking-wide">Patient</th>
              <th className="p-4 font-bold tracking-wide">Service</th>
              <th className="p-4 font-bold tracking-wide">Amount</th>
              <th className="p-4 font-bold tracking-wide">Method</th>
              <th className="p-4 font-bold tracking-wide">Status</th>
              <th className="p-4 font-bold tracking-wide">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {paginatedPayments.length > 0 ? (
              paginatedPayments.map((p) => (
                <tr key={p.id} className="hover:bg-gray-50/80 transition-colors">
                  <td className="p-4 font-bold text-brand-dark">{p.patient.firstName} {p.patient.lastName}</td>
                  <td className="p-4 font-medium text-gray-600">{p.service.name}</td>
                  <td className="p-4 font-black text-brand-dark">${p.amount.toFixed(2)}</td>
                  <td className="p-4 text-gray-500 font-medium">{p.paymentMethod}</td>
                  <td className="p-4">
                    <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${p.status === "Paid"
                      ? "bg-green-50 text-green"
                      : "bg-red-50 text-red"
                      }`}>
                      {p.status}
                    </span>
                  </td>
                  <td className="p-4 text-gray-400 font-medium text-[10px] whitespace-nowrap">
                    {new Date(p.paymentDate).toLocaleString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit"
                    })}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="p-12 text-center text-gray-400 font-bold uppercase tracking-widest text-sm flex flex-col items-center gap-4">
                  <Search size={48} className="opacity-20" />
                  No transaction records found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalResults={payments.length}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />
    </div>
  );
}
