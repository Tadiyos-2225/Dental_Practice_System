"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import toast, { Toaster } from "react-hot-toast";
import { BASE_API_URL, authFetch } from "@/lib/api";
import {
  Search, FlaskConical, Plus, X, Eye,
  Loader2, Download, RefreshCw,
  CheckCircle2, AlertCircle, UploadCloud,
} from "lucide-react";
import { Pagination } from "@/components/ui/pagination";

type TabKey = "pending" | "completed" | "all";

const TABS: { key: TabKey; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
];

const statusBadge = (status: string) => {
  if (status === "Completed") return "bg-green-100 text-green-800";
  if (status === "Pending") return "bg-yellow-100 text-yellow-800";
  return "bg-gray-100 text-gray-700";
};

export default function LabPage() {
  const SERVER_URL = BASE_API_URL?.replace("/api", "");

  const [activeTab, setActiveTab] = useState<TabKey>("pending");
  const [requests, setRequests] = useState<any[]>([]);
  const [counts, setCounts] = useState({ pending: 0, completed: 0, all: 0 });
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [viewModal, setViewModal] = useState<any | null>(null);
  const [processModal, setProcessModal] = useState<any | null>(null);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [form, setForm] = useState({
    recordId: "", serviceId: "", testName: "",
    result: "", labName: "Main Diagnostic Lab", files: [] as File[],
  });

  // ── fetch current tab ──────────────
  const fetchTab = useCallback(async (tab: TabKey) => {
    setLoading(true);
    try {
      const res = await authFetch(`${BASE_API_URL}/lab/${tab}`);
      const data = await res.json();
      setRequests(Array.isArray(data) ? data : []);
      setCurrentPage(1); // Reset page on tab change/fetch
    } catch {
      toast.error("Failed to load lab data");
    } finally {
      setLoading(false);
    }
  }, []);

  // ── fetch badge counts ─────────────
  const fetchCounts = useCallback(async () => {
    try {
      const [p, c, a] = await Promise.all([
        authFetch(`${BASE_API_URL}/lab/pending`).then(r => r.json()),
        authFetch(`${BASE_API_URL}/lab/completed`).then(r => r.json()),
        authFetch(`${BASE_API_URL}/lab/all`).then(r => r.json()),
      ]);
      setCounts({
        pending: Array.isArray(p) ? p.length : 0,
        completed: Array.isArray(c) ? c.length : 0,
        all: Array.isArray(a) ? a.length : 0,
      });
    } catch { }
  }, []);

  useEffect(() => { fetchTab("pending"); fetchCounts(); }, []);

  const switchTab = (tab: TabKey) => {
    setActiveTab(tab);
    setSearchTerm("");
    fetchTab(tab);
  };

  // ── open process modal ─────────────
  const openProcess = (req: any) => {
    setProcessModal(req);
    setForm({
      recordId: req.medicalRecord?.id || "",
      serviceId: req.id?.toString() || "",
      testName: req.baseService?.name || "",
      result: "",
      labName: "Main Diagnostic Lab",
      files: [],
    });
  };

  // ── submit result ──────────────────
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.files || form.files.length === 0) return toast.error("Please attach at least one lab report file");
    setSubmitting(true);
    const fd = new FormData();
    fd.append("recordId", form.recordId);
    fd.append("serviceId", form.serviceId);
    fd.append("testName", form.testName);
    fd.append("result", form.result);
    fd.append("laboratoryName", form.labName);
    form.files.forEach(f => fd.append("files", f));
    try {
      const res = await authFetch(`${BASE_API_URL}/lab`, { method: "POST", body: fd });
      if (!res.ok) throw new Error();
      toast.success("Result submitted successfully!");
      setProcessModal(null);
      fetchTab(activeTab);
      fetchCounts();
    } catch {
      toast.error("Failed to submit result");
    } finally {
      setSubmitting(false);
    }
  };

  // ── filtered list ──────────────────
  const filtered = useMemo(() => {
    const q = searchTerm.toLowerCase();
    return requests.filter(r => {
      const p = r.medicalRecord?.patient;
      return `${p?.firstName ?? ""} ${p?.lastName ?? ""} ${p?.cardNumber ?? ""}`.toLowerCase().includes(q);
    });
  }, [requests, searchTerm]);

  // Paginated requests
  const paginatedRequests = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize);

  return (
    <div className="p-6 space-y-5">
      <Toaster position="top-right" />

      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark">
          <FlaskConical className="text-brand-blue" size={28} /> Laboratory Management
        </h1>
      </div>

      {/* ── Filters + Tabs ─────────────────────────── */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        {/* Tabs */}
        <div className="flex items-center bg-gray-50 p-1 rounded-xl h-11">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => switchTab(t.key)}
              className={`px-6 py-1.5 rounded-lg text-sm font-bold transition-all flex items-center gap-2 ${activeTab === t.key
                ? "bg-black/85  text-white shadow-sm"
                : "text-gray-500 hover:text-brand-dark"
                }`}
            >
              {t.label}
              <span className={`text-[10px] px-2 py-0.5 rounded-full ${activeTab === t.key ? "bg-white/20 text-white" : "bg-gray-200 text-gray-600"
                }`}>
                {counts[t.key]}
              </span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center flex-1 min-w-[200px] bg-gray-50 px-3 py-1 rounded-xl border border-gray-100 focus-within:border-brand-blue/30 transition-colors">
          <input
            type="text"
            placeholder="Search patient name or card..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full py-1.5 text-sm focus:outline-none bg-transparent placeholder:text-gray-400"
          />
          <Search size={18} className="text-gray-400" />
        </div>

        {/* Refresh */}
        <button
          onClick={() => { fetchTab(activeTab); fetchCounts(); }}
          className="flex items-center gap-2 bg-gray-100 text-gray-600 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 transition-colors border border-gray-200/50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
        </button>
      </div>

      {/* ── Table ──────────────────────────────────── */}
      <div className="overflow-x-auto bg-white rounded-lg shadow-sm border border-gray-100">
        <table className="w-full text-sm text-left">
          <thead className="bg-black/85 text-white">
            <tr>
              <th className="p-4 font-bold tracking-wide">Patient</th>
              <th className="p-4 font-bold tracking-wide">Card #</th>
              <th className="p-4 font-bold tracking-wide">Test / Service</th>
              <th className="p-4 font-bold tracking-wide">Record ID</th>
              <th className="p-4 font-bold tracking-wide">Status</th>
              <th className="p-4 font-bold tracking-wide">Billing</th>
              {activeTab !== "pending" && (
                <th className="p-4 font-bold tracking-wide">Laboratory</th>
              )}
              <th className="p-4 font-bold tracking-wide text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-blue-600">
                  <Loader2 className="animate-spin inline mr-2 w-4 h-4" /> Loading...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-6 text-center text-gray-500">
                  No {activeTab} lab requests found.
                </td>
              </tr>
            ) : paginatedRequests.map(req => {
              const p = req.medicalRecord?.patient;
              return (
                <tr key={req.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                  <td className="p-4 font-semibold text-gray-900">
                    {p?.firstName} {p?.lastName}
                  </td>
                  <td className="p-4 text-gray-600 font-mono text-xs">{p?.cardNumber || "—"}</td>
                  <td className="p-4 text-gray-600 font-medium">{req.baseService?.name || req.testName || "—"}</td>
                  <td className="p-4 text-gray-400 text-[10px] font-mono tracking-tight">{req.medicalRecord?.id?.slice(0, 8)}...</td>
                  <td className="p-4">
                    <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${req.status === "Completed" ? "bg-green-50 text-brand-green" :
                      req.status === "Pending" ? "bg-yellow-500 text-brand-yellow" :
                        "bg-yellow-50 text-yellow-500"
                      }`}>
                      {req.status}
                    </span>
                  </td>
                  <td className="p-4">
                    <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${req.payment_status === "Paid" ? "bg-green-100 text-green-700" :
                      req.payment_status === "Partial" ? "bg-yellow-100 text-yellow-700" :
                        "bg-red-100 text-red-700"
                      }`}>
                      {req.payment_status || "Unpaid"}
                    </span>
                  </td>
                  {activeTab !== "pending" && (
                    <td className="p-4 text-gray-600 text-xs">{req.laboratoryName || "—"}</td>
                  )}
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-3">
                      {/* View */}
                      <button
                        onClick={() => setViewModal(req)}
                        className="text-brand-blue hover:text-opacity-80 transition-colors p-1"
                        title="View Details"
                      >
                        <Eye size={18} />
                      </button>

                      {/* Process (pending only) */}
                      {req.status === "Pending" && (
                        <button
                          onClick={() => openProcess(req)}
                          className="text-brand-green hover:text-opacity-80 transition-colors p-1"
                          title="Process Result"
                        >
                          <Plus size={18} />
                        </button>
                      )}

                      {/* Download (completed only) */}
                      {req.fileUrl && (
                        <a
                          href={`${SERVER_URL}${req.fileUrl}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-brand-blue hover:text-opacity-80 transition-colors p-1"
                          title="Download Report"
                        >
                          <Download size={18} />
                        </a>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        pageSize={pageSize}
        totalResults={filtered.length}
        onPageChange={setCurrentPage}
        onPageSizeChange={setPageSize}
      />

      {/* ── View Modal ─────────────────────────────── */}
      {viewModal && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl relative overflow-hidden">
            {/* Modal Header */}
            <div className="bg-black/85 px-6 py-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <FlaskConical size={18} /> Lab Request Details
              </h2>
              <button onClick={() => setViewModal(null)} className="text-white/60 hover:text-white transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Patient info */}
              <div className="bg-gray-50 rounded-xl p-4 space-y-1.5 text-sm">
                <p className="font-black text-brand-dark text-base">
                  {viewModal.medicalRecord?.patient?.firstName} {viewModal.medicalRecord?.patient?.lastName}
                </p>
                <p className="text-gray-500 font-mono text-xs">Card #{viewModal.medicalRecord?.patient?.cardNumber || "—"}</p>
              </div>

              {/* Service + Status row */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-1">Test / Service</p>
                  <p className="text-sm font-bold text-gray-800">{viewModal.baseService?.name || viewModal.testName || "—"}</p>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-1">Status</p>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusBadge(viewModal.status)}`}>
                    {viewModal.status}
                  </span>
                </div>
                <div>
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-1">Billing</p>
                  <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                    viewModal.payment_status === "Paid" ? "bg-green-100 text-green-700" :
                    viewModal.payment_status === "Partial" ? "bg-yellow-100 text-yellow-700" :
                    "bg-red-100 text-red-700"
                  }`}>
                    {viewModal.payment_status || "Unpaid"}
                  </span>
                </div>
                {viewModal.urgency && (
                  <div>
                    <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest mb-1">Urgency</p>
                    <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase ${
                      viewModal.urgency === "Emergency" ? "bg-red-100 text-red-700" :
                      viewModal.urgency === "Urgent" ? "bg-orange-100 text-orange-700" :
                      "bg-gray-100 text-gray-600"
                    }`}>
                      {viewModal.urgency}
                    </span>
                  </div>
                )}
              </div>

              {/* Lab Result section — only when completed */}
              {viewModal.status === "Completed" && (
                <div className="border-t border-gray-100 pt-4 space-y-3">
                  <p className="text-[10px] font-black uppercase text-gray-400 tracking-widest">Lab Result</p>

                  {viewModal.laboratoryName && viewModal.laboratoryName !== "Pending" && (
                    <div>
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-0.5">Laboratory</p>
                      <p className="text-sm font-bold text-gray-700">{viewModal.laboratoryName}</p>
                    </div>
                  )}

                  {viewModal.result && viewModal.result !== "Pending" && (
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-4">
                      <p className="text-[10px] font-black uppercase text-emerald-600 tracking-widest mb-1">Findings</p>
                      <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{viewModal.result}</p>
                    </div>
                  )}

                  {viewModal.fileUrl && (
                    <a
                      href={`${SERVER_URL}${viewModal.fileUrl}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-blue text-white rounded-xl text-xs font-bold hover:bg-opacity-90 transition-all shadow-sm"
                    >
                      <Download size={14} /> Download Lab Report
                    </a>
                  )}

                  {viewModal.documents && Array.isArray(viewModal.documents) && viewModal.documents.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[10px] font-bold text-gray-400 uppercase mb-0.5">Attachments ({viewModal.documents.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {viewModal.documents.map((doc: any, idx: number) => (
                          <a
                            key={idx}
                            href={`${SERVER_URL}${doc.url}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 text-gray-700 rounded-lg text-[10px] font-bold hover:bg-gray-100 transition-all"
                          >
                            <Download size={12} /> {doc.filename || `File ${idx + 1}`}
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Record ID */}
              <p className="text-[10px] text-gray-300 font-mono">
                Record: {viewModal.medicalRecord?.id || "—"}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ── Process Result Modal ───────────────────── */}
      {processModal && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl w-full max-w-lg shadow-2xl relative">
            <button
              onClick={() => setProcessModal(null)}
              className="absolute top-3 right-3 text-gray-500 hover:text-gray-700"
            >
              <X size={20} />
            </button>
            <h2 className="text-xl font-bold mb-2 text-dark flex items-center gap-2">
              <Plus size={20} className="text-red" /> Process Lab Result
            </h2>
            <p className="text-sm text-gray-500 mb-5">
              {processModal.medicalRecord?.patient?.firstName} {processModal.medicalRecord?.patient?.lastName} — {processModal.baseService?.name}
            </p>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Record ID</label>
                  <input readOnly value={form.recordId}
                    className="border rounded-lg p-2.5 text-sm w-full bg-gray-50 text-gray-400 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Test Name</label>
                  <input
                    required value={form.testName}
                    onChange={e => setForm({ ...form, testName: e.target.value })}
                    className="border border-gray-200 rounded-lg p-3 text-sm w-full focus:ring-red/20 focus:border-red outline-none transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Laboratory Name</label>
                <input
                  value={form.labName}
                  onChange={e => setForm({ ...form, labName: e.target.value })}
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase mb-1">Findings / Result</label>
                <textarea
                  required value={form.result}
                  onChange={e => setForm({ ...form, result: e.target.value })}
                  placeholder="Enter lab findings..."
                  className="border rounded-lg p-2.5 text-sm w-full focus:ring-blue-500 focus:border-blue-500"
                  rows={3}
                />
              </div>

              {/* File upload */}
              <div className="relative border-2 border-dashed border-gray-200 rounded-xl p-6 text-center hover:border-red hover:bg-red/5 transition-all cursor-pointer">
                <input
                  type="file" multiple required
                  className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  onChange={e => setForm({ ...form, files: Array.from(e.target.files ?? []) })}
                />
                <UploadCloud className="h-8 w-8 text-gray-400 mx-auto mb-2" />
                <p className="text-sm font-bold text-gray-500">
                  {form.files.length > 0 ? `${form.files.length} file(s) selected` : "Attach Lab Report(s) (PDF / Image)"}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setProcessModal(null)}
                  className="flex-1 border border-gray-300 text-gray-600 py-2.5 rounded-lg text-sm hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button
                  type="submit" disabled={submitting}
                  className="flex-1 bg-red hover:bg-opacity-90 disabled:bg-gray-300 text-white py-3 rounded-lg text-sm font-bold flex items-center justify-center gap-2 transition-all shadow-sm active:scale-95"
                >
                  {submitting ? <Loader2 className="animate-spin h-5 w-5" /> : <CheckCircle2 size={18} />}
                  Submit Result
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
