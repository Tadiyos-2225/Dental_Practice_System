"use client";

import { useState, useEffect, useMemo } from "react";
import { Eye, Loader2, Filter, Download, X, ChevronLeft, ChevronRight } from "lucide-react";
import { BASE_API_URL, authFetch } from "@/lib/api";
import * as XLSX from "xlsx";

interface Report {
  id: string;
  patientName: string;
  serviceName: string;
  serviceCost: number;
  amountPaid: number;
  remainingBalance: number;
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
        }))
        : [];

      setReports(parsedReports);
    } catch (error) {
      console.error("Error fetching reports:", error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number | undefined) =>
    `Birr ${(value ?? 0).toFixed(2)}`;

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
      Paid: r.amountPaid,
      Balance: r.remainingBalance,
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
                  <th className="p-4 font-bold tracking-wide">Service</th>
                  <th className="p-4 font-bold tracking-wide">Payment Status</th>
                  <th className="p-4 font-bold tracking-wide">Total</th>
                  <th className="p-4 font-bold tracking-wide">Paid</th>
                  <th className="p-4 font-bold tracking-wide">Balance</th>
                  <th className="p-4 font-bold tracking-wide">Date</th>
                  <th className="p-4 font-bold tracking-wide text-center">Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedReports.map((r) => (
                  <tr key={r.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                    <td className="p-4 font-semibold text-gray-900">{r.patientName}</td>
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
                    <td className="p-4 font-bold text-brand-red">
                      {formatCurrency(r.remainingBalance)}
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

                {Array.from({ length: Math.min(5, totalPages) }).map((_, i) => {
                  const page = i + 1;
                  return (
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
                  );
                })}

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
                <div className="flex justify-between pt-2">
                  <span className="text-gray-500 font-medium">Payment Status:</span>
                  <span className={`px-3 py-0.5 rounded-full text-[10px] font-bold uppercase ${selectedReport.paymentStatus === "Paid" ? "bg-green-50 text-green" :
                    selectedReport.paymentStatus === "Partial" ? "bg-yellow-500 text-yellow" : "bg-red-50 text-red"
                    }`}>
                    {selectedReport.paymentStatus}
                  </span>
                </div>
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
