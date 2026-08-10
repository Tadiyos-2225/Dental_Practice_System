"use client";

import { useState, useEffect, useMemo } from "react";
import toast from "react-hot-toast";
import { Eye, Loader2, Filter, Download, X, ChevronLeft, ChevronRight, DollarSign, Users, CalendarDays } from "lucide-react";
import { BASE_API_URL, authFetch } from "@/lib/api";
import * as XLSX from "xlsx";

interface Report {
  id: string;
  patientName: string;
  cardNumber: string;
  serviceName: string;
  serviceCost: number;
  amountPaid: number;
  remainingBalance: number;
  discount: number;
  method: string;
  cashPaid: number;
  bankPaid: number;
  creditPaid: number;
  bankName?: string | null;
  ftNumber?: string | null;
  companyName?: string | null;
  note?: string | null;
  paymentStatus: string;
  createdAt: string;
}

export default function ReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [serviceFilter, setServiceFilter] = useState<string>("");
  const [patientQuery, setPatientQuery] = useState<string>("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [summary, setSummary] = useState<{
    totals: { totalPaid: number; count: number };
    methodBreakdown?: { method: string; totalPaid: number }[];
    daily: { date: string; totalPaid: number; count: number }[];
    payments: { id: string; patientName: string; serviceName: string; amountPaid: number; method: string; bankName: string | null; ftNumber: string | null; companyName: string | null; note: string | null; createdAt: string }[];
    meta: { startDate: string; endDate: string };
  } | null>(null);

  /* ---------- PAGINATION ---------- */
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Extract unique services for filter dropdown
  const services = Array.from(new Set(reports.map((r) => r.serviceName)));

  useEffect(() => {
    fetchReports();
  }, []);

  /* Reset page when filters change */
  useEffect(() => {
    setCurrentPage(1);
  }, [startDate, endDate, statusFilter, serviceFilter, pageSize]);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await authFetch(`${BASE_API_URL}/reports`);
      if (!res.ok) throw new Error("Failed to fetch reports");

      const data = await res.json();
      const parsedReports: Report[] = Array.isArray(data.data)
        ? data.data.map((r: Report) => ({
          ...r,
          serviceCost: Number(r.serviceCost ?? 0),
          amountPaid: Number(r.amountPaid ?? 0),
          remainingBalance: Number(r.remainingBalance ?? 0),
          discount: Number(r.discount ?? 0),
          cashPaid: Number(r.cashPaid ?? 0),
          bankPaid: Number(r.bankPaid ?? 0),
          creditPaid: Number(r.creditPaid ?? 0),
          cardNumber: r.cardNumber || "—",
        }))
        : [];

      setReports(parsedReports);
    } catch (error) {
      toast.error("Failed to fetch reports");
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number | undefined) =>
    `Birr ${(value ?? 0).toFixed(2)}`;

  const fetchPaymentSummary = async () => {
    try {
      setSummaryLoading(true);
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (patientQuery.trim()) params.set("patientName", patientQuery.trim());
      const res = await authFetch(`${BASE_API_URL}/reports/payments/summary?${params.toString()}`);
      const data = await res.json();
      setSummary(data);
    } catch (e) {
      setSummary(null);
    } finally {
      setSummaryLoading(false);
    }
  };

  /* ---------- FILTERING ---------- */
  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const matchesService = serviceFilter ? r.serviceName === serviceFilter : true;
      const matchesStatus = statusFilter ? r.paymentStatus === statusFilter : true;
      const matchesStartDate = startDate ? new Date(r.createdAt) >= new Date(startDate) : true;
      const matchesEndDate = endDate ? new Date(r.createdAt) <= new Date(endDate) : true;
      return matchesService && matchesStatus && matchesStartDate && matchesEndDate;
    });
  }, [reports, serviceFilter, statusFilter, startDate, endDate]);

  /* ---------- PAGINATED DATA ---------- */
  const totalPages = Math.ceil(filteredReports.length / pageSize);

  const paginatedReports = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredReports.slice(start, start + pageSize);
  }, [filteredReports, currentPage, pageSize]);

  /* ---------- EXPORT ---------- */
  const downloadExcel = () => {
    if (!filteredReports.length) return;

    const worksheetData = filteredReports.map((r) => ({
      Patient: r.patientName,
      Service: r.serviceName,
      "Payment Status": r.paymentStatus,
      Total: r.serviceCost,
      "Total Paid": r.amountPaid,
      "Cash Paid": r.cashPaid,
      "Bank Paid": r.bankPaid,
      "Credit Paid": r.creditPaid,
      Balance: r.remainingBalance,
      Discount: r.discount,
      Method: r.method,
      "Bank Name": r.bankName || "",
      "FT Number": r.ftNumber || "",
      "Company Name": r.companyName || "",
      Note: r.note || "",
      Date: new Date(r.createdAt).toLocaleDateString(),
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Reports");
    XLSX.writeFile(workbook, `Reports_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const clearFilters = () => {
    setStartDate("");
    setEndDate("");
    setStatusFilter("");
    setServiceFilter("");
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark">
          <Filter className="text-brand-blue" size={28} /> Financial Reports
        </h1>
      </div>

      {/* Filters Overlay-style Bar */}
      <div className="bg-white p-2 pl-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-[500px]">
          <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
            <span>From:</span>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="bg-gray-50 border-none rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-brand-blue/20 outline-none text-gray-700"
            />
          </div>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
            <span>To:</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="bg-gray-50 border-none rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-brand-blue/20 outline-none text-gray-700"
            />
          </div>

          <div className="h-6 w-px bg-gray-100 mx-2" />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-gray-50 border-none rounded-lg px-3 py-2 text-sm font-bold text-gray-600 focus:ring-1 focus:ring-brand-blue/20 outline-none"
          >
            <option value="">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Unpaid">Unpaid</option>
          </select>

          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="bg-gray-50 border-none rounded-lg px-3 py-2 text-sm font-bold text-gray-600 focus:ring-1 focus:ring-brand-blue/20 outline-none max-w-[150px]"
          >
            <option value="">All Services</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
          <div className="flex items-center gap-2 text-xs font-bold text-gray-400 uppercase tracking-wider">
            <span>Patient:</span>
            <input
              type="text"
              placeholder="Name or card number"
              value={patientQuery}
              onChange={(e) => setPatientQuery(e.target.value)}
              className="bg-gray-50 border-none rounded-lg px-2 py-1.5 focus:ring-1 focus:ring-brand-blue/20 outline-none text-gray-700"
            />
          </div>
          <button
            onClick={fetchPaymentSummary}
            className="flex items-center gap-2 bg-brand-blue text-white px-4 py-2 rounded-xl text-sm font-semibold hover:bg-opacity-90 transition-colors"
          >
            <CalendarDays size={16} /> View Daily Payment Summary
          </button>
        </div>

        <div className="flex items-center gap-2 pr-2">
          <button
            onClick={clearFilters}
            className="flex items-center gap-2 bg-gray-100 text-gray-600 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 transition-colors"
          >
            <X size={16} /> Clear
          </button>

          <button
            onClick={downloadExcel}
            className="flex items-center gap-2 bg-green text-white px-5 py-2 rounded-lg text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
          >
            <Download size={16} /> Export Excel
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-brand-dark">
            <DollarSign className="text-brand-blue" size={20} /> Daily Payment Summary
          </h2>
          {summaryLoading && <Loader2 className="animate-spin" size={18} />}
        </div>
        {summary && (
          <>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Total Paid</p>
                <p className="text-xl font-black">{formatCurrency(summary.totals.totalPaid)}</p>
              </div>
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">Payments Count</p>
                <p className="text-xl font-black">{summary.totals.count}</p>
              </div>
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">From</p>
                <p className="text-sm font-black">{new Date(summary.meta.startDate).toLocaleDateString()}</p>
              </div>
              <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
                <p className="text-xs font-bold text-gray-400 uppercase tracking-widest">To</p>
                <p className="text-sm font-black">{new Date(summary.meta.endDate).toLocaleDateString()}</p>
              </div>
            </div>
            {summary.methodBreakdown && summary.methodBreakdown.length > 0 && (
              <div className="overflow-x-auto mb-6">
                <table className="w-full text-sm text-left">
                  <thead className="bg-black/85 text-white">
                    <tr>
                      <th className="p-3 font-bold">Payment Method</th>
                      <th className="p-3 font-bold">Total Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.methodBreakdown.map(mb => (
                      <tr key={mb.method} className="border-b border-gray-50">
                        <td className="p-3 font-semibold">{mb.method}</td>
                        <td className="p-3 font-bold text-brand-blue">{formatCurrency(mb.totalPaid)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <div className="overflow-x-auto mb-6">
              <table className="w-full text-sm text-left">
                <thead className="bg-black/85 text-white">
                  <tr>
                    <th className="p-3 font-bold">Date</th>
                    <th className="p-3 font-bold">Total Paid</th>
                    <th className="p-3 font-bold">Count</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.daily.map((d) => (
                    <tr key={d.date} className="border-b border-gray-50">
                      <td className="p-3">{new Date(d.date).toLocaleDateString()}</td>
                      <td className="p-3 font-bold">{formatCurrency(d.totalPaid)}</td>
                      <td className="p-3">{d.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-black/85 text-white">
                  <tr>
                    <th className="p-3 font-bold">Patient</th>
                    <th className="p-3 font-bold">Service</th>
                    <th className="p-3 font-bold text-right">Amount Paid</th>
                    <th className="p-3 font-bold">Method</th>
                    <th className="p-3 font-bold">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.payments.map((p) => (
                    <tr key={p.id} className="border-b border-gray-50">
                      <td className="p-3 font-semibold">{p.patientName}</td>
                      <td className="p-3">{p.serviceName}</td>
                      <td className="p-3 text-right font-bold text-brand-green">{formatCurrency(p.amountPaid)}</td>
                      <td className="p-3">{p.method}{p.bankName ? ` · ${p.bankName}` : ""}</td>
                      <td className="p-3 text-xs text-gray-500">{new Date(p.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Reports Table */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : paginatedReports.length > 0 ? (
        <>
          <div className="overflow-x-auto bg-white rounded-lg shadow-sm border border-gray-100">
            <table className="w-full text-sm text-left">
              <thead className="bg-black/85 text-white">
                <tr>
                  <th className="p-4 font-bold tracking-wide">Patient</th>
                  <th className="p-4 font-bold tracking-wide">Card Number</th>
                  <th className="p-4 font-bold tracking-wide">Service</th>
                  <th className="p-4 font-bold tracking-wide">Payment Status</th>
                  <th className="p-4 font-bold tracking-wide">Total</th>
                  <th className="p-4 font-bold tracking-wide">Total Paid</th>
                  <th className="p-4 font-bold tracking-wide">Cash</th>
                  <th className="p-4 font-bold tracking-wide">Bank</th>
                  <th className="p-4 font-bold tracking-wide">Credit</th>
                  <th className="p-4 font-bold tracking-wide">Remaining</th>
                  <th className="p-4 font-bold tracking-wide">Discount</th>
                  <th className="p-4 font-bold tracking-wide">Method</th>
                  <th className="p-4 font-bold tracking-wide">Details</th>
                  <th className="p-4 font-bold tracking-wide">Date</th>
                  <th className="p-4 font-bold tracking-wide text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedReports.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                    <td className="p-4 font-semibold text-gray-900">{r.patientName}</td>
                    <td className="p-4 font-semibold text-gray-900">{r.cardNumber}</td>
                    <td className="p-4 text-gray-600">{r.serviceName}</td>
                    <td className="p-4">
                      <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${r.paymentStatus === "Paid" ? "bg-green-50 text-brand-green" :
                        r.paymentStatus === "Partial" ? "bg-yellow-500 text-brand-yellow" :
                          "bg-red-50 text-brand-red"
                        }`}>
                        {r.paymentStatus}
                      </span>
                    </td>
                    <td className="p-4 font-bold text-gray-900">
                      {formatCurrency(r.serviceCost)}
                    </td>
                    <td className="p-4 font-bold text-brand-green">
                      {formatCurrency(r.amountPaid)}
                    </td>
                    <td className="p-4 font-medium text-gray-700">
                      {formatCurrency(r.cashPaid)}
                    </td>
                    <td className="p-4 font-medium text-gray-700">
                      {formatCurrency(r.bankPaid)}
                    </td>
                    <td className="p-4 font-medium text-gray-700">
                      {formatCurrency(r.creditPaid)}
                    </td>
                    <td className="p-4 font-bold text-brand-red">
                      {formatCurrency(r.remainingBalance)}
                    </td>
                    <td className="p-4 font-bold text-blue-600">
                      {formatCurrency(r.discount)}
                    </td>
                    <td className="p-4 text-gray-600">
                      {r.method || "—"}{r.bankName ? ` · ${r.bankName}` : ""}
                    </td>
                    <td className="p-4">
                      <div className="flex flex-col gap-0.5">
                        {r.ftNumber && <span className="text-sm font-medium text-gray-700">FT: {r.ftNumber}</span>}
                        {r.companyName && <span className="text-sm font-medium text-gray-700">Company: {r.companyName}</span>}
                        {r.note && <span className="text-xs text-gray-500 italic">Note: {r.note}</span>}
                        {!r.ftNumber && !r.companyName && !r.note && <span className="text-gray-300 text-xs">—</span>}
                      </div>
                    </td>
                    <td className="p-4 text-gray-500 text-xs">
                      {new Date(r.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => setSelectedReport(r)}
                        className="text-brand-blue hover:text-opacity-80 transition-colors p-1"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4 mt-6">
            <div className="text-xs font-bold text-gray-400 uppercase tracking-widest">
              Showing{" "}
              <span className="text-brand-dark">{(currentPage - 1) * pageSize + 1}</span>–
              <span className="text-brand-dark">{Math.min(currentPage * pageSize, filteredReports.length)}</span> of{" "}
              <span className="text-brand-dark">{filteredReports.length}</span> results
            </div>

            <div className="flex items-center gap-3">
              <select
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
                className="bg-white border border-gray-100 rounded-xl px-3 py-1.5 text-xs font-bold text-gray-600 outline-none"
              >
                {[5, 10, 20, 50].map((n) => (
                  <option key={n} value={n}>
                    {n} per page
                  </option>
                ))}
              </select>

              <div className="flex items-center gap-1 bg-white border border-gray-100 rounded-xl p-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg hover:bg-gray-50 disabled:opacity-30 transition-colors"
                >
                  <ChevronLeft size={16} />
                </button>

                {(() => {
                  const maxVisible = 5;
                  let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
                  let endPage = startPage + maxVisible - 1;
                  if (endPage > totalPages) {
                    endPage = totalPages;
                    startPage = Math.max(1, endPage - maxVisible + 1);
                  }
                  return Array.from({ length: endPage - startPage + 1 }, (_, i) => startPage + i).map(page => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`min-w-[32px] h-8 rounded-lg text-xs font-bold transition-all ${currentPage === page
                        ? "bg-black/85 text-white shadow-sm"
                        : "text-gray-500 hover:bg-gray-50"
                        }`}
                    >
                      {page}
                    </button>
                  ));
                })()}

                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg hover:bg-gray-50 disabled:opacity-30 transition-colors"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-10 text-gray-500">No reports found.</div>
      )}

      {/* Report Details Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md w-full relative">
            <button onClick={() => setSelectedReport(null)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-dark mb-6">
              Financial Report Details
            </h3>
            <p className="text-sm font-bold text-red border-b border-red/10 pb-4 mb-6">
              {selectedReport.serviceName}
            </p>
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-500">Patient:</span>
                <span className="font-bold text-dark">{selectedReport.patientName}</span>
              </div>

              <div className="pt-4 space-y-3 border-t border-gray-50 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Total Cost:</span>
                  <span className="font-bold text-dark">{formatCurrency(selectedReport.serviceCost)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Amount Paid:</span>
                  <span className="font-bold text-green">{formatCurrency(selectedReport.amountPaid)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Balance Due:</span>
                  <span className="font-bold text-red">{formatCurrency(selectedReport.remainingBalance)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Discount Applied:</span>
                  <span className="font-bold text-blue-600">{formatCurrency(selectedReport.discount)}</span>
                </div>
                <div className="flex justify-between pt-2">
                  <span className="text-gray-500 font-medium">Payment Status:</span>
                  <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase ${selectedReport.paymentStatus === "Paid" ? "bg-green-50 text-green" :
                    selectedReport.paymentStatus === "Partial" ? "bg-yellow-500 text-yellow" : "bg-red-50 text-red"
                    }`}>
                    {selectedReport.paymentStatus}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Payment Method:</span>
                  <span className="font-bold text-gray-900">
                    {selectedReport.method || "—"}{selectedReport.bankName ? ` · ${selectedReport.bankName}` : ""}
                  </span>
                </div>
                {selectedReport.ftNumber && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">FT Number:</span>
                    <span className="font-bold text-gray-900">{selectedReport.ftNumber}</span>
                  </div>
                )}
                {selectedReport.companyName && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Company Name:</span>
                    <span className="font-bold text-gray-900">{selectedReport.companyName}</span>
                  </div>
                )}
                {selectedReport.note && (
                  <div className="flex justify-between">
                    <span className="text-gray-500 font-medium">Note:</span>
                    <span className="font-bold text-gray-900">{selectedReport.note}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-500 font-medium">Report Date:</span>
                  <span className="text-gray-600">{new Date(selectedReport.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>

            <div className="mt-8">
              <button
                onClick={() => setSelectedReport(null)}
                className="w-full py-2.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200 transition-all"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
