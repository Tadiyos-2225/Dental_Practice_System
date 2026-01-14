"use client";

import { useState, useEffect } from "react";
import { Eye, Loader2, Filter, Download, X } from "lucide-react";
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

  // Extract unique services for filter dropdown
  const services = Array.from(new Set(reports.map((r) => r.serviceName)));

  useEffect(() => {
    fetchReports();
  }, []);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res = await fetch("http://localhost:9000/reports");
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
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(value ?? 0);

  const filteredReports = reports.filter((r) => {
    const matchesService = serviceFilter ? r.serviceName === serviceFilter : true;
    const matchesStatus = statusFilter ? r.paymentStatus === statusFilter : true;
    const matchesStartDate = startDate ? new Date(r.createdAt) >= new Date(startDate) : true;
    const matchesEndDate = endDate ? new Date(r.createdAt) <= new Date(endDate) : true;
    return matchesService && matchesStatus && matchesStartDate && matchesEndDate;
  });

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
    <div className="space-y-6 p-4">
      <h2 className="text-2xl font-bold flex items-center gap-2">
        <Filter size={20} /> Reports
      </h2>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center mb-4">
        <label className="flex items-center gap-1">
          From:
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="border rounded px-2 py-1"
          />
        </label>
        <label className="flex items-center gap-1">
          To:
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="border rounded px-2 py-1"
          />
        </label>
        <label className="flex items-center gap-1">
          Status:
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="border rounded px-2 py-1"
          >
            <option value="">All</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Unpaid">Unpaid</option>
          </select>
        </label>
        <label className="flex items-center gap-1">
          Service:
          <select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="border rounded px-2 py-1"
          >
            <option value="">All</option>
            {services.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>

        <button
          onClick={clearFilters}
          className="flex items-center gap-1 px-3 py-1 bg-gray-400 text-white rounded hover:bg-gray-500"
        >
          <X size={16} /> Clear
        </button>

        <button
          onClick={downloadExcel}
          className="flex items-center gap-1 px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700"
        >
          <Download size={16} /> Export
        </button>
      </div>

      {/* Reports Table */}
      {loading ? (
        <div className="flex justify-center py-10">
          <Loader2 className="animate-spin" size={28} />
        </div>
      ) : filteredReports.length > 0 ? (
        <div className="overflow-x-auto bg-white shadow rounded">
          <table className="min-w-full table-auto">
            <thead className="bg-gray-700 text-white">
              <tr>
                <th className="px-4 py-2 text-left">Patient</th>
                <th className="px-4 py-2 text-left">Service</th>
                <th className="px-4 py-2 text-left">Payment Status</th>
                <th className="px-4 py-2 text-left">Total</th>
                <th className="px-4 py-2 text-left">Paid</th>
                <th className="px-4 py-2 text-left">Balance</th>
                <th className="px-4 py-2 text-left">Date</th>
                <th className="px-4 py-2 text-center">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredReports.map((r) => (
                <tr key={r.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2">{r.patientName}</td>
                  <td className="px-4 py-2">{r.serviceName}</td>
                  <td
                    className={`px-4 py-2 font-semibold ${
                      r.paymentStatus === "Paid"
                        ? "text-green-600"
                        : r.paymentStatus === "Partial"
                        ? "text-yellow-500"
                        : "text-red-500"
                    }`}
                  >
                    {r.paymentStatus}
                  </td>
                  <td className="px-4 py-2 text-purple-700">{formatCurrency(r.serviceCost)}</td>
                  <td className="px-4 py-2 text-green-600">{formatCurrency(r.amountPaid)}</td>
                  <td className="px-4 py-2 text-red-600">{formatCurrency(r.remainingBalance)}</td>
                  <td className="px-4 py-2">{new Date(r.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-2 text-center">
                    <button
                      onClick={() => setSelectedReport(r)}
                      className="p-2 rounded hover:bg-gray-100"
                    >
                      <Eye size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="text-center py-10 text-gray-500">No reports found.</div>
      )}

      {/* Report Details Modal */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-md w-full">
            <h3 className="text-lg font-semibold mb-3">
              {selectedReport.serviceName} - Report Details
            </h3>
            <p className="text-gray-700 mb-2">
              Patient: {selectedReport.patientName}
            </p>
            <div className="border-t pt-3 space-y-2 text-sm">
              <p><strong>Total:</strong> {formatCurrency(selectedReport.serviceCost)}</p>
              <p><strong>Paid:</strong> {formatCurrency(selectedReport.amountPaid)}</p>
              <p><strong>UnPaid:</strong> {formatCurrency(selectedReport.remainingBalance)}</p>
              <p><strong>Status:</strong> {selectedReport.paymentStatus}</p>
              <p><strong>Date:</strong> {new Date(selectedReport.createdAt).toLocaleDateString()}</p>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300"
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
