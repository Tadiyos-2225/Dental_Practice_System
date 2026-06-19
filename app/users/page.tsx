"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Edit, Trash2, Loader2, X, Users as UsersIcon } from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";
import api, { BASE_API_URL, authFetch } from "@/lib/api";

interface Role {
  id: string;
  name: string;
}

interface User {
  id: string;
  username: string;
  cardNumber: string;
  email: string;
  status: string;
  role?: Role | null;
  createdAt: string;
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [currentUser, setCurrentUser] = useState<any>(null);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
    role: "",
  });

  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  // Fetch Roles
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await authFetch(`${BASE_API_URL}/roles`);
        const data: Role[] = await res.json();
        setRoles(data);
      } catch (err) {
        toast.error("Failed to load roles.");
      }
    };
    fetchRoles();

    // Load current user
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      try { setCurrentUser(JSON.parse(storedUser)); }
      catch (err) { toast.error("User session corrupted."); }
    }
  }, [token]);

  // Fetch Users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      let url = `${BASE_API_URL}/users`;
      if (search) url += `/search?query=${encodeURIComponent(search)}`;
      const res = await authFetch(url);
      if (!res.ok) throw new Error("Failed to load users");
      const data = await res.json();
      if (data?.users) {
        setUsers(
          data.users.map((u: any) => ({
            ...u,
            role: u.role ? { id: u.role.id, name: u.role.name } : null,
          }))
        );
      }
    } catch (error) {
      toast.error("Failed to load users.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchUsers(); }, [search, token]);

  const filteredUsers: User[] = users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) &&
      (roleFilter ? u.role?.id === roleFilter : true) &&
      (statusFilter ? u.status === statusFilter : true)
  );

  const totalPages = Math.ceil(filteredUsers.length / pageSize);
  const paginatedUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  const clearFilters = () => { setSearch(""); setRoleFilter(""); setStatusFilter(""); };

  const deleteUser = async (userId: string) => {
    const res = await authFetch(`${BASE_API_URL}/users/${userId}`, {
      method: "DELETE",
    });
    if (!res.ok) {
      let errorMessage = "Failed to delete user";
      try {
        const errorData = await res.json();
        errorMessage = errorData.message || errorMessage;
      } catch {
        // ignore
      }
      throw new Error(errorMessage);
    }
    setUsers((prev) => prev.filter((u) => u.id !== userId));
  };

  const handleDelete = (userId: string, username: string) => {
    toast(
      (t) => (
        <div className="flex flex-col">
          <p className="font-semibold mb-2">Confirm Deletion</p>
          <p>Are you sure you want to delete <b>{username}</b>?</p>
          <div className="flex gap-2 mt-3 justify-end">
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                try { await deleteUser(userId); toast.success("User deleted"); fetchUsers(); }
                catch (error: any) { toast.error(error.message || "Delete failed"); }
              }}
              className="bg-red text-white px-3 py-1 rounded text-sm hover:bg-opacity-90 transition"
            >
              Yes, Delete
            </button>
            <button
              onClick={() => toast.dismiss(t.id)}
              className="bg-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-400 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      ),
      { duration: Infinity }
    );
  };

  const openUserModal = (user?: User) => {
    if (user) {
      setSelectedUser(user);
      setFormData({
        username: user.username,
        email: user.email,
        password: "",
        confirm_password: "",
        role: user.role?.id || "",
      });
    } else {
      setSelectedUser(null);
      setFormData({ username: "", email: "", password: "", confirm_password: "", role: "" });
    }
    setShowUserModal(true);
  };

  const handleSaveUser = async () => {
    try {
      if (!formData.username || !formData.email) { toast.error("Username and Email are required"); return; }

      let userId = selectedUser?.id;
      if (selectedUser) {
        const res = await authFetch(`${BASE_API_URL}/users/${userId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username: formData.username, email: formData.email })
        });
        if (!res.ok) throw new Error("Update failed");
        toast.success("User updated successfully!");
      } else {
        const res = await authFetch(`${BASE_API_URL}/users`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...formData, status: "Active" })
        });
        if (!res.ok) throw new Error("Creation failed");
        const data = await res.json();
        userId = data.user?.id;
        toast.success("User created successfully!");
      }

      if (formData.role && userId) {
        const res = await authFetch(`${BASE_API_URL}/users/${userId}/change_role`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userId, roleId: formData.role })
        });
        if (!res.ok) throw new Error("Role assignment failed");
        toast.success("Role assigned successfully!");
      }

      setShowUserModal(false);
      fetchUsers();
    } catch (error: any) { toast.error(error.message || "Something went wrong"); }
  };

  const handleResetPassword = async (userId: string, username: string) => {
    toast(
      (t) => (
        <div className="flex flex-col">
          <p className="font-semibold mb-2">Reset Password</p>
          <p>Are you sure you want to reset the password for <b>{username}</b>?</p>
          <div className="flex gap-2 mt-3 justify-end">
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  const res = await authFetch(`${BASE_API_URL}/auth/reset_default/${userId}`, {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                  });
                  if (!res.ok) throw new Error("Reset failed");
                  toast.success("Password reset to default successfully!");
                } catch (error) {
                  toast.error("Password reset failed");
                }
              }}
              className="bg-red text-white px-3 py-1 rounded text-sm hover:bg-opacity-90 transition"
            >
              Yes, Reset
            </button>
            <button
              onClick={() => toast.dismiss(t.id)}
              className="bg-gray-300 px-3 py-1 rounded text-sm hover:bg-gray-400 transition"
            >
              Cancel
            </button>
          </div>
        </div>
      ),
      { duration: Infinity }
    );
  };

  return (
    <div className="p-6 space-y-6">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-3 text-brand-dark">
          <UsersIcon className="text-red" size={28} /> User Management
        </h1>
        {currentUser?.role?.name === "Admin" && (
          <button
            onClick={() => openUserModal()}
            className="flex items-center gap-2 bg-red text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm active:scale-95"
          >
            <Plus size={18} /> Add User
          </button>
        )}
      </div>

      {/* Filters Overlay bar style */}
      <div className="bg-white p-2 pl-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4">
        <div className="flex items-center flex-1 min-w-[300px]">
          <input
            type="text"
            placeholder="Search user..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full py-2 text-sm focus:outline-none bg-transparent placeholder:text-gray-400"
          />
          <span className="text-gray-400 px-3 border-r border-gray-100">
            <Search size={18} />
          </span>
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="bg-gray-50 border-none rounded-lg px-3 py-2 text-sm font-bold text-gray-600 focus:ring-red/20 outline-none"
        >
          <option value="">All Roles</option>
          {roles.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="bg-gray-50 border-none rounded-lg px-3 py-2 text-sm font-bold text-gray-600 focus:ring-red/20 outline-none"
        >
          <option value="">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
        </select>

        <button
          onClick={clearFilters}
          className="flex items-center gap-2 bg-gray-100 text-gray-600 px-4 py-2 rounded-xl text-sm font-semibold hover:bg-gray-200 transition-colors mr-2"
        >
          <X size={16} /> Clear
        </button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto bg-white rounded-xl shadow-sm border border-gray-100">
        {loading ? (
          <div className="flex justify-center items-center p-12 text-red">
            <Loader2 className="animate-spin" size={32} />
          </div>
        ) : (
          <table className="w-full text-sm text-left">
            <thead className="bg-black/85 text-white">
              <tr>
                <th className="p-4 font-bold tracking-wide">Username</th>
                <th className="p-4 font-bold tracking-wide">Created At</th>
                <th className="p-4 font-bold tracking-wide">Email</th>
                <th className="p-4 font-bold tracking-wide">Status</th>
                <th className="p-4 font-bold tracking-wide">Role</th>
                <th className="p-4 font-bold tracking-wide text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.length > 0 ? paginatedUsers.map((u) => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50/80 transition-colors">
                  <td className="p-4 font-semibold text-gray-900">{u.username}</td>
                  <td className="p-4 text-gray-500 text-xs">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="p-4 text-gray-600">{u.email}</td>
                  <td className="p-4">
                    <span className={`px-4 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${u.status === "Active" ? "bg-green-50 text-green" :
                      u.status === "Pending" ? "bg-yellow-500 text-yellow" :
                        "bg-red-50 text-red"
                      }`}>
                      {u.status}
                    </span>
                  </td>
                  <td className="p-4 text-gray-900 font-medium">{u.role?.name || "-"}</td>
                  <td className="p-4 flex gap-3 justify-center">
                    {currentUser?.role?.name === "Admin" && (
                      <>
                        <button
                          onClick={() => openUserModal(u)}
                          className="text-yellow hover:text-opacity-80 transition-colors p-1"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(u.id, u.username)}
                          className="text-red hover:text-opacity-80 transition-colors p-1"
                        >
                          <Trash2 size={18} />
                        </button>
                        <button
                          onClick={() => handleResetPassword(u.id, u.username)}
                          className="bg-red/5 text-red px-3 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-red hover:text-white transition-all shadow-sm shadow-red/10"
                        >
                          Reset Password
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              )) : (
                <tr><td colSpan={6} className="text-center py-4 text-gray-500">No users found.</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={page}
        totalPages={totalPages}
        pageSize={pageSize}
        totalResults={filteredUsers.length}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white p-8 rounded-xl shadow-2xl max-w-md w-full relative">
            <button onClick={() => setShowUserModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
              <X size={20} />
            </button>
            <h3 className="text-xl font-bold text-dark mb-6">{selectedUser ? "Edit User" : "Add User"}</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Username *</label>
                <input type="text" placeholder="Username" value={formData.username} onChange={(e) => setFormData({ ...formData, username: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-red/20 focus:border-red outline-none transition-all" required />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Email Address *</label>
                <input type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-red/20 focus:border-red outline-none transition-all" required />
              </div>

              {!selectedUser && (
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Password *</label>
                    <input type="password" placeholder="Password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-red/20 focus:border-red outline-none transition-all" required />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">Confirm *</label>
                    <input type="password" placeholder="Confirm" value={formData.confirm_password} onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-red/20 focus:border-red outline-none transition-all" required />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1">User Role</label>
                <select value={formData.role || ""} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:ring-red/20 focus:border-red outline-none transition-all appearance-none cursor-pointer">
                  <option value="">Select Role</option>
                  {roles.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
                </select>
              </div>

              <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-gray-100">
                <button onClick={() => setShowUserModal(false)} className="px-6 py-2.5 bg-gray-100 text-gray-600 rounded-lg text-sm font-bold hover:bg-gray-200 transition-all">Cancel</button>
                <button onClick={handleSaveUser} className="px-8 py-2.5 bg-red text-white rounded-lg text-sm font-bold hover:bg-opacity-90 transition-all shadow-sm shadow-red/20 active:scale-95">{selectedUser ? "Update User" : "Create User"}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
