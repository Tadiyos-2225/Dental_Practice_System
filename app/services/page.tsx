"use client";

import React, { useEffect, useState, useMemo } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Search, Plus, Edit, Trash2, Eye, Briefcase, X, Loader2,
  FlaskConical, Stethoscope,
} from "lucide-react";
import { toast } from "react-hot-toast";
import { Pagination } from "@/components/ui/pagination";

type ServiceType = "Treatment" | "Lab";

interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  serviceType: ServiceType;
  isPerUnit?: boolean;
  unit?: string;
}

type TabKey = "All" | ServiceType;

const TABS: { key: TabKey; label: string; icon: React.ReactNode }[] = [
  { key: "All",       label: "All Services", icon: <Briefcase size={14} /> },
  { key: "Treatment", label: "Treatment",    icon: <Stethoscope size={14} /> },
  { key: "Lab",       label: "Lab",          icon: <FlaskConical size={14} /> },
];

const TYPE_BADGE: Record<ServiceType, { bg: string; text: string; icon: React.ReactNode }> = {
  Treatment: { bg: "bg-blue-50",  text: "text-blue-700",  icon: <Stethoscope size={11} /> },
  Lab:       { bg: "bg-purple-50", text: "text-purple-700", icon: <FlaskConical size={11} /> },
};

export default function ServicesPage() {
  const [services,  setServices]  = useState<Service[]>([]);
  const [search,    setSearch]    = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("All");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [showForm, setShowForm]   = useState(false);
  const [loading,  setLoading]    = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize,    setPageSize]    = useState(10);

  const [form, setForm] = useState<Partial<Service>>({
    name: "", description: "", price: 0, serviceType: "Treatment",
    isPerUnit: false,
    unit: "",
  });

  /* ── fetch ── */
  async function fetchServices() {
    try {
      setLoading(true);
      const res = await api.get("/services");
      setServices(res.data);
      setCurrentPage(1);
    } catch {
      toast.error("Failed to load services");
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => { fetchServices(); }, []);

  /* ── filter ── */
  const filtered = useMemo(() => {
    let list = services;
    if (activeTab !== "All") list = list.filter(s => s.serviceType === activeTab);
    if (search.trim())       list = list.filter(s => s.name.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [services, activeTab, search]);

  const counts = useMemo(() => ({
    All: services.length,
    Treatment: services.filter(s => s.serviceType === "Treatment").length,
    Lab:       services.filter(s => s.serviceType === "Lab").length,
  }), [services]);

  const paginated   = useMemo(() => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize), [filtered, currentPage, pageSize]);
  const totalPages  = Math.ceil(filtered.length / pageSize);

  /* ── save ── */
  async function handleSave() {
    if (!form.name || !form.description || form.price === undefined) {
      toast.error("Please fill all required fields"); return;
    }
    try {
      if (form.id) {
        await api.put(`/services/${form.id}`, form);
        toast.success("Service updated!");
      } else {
        await api.post("/services", form);
        toast.success("Service added!");
      }
      fetchServices();
      setShowForm(false);
      setForm({ name: "", description: "", price: 0, serviceType: "Treatment" });
    } catch {
      toast.error("Failed to save service");
    }
  }

  function handleEdit(service: Service) { setForm(service); setShowForm(true); }
  function handleView(service: Service) { setSelectedService(service); }

  async function handleDelete(id: number) {
    toast((t) => (
      <div className="flex flex-col gap-2 p-2">
        <p className="text-sm font-bold text-brand-dark">🗑️ Delete this service?</p>
        <p className="text-xs text-gray-500">This will permanently remove the service.</p>
        <div className="flex justify-end gap-2 mt-2">
          <button onClick={() => toast.dismiss(t.id)} className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
          <button
            onClick={async () => {
              toast.dismiss(t.id);
              try {
                await api.delete(`/services/${id}`);
                toast.success("Service deleted!");
                fetchServices();
              } catch (error: any) { toast.error(error.response?.data?.message || error.message || "Failed to delete service"); }
            }}
            className="px-3 py-1.5 text-xs font-bold bg-brand-red text-white rounded-lg hover:bg-opacity-90 transition-all"
          >Delete</button>
        </div>
      </div>
    ), { duration: 5000 });
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark">
          <Briefcase className="text-brand-blue" size={28} /> Service Management
        </h1>
      </div>

      {/* Toolbar */}
      <div className="bg-white p-2 pl-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4">
        {/* Tabs */}
        <div className="flex items-center bg-gray-50 p-1 rounded-xl h-11">
          {TABS.map(t => (
            <button
              key={t.key}
              onClick={() => { setActiveTab(t.key); setCurrentPage(1); setSearch(""); }}
              className={`px-4 py-1.5 rounded-lg text-sm font-bold transition-all flex items-center gap-1.5 ${
                activeTab === t.key
                  ? "bg-black/85 text-white shadow-sm"
                  : "text-gray-500 hover:text-brand-dark"
              }`}
            >
              {t.icon} {t.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                activeTab === t.key ? "bg-white/20 text-white" : "bg-gray-200 text-gray-600"
              }`}>{counts[t.key]}</span>
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex items-center flex-1 min-w-[200px] bg-gray-50 px-3 py-1 rounded-xl border border-gray-100 focus-within:border-brand-blue/30 transition-colors">
          <input
            type="text"
            placeholder="Search services..."
            value={search}
            onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
            className="w-full py-1.5 text-sm focus:outline-none bg-transparent placeholder:text-gray-400"
          />
          <Search size={18} className="text-gray-400" />
        </div>

        <button
          onClick={() => { setForm({ name: "", description: "", price: 0, serviceType: "Treatment", isPerUnit: false, unit: "" }); setShowForm(true); }}
          className="flex items-center gap-2 bg-green text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
        >
          <Plus size={18} /> Add Service
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
        <table className="w-full text-sm text-left">
          <thead className="bg-black/85 text-white">
            <tr>
              <th className="p-4 font-bold tracking-wide">Name</th>
              <th className="p-4 font-bold tracking-wide">Type</th>
              <th className="p-4 font-bold tracking-wide">Description</th>
              <th className="p-4 font-bold tracking-wide">Price</th>
              <th className="p-4 font-bold tracking-wide text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-brand-blue">
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="animate-spin" size={32} />
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading services...</span>
                  </div>
                </td>
              </tr>
            ) : paginated.length === 0 ? (
              <tr>
                <td colSpan={5} className="text-center py-12 text-gray-400 uppercase tracking-widest text-xs font-bold">
                  No services found.
                </td>
              </tr>
            ) : paginated.map(s => {
              const badge = TYPE_BADGE[s.serviceType] ?? TYPE_BADGE.Treatment;
              return (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                  <td className="p-4 font-semibold text-gray-900">{s.name}</td>
                  <td className="p-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide ${badge.bg} ${badge.text}`}>
                      {badge.icon} {s.serviceType}
                    </span>
                  </td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">{s.description}</td>
                  <td className="p-4 font-bold text-brand-dark">{s.price} Birr</td>
                  <td className="p-4">
                    <div className="flex justify-center gap-3">
                      <button onClick={() => handleView(s)} className="text-brand-blue hover:text-opacity-80 transition-colors p-1" title="View"><Eye size={18} /></button>
                      <button onClick={() => handleEdit(s)} className="text-brand-yellow hover:text-opacity-80 transition-colors p-1" title="Edit"><Edit size={18} /></button>
                      <button onClick={() => handleDelete(s.id)} className="text-brand-red hover:text-opacity-80 transition-colors p-1" title="Delete"><Trash2 size={18} /></button>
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

      {/* View Modal */}
      {selectedService && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <Card className="p-6 w-full max-w-md bg-white">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold">Service Details</h2>
              <button onClick={() => setSelectedService(null)} className="text-gray-400 hover:text-gray-700"><X size={20} /></button>
            </div>
            <div className="space-y-3 text-sm text-gray-700">
              <p><b>Name:</b> {selectedService.name}</p>
              <p className="flex items-center gap-2">
                <b>Type:</b>
                <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${TYPE_BADGE[selectedService.serviceType]?.bg} ${TYPE_BADGE[selectedService.serviceType]?.text}`}>
                  {TYPE_BADGE[selectedService.serviceType]?.icon} {selectedService.serviceType}
                </span>
              </p>
              <p><b>Description:</b> {selectedService.description}</p>
              <p><b>Price:</b> {selectedService.price} Birr</p>
            </div>
            <div className="flex justify-end mt-5">
              <Button variant="ghost" onClick={() => setSelectedService(null)}>Close</Button>
            </div>
          </Card>
        </div>
      )}

      {/* Add / Edit Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <Card className="p-6 w-full max-w-md bg-white">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold">{form.id ? "Edit Service" : "Add New Service"}</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-700"><X size={20} /></button>
            </div>

            <div className="space-y-4">
              <Input
                placeholder="Service Name *"
                value={form.name || ""}
                onChange={e => setForm({ ...form, name: e.target.value })}
              />
              <Input
                placeholder="Description *"
                value={form.description || ""}
                onChange={e => setForm({ ...form, description: e.target.value })}
              />
              <Input
                placeholder="Price (Birr) *"
                type="number"
                value={form.price ?? ""}
                onChange={e => setForm({ ...form, price: parseFloat(e.target.value) })}
              />

               {/* Service Type */}
               <div>
                 <label className="block text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Service Type *</label>
                 <div className="grid grid-cols-2 gap-3">
                   {(["Treatment", "Lab"] as ServiceType[]).map(type => {
                     const badge = TYPE_BADGE[type];
                     const selected = form.serviceType === type;
                     return (
                       <button
                         key={type}
                         type="button"
                         onClick={() => setForm({ ...form, serviceType: type })}
                         className={`flex items-center justify-center gap-2 py-3 rounded-xl border-2 text-sm font-bold transition-all ${
                           selected
                             ? type === "Lab"
                               ? "border-purple-500 bg-purple-50 text-purple-700"
                               : "border-blue-500 bg-blue-50 text-blue-700"
                             : "border-gray-100 text-gray-400 hover:border-gray-200"
                         }`}
                       >
                         {badge.icon} {type}
                       </button>
                     );
                   })}
                 </div>
               </div>

               <div className="flex items-center gap-2">
                 <input
                   type="checkbox"
                   id="isPerUnit"
                   checked={!!form.isPerUnit}
                   onChange={e => setForm({ ...form, isPerUnit: e.target.checked })}
                   className="h-4 w-4"
                 />
                 <label htmlFor="isPerUnit" className="text-xs font-bold text-gray-700 uppercase tracking-wider cursor-pointer">
                   Per-unit pricing (e.g., per tooth)
                 </label>
               </div>

               {form.isPerUnit && (
                 <Input
                   placeholder="Unit name (e.g., tooth, implant)"
                   value={form.unit || ""}
                   onChange={e => setForm({ ...form, unit: e.target.value })}
                 />
               )}
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
              <Button onClick={handleSave}>{form.id ? "Update" : "Save"}</Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
