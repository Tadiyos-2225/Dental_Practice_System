"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Search, Plus, Edit, Trash2, Eye } from "lucide-react";
import { toast } from "react-hot-toast";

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
  }, [search, services]);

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
    if (confirm("Are you sure you want to delete this service?")) {
      try {
        await api.delete(`/services/${id}`);
        toast.success("Service deleted successfully!");
        fetchServices();
      } catch (error) {
        console.error("Error deleting service:", error);
        toast.error("Failed to delete service");
      }
    }
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Service Management</h1>

      {/* 🔍 Search & Add */}
      <div className="flex flex-wrap gap-3 items-center mb-5">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            placeholder="Search services..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <Button onClick={() => setShowForm(true)}>
          <Plus className="h-4 w-4 mr-2" /> Add Service
        </Button>
      </div>

      {/* 📋 Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full bg-white border rounded-lg">
          <thead className="bg-gray-700 text-white">
            <tr>
              <th className="py-2 px-4 text-left">Name</th>
              <th className="py-2 px-4 text-left">Description</th>
              <th className="py-2 px-4 text-left">Price</th>
              <th className="py-2 px-4 text-left">Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} className="text-center py-4 text-gray-500">
                  Loading services...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={4} className="text-center py-4 text-gray-500">
                  No services found.
                </td>
              </tr>
            ) : (
              filtered.map((s) => (
                <tr key={s.id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-4">{s.name}</td>
                  <td className="py-2 px-4">{s.description}</td>
                  <td className="py-2 px-4">${s.price}</td>
                  <td className="py-2 px-4 flex gap-3">
                    <button
                      onClick={() => handleView(s)}
                      className="text-blue-600 hover:text-blue-800"
                      title="View"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleEdit(s)}
                      className="text-green-600 hover:text-green-800"
                      title="Edit"
                    >
                      <Edit className="w-5 h-5" />
                    </button>
                    <button
                      onClick={() => handleDelete(s.id)}
                      className="text-red-600 hover:text-red-800"
                      title="Delete"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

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
