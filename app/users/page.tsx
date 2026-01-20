"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Edit, Trash2, Loader2, X } from "lucide-react";
import { toast, Toaster } from "react-hot-toast";
import { Button } from "@/components/ui/button";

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

  const pageSize = 5;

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
        const res = await fetch("http://localhost:9000/roles", {
          headers: { Authorization: token ? `Bearer ${token}` : "" },
        });
        const data: Role[] = await res.json();
        setRoles(data);
      } catch (err) {
        console.error("Error fetching roles:", err);
        toast.error("Failed to load roles.");
      }
    };
    fetchRoles();
  }, [token]);

  // Fetch Users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      let url = "http://localhost:9000/users";
      if (search) url += `/search?query=${encodeURIComponent(search)}`;
      const res = await fetch(url, {
        headers: { Authorization: token ? `Bearer ${token}` : "" },
      });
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
      console.error(error);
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
    const res = await fetch(`http://localhost:9000/users/${userId}`, {
      method: "DELETE",
      headers: { Authorization: token ? `Bearer ${token}` : "" },
    });
    if (!res.ok) throw new Error("Failed to delete user");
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
                catch { toast.error("Delete failed"); }
              }}
              className="bg-red-500 text-white px-3 py-1 rounded text-sm hover:bg-red-600 transition"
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
      const headers = { "Content-Type": "application/json", Authorization: token ? `Bearer ${token}` : "" };

      if (selectedUser) {
        const res = await fetch(`http://localhost:9000/users/${userId}`, { method: "PUT", headers, body: JSON.stringify({ username: formData.username, email: formData.email }) });
        if (!res.ok) throw new Error("Update failed");
        toast.success("User updated successfully!");
      } else {
        const res = await fetch("http://localhost:9000/users/create", { method: "POST", headers, body: JSON.stringify(formData) });
        if (!res.ok) throw new Error("Creation failed");
        const data = await res.json();
        userId = data.user?.id;
        toast.success("User created successfully!");
      }

      if (formData.role && userId) {
        const res = await fetch(`http://localhost:9000/users/${userId}/change_role`, { method: "PUT", headers, body: JSON.stringify({ userId, roleId: formData.role }) });
        if (!res.ok) throw new Error("Role assignment failed");
        toast.success("Role assigned successfully!");
      }

      setShowUserModal(false);
      fetchUsers();
    } catch (error: any) { console.error(error); toast.error(error.message || "Something went wrong"); }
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
                const res = await fetch(`http://localhost:9000/auth/reset_default/${userId}`, {
                  method: "PUT",
                  headers: { Authorization: token ? `Bearer ${token}` : "", "Content-Type": "application/json" },
                });
                if (!res.ok) throw new Error("Reset failed");
                toast.success("Password reset to default successfully!");
              } catch (error) {
                console.error(error);
                toast.error("Password reset failed");
              }
            }}
            className="bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600 transition"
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
    <div className="p-6 space-y-6 min-h-screen bg-slate-50">
      <Toaster position="top-right" />
      
      {/* Header */}
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-[#006BC0]">User Management</h2>
        <button className="flex items-center gap-2 px-4 py-2 bg-[#006BC0] text-white rounded-lg hover:bg-[#005a9c] transition" onClick={() => openUserModal()}>
          <Plus size={16} /> Add User
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center border rounded px-2 py-1 bg-white shadow-sm">
          <Search size={16} />
          <input type="text" placeholder="Search user" value={search} onChange={(e) => setSearch(e.target.value)} className="ml-2 outline-none" />
        </div>
        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border rounded px-2 py-1">
          <option value="">All Roles</option>
          {roles.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded px-2 py-1">
          <option value="">All Status</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
        </select>
        <button onClick={clearFilters} className="flex items-center gap-1 px-3 py-1 bg-gray-400 text-white rounded hover:bg-gray-500"><X size={16} /> Clear</button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto bg-white shadow rounded">
        {loading ? (
          <div className="flex justify-center items-center p-6 text-[#006BC0]">
            <Loader2 className="animate-spin" size={24} /> Loading users...
          </div>
        ) : (
          <table className="min-w-full table-auto">
            <thead className="bg-gray-700 text-white">
              <tr>
                <th className="px-4 py-2 text-left">Username</th>
                <th className="px-4 py-2 text-left">Created At</th>
                <th className="px-4 py-2 text-left">Email</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Role</th>
                <th className="px-4 py-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {paginatedUsers.length > 0 ? paginatedUsers.map((u) => (
                <tr key={u.id} className="border-b hover:bg-gray-50">
                  <td className="px-4 py-2">{u.username}</td>
                  <td className="px-4 py-2">{new Date(u.createdAt).toLocaleDateString()}</td>
                  <td className="px-4 py-2">{u.email}</td>
                  <td className="px-4 py-2">{u.status}</td>
                  <td className="px-4 py-2">{u.role?.name || "-"}</td>
                  <td className="px-4 py-2 flex gap-2 justify-center">
                    <Button size="sm" className="bg-[#62B144] hover:bg-[#4f9136] text-white" onClick={() => openUserModal(u)}><Edit size={16} /></Button>
                    <Button size="sm" className="bg-red-500 hover:bg-red-600 text-white" onClick={() => handleDelete(u.id, u.username)}><Trash2 size={16} /></Button>
                     <Button size="sm" className="bg-yellow-500 hover:bg-yellow-600 text-white" onClick={() => handleResetPassword(u.id, u.username)}>
                      Reset Password
                    </Button>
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
      {totalPages > 1 && (
        <div className="flex justify-end gap-2 mt-2">
          <Button onClick={() => setPage(p => Math.max(p - 1, 1))} disabled={page === 1}>Prev</Button>
          <span className="px-2 py-1 bg-gray-100 rounded">{page} / {totalPages}</span>
          <Button onClick={() => setPage(p => Math.min(p + 1, totalPages))} disabled={page === totalPages}>Next</Button>
        </div>
      )}

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-md w-full space-y-2">
            <h3 className="text-lg font-semibold">{selectedUser ? "Edit User" : "Add User"}</h3>
            <input type="text" placeholder="Username" value={formData.username} onChange={(e) => setFormData({...formData, username: e.target.value})} className="border px-2 py-1 rounded w-full"/>
            <input type="email" placeholder="Email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="border px-2 py-1 rounded w-full"/>
            {!selectedUser && <>
              <input type="password" placeholder="Password" value={formData.password} onChange={(e) => setFormData({...formData, password: e.target.value})} className="border px-2 py-1 rounded w-full"/>
              <input type="password" placeholder="Confirm Password" value={formData.confirm_password} onChange={(e) => setFormData({...formData, confirm_password: e.target.value})} className="border px-2 py-1 rounded w-full"/>
            </>}
            <select value={formData.role || ""} onChange={(e) => setFormData({...formData, role: e.target.value})} className="border px-2 py-1 rounded w-full">
              <option value="">Select Role</option>
              {roles.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
            </select>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowUserModal(false)} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button>
              <button onClick={handleSaveUser} className="px-4 py-2 bg-[#62B144] text-white rounded hover:bg-[#006BC0]">{selectedUser ? "Update" : "Create"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
