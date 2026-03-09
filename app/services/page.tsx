"use client";

import React, { useEffect, useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, Plus, Edit, Trash2, Eye, Briefcase, X, Loader2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { Pagination } from "@/components/ui/pagination";

interface Service {
  id: number;
  name: string;
  description: string;
  price: number;
  category?: string;
}

export default function ServicesPage() {
  const [services, setServices] = useState<Service[]>([]);
  const [filtered, setFiltered] = useState<Service[]>([]);
  const [search, setSearch] = useState("");
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // Pagination states
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [form, setForm] = useState<Partial<Service>>({
    name: "",
    description: "",
    price: 0,
  });

  // 🔄 Fetch all services
  async function fetchServices() {
    try {
      setLoading(true);
      const res = await api.get("/services");
      setServices(res.data);
      setFiltered(res.data);
      setCurrentPage(1);
    } catch (error) {
      toast.error("Failed to load services");
      console.error("Fetch error:", error);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchServices();
  }, []);

  // 🔍 Filter search results
  useEffect(() => {
    let result = services;
    if (search.trim()) {
      result = result.filter((s) =>
        s.name.toLowerCase().includes(search.toLowerCase())
      );
    }
    setFiltered(result);
    setCurrentPage(1);
  }, [search, services]);

  // Paginated services
  const paginatedServices = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage, pageSize]);

  const totalPages = Math.ceil(filtered.length / pageSize);

  // 💾 Save or update service
  async function handleSave() {
    try {
      if (!form.name || !form.description || form.price === undefined) {
        toast.error("Please fill all required fields");
        return;
      }

      if (form.id) {
        await api.put(`/services/${form.id}`, form);
        toast.success("Service updated successfully!");
      } else {
        await api.post("/services", form);
        toast.success("Service added successfully!");
      }

      fetchServices();
      setShowForm(false);
      setForm({ name: "", description: "", price: 0 });
    } catch (error) {
      console.error("Error saving service:", error);
      toast.error("Failed to save service");
    }
  }

  // ✏️ Edit
  function handleEdit(service: Service) {
    setForm(service);
    setShowForm(true);
  }

  // 👁️ View
  function handleView(service: Service) {
    setSelectedService(service);
  }

  // ❌ Delete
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
                toast.success("Service deleted successfully!");
                fetchServices();
              } catch (error) {
                console.error("Error deleting service:", error);
                toast.error("Failed to delete service");
              }
            }}
            className="px-3 py-1.5 text-xs font-bold bg-brand-red text-white rounded-lg hover:bg-opacity-90 transition-all shadow-lg shadow-brand-red/10"
          >
            Delete
          </button>
        </div>
      </div>
    ), { duration: 5000 });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark">
          <Briefcase className="text-brand-blue" size={28} /> Service Management
        </h1>
      </div>

      {/* 🔍 Search & Add Overlay bar style */}
      <div className="bg-white p-2 pl-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4">
        <div className="flex items-center flex-1 min-w-[300px]">
          <input
            type="text"
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full py-2 text-sm focus:outline-none bg-transparent placeholder:text-gray-400"
          />
          <span className="text-gray-400 px-3 border-r border-gray-100">
            <Search size={18} />
          </span>
        </div>

        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-green text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
        >
          <Plus size={18} /> Add Service
        </button>
      </div>

      {/* 📋 Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
        <table className="w-full text-sm text-left">
          <thead className="bg-black/85 text-white">
            <tr>
              <th className="p-4 font-bold tracking-wide">Name</th>
              <th className="p-4 font-bold tracking-wide">Description</th>
              <th className="p-4 font-bold tracking-wide">Price</th>
              <th className="p-4 font-bold tracking-wide text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="text-center py-12 text-brand-blue">
                  <div className="flex flex-col items-center gap-2">
                    <Loader2 className="animate-spin" size={32} />
                    <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">Loading services...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedServices.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-12 text-gray-400 uppercase tracking-widest text-xs font-bold">
                  No services found.
                </td>
              </tr>
            ) : (
              paginatedServices.map((s: Service) => (
                <tr key={s.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                  <td className="p-4 font-semibold text-gray-900">{s.name}</td>
                  <td className="p-4 text-gray-600 max-w-xs truncate">{s.description}</td>
                  <td className="p-4 font-bold text-brand-dark">{s.price} Birr</td>
                  <td className="p-4">
                    <div className="flex justify-center gap-3">
                      <button
                        onClick={() => handleView(s)}
                        className="text-brand-blue hover:text-opacity-80 transition-colors p-1"
                        title="View"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        onClick={() => handleEdit(s)}
                        className="text-brand-yellow hover:text-opacity-80 transition-colors p-1"
                        title="Edit"
                      >
                        <Edit size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(s.id)}
                        className="text-brand-red hover:text-opacity-80 transition-colors p-1"
                        title="Delete"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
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

      {/* 👁️ View Details Modal */}
      {selectedService && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <Card className="p-6 w-full max-w-md bg-white">
            <h2 className="text-xl font-bold mb-4">Service Details</h2>
            <p><b>Name:</b> {selectedService.name}</p>
            <p><b>Description:</b> {selectedService.description}</p>
            <p><b>Price:</b> ${selectedService.price}</p>

            <div className="flex justify-end mt-5">
              <Button variant="ghost" onClick={() => setSelectedService(null)}>
                Close
              </Button>
            </div>
          </Card>
        </div>
      )}

      {/* 🧾 Add / Edit Service Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center">
          <Card className="p-6 w-full max-w-md bg-white">
            <h2 className="text-lg font-bold mb-4">
              {form.id ? "Edit Service" : "Add New Service"}
            </h2>

            <div className="space-y-3">
              <Input
                placeholder="Service Name"
                value={form.name || ""}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
              <Input
                placeholder="Description"
                value={form.description || ""}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />
              <Input
                placeholder="Price"
                type="number"
                value={form.price ?? ""}
                onChange={(e) =>
                  setForm({ ...form, price: parseFloat(e.target.value) })
                }
              />
            </div>

            <div className="flex justify-end gap-3 mt-5">
              <Button variant="ghost" onClick={() => setShowForm(false)}>
                Cancel
              </Button>
              <Button onClick={handleSave}>
                {form.id ? "Update" : "Save"}
              </Button>
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
