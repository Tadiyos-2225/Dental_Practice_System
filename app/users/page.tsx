"use client";

import { useState, useEffect } from "react";
import { Search, Plus, Edit, Trash2, Loader2, X } from "lucide-react";
import { toast, Toaster } from "react-hot-toast";

interface Role {
  id: string;     // UUID from /roles
  name: string;   // Role name
}

interface User {
  id: string;
  username: string;
  cardNumber:string;
  email: string;
  status: string;
  role?: Role | null;
  createdAt:string;
}

export default function UserManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showUserModal, setShowUserModal] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirm_password: "",
    role: "", // role id

  });
 


  const token = typeof window !== "undefined" ? localStorage.getItem("token") : null;

  // ✅ Fetch Roles from API
  useEffect(() => {
    const fetchRoles = async () => {
      try {
        const res = await fetch("http://localhost:9000/roles", {
          headers: { Authorization: token ? `Bearer ${token}` : "" },
        });
        const data = await res.json();
        setRoles(data); // expect [{id, name}, ...]
      } catch (err) {
        console.error("Error fetching roles:", err);
        toast.error("Failed to load roles.");
      }
    };
    fetchRoles();
  }, []);

  // ✅ Fetch Users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      let url = "http://localhost:9000/users";
      if (search) url += `/search?query=${encodeURIComponent(search)}`;
      const res = await fetch(url, {
        headers: { Authorization: token ? `Bearer ${token}` : "" },
      });
      if (!res.ok) throw new Error("Unauthorized or Failed to load users");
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
      console.error("Error fetching users:", error);
      toast.error("There is no user matcching with this query");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [search]);

  // ✅ Filters & Pagination
  const filteredUsers = users.filter(
    (u) =>
      u.username.toLowerCase().includes(search.toLowerCase()) &&
      (roleFilter ? u.role?.id === roleFilter : true) &&
      (statusFilter ? u.status === statusFilter : true)
  );

  const totalPages = Math.ceil(filteredUsers.length / pageSize);
  const paginatedUsers = filteredUsers.slice((page - 1) * pageSize, page * pageSize);

  // ✅ Delete User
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
          <div className="flex gap-2 mt-3">
            <button
              onClick={async () => {
                toast.dismiss(t.id);
                try {
                  await deleteUser(userId);
                  toast.success("User deleted successfully");
                  fetchUsers();
                } catch {
                  toast.error("Delete failed");
                }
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
  const clearFilters = () => {
    setRoleFilter("");
    setSearch("");
    setStatusFilter("");
   
  };


  // ✅ Modal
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

  // ✅ Save User (Create / Update)
  const handleSaveUser = async () => {
    try {
      if (!formData.username || !formData.email) {
        toast.error("Username and Email are required!");
        return;
      }

      let userId = selectedUser?.id;
      const headers = { "Content-Type": "application/json", Authorization: token ? `Bearer ${token}` : "" };

      if (selectedUser) {
        const res = await fetch(`http://localhost:9000/users/${userId}`, {
          method: "PUT",
          headers,
          body: JSON.stringify({ username: formData.username, email: formData.email }),
        });
        if (!res.ok) throw new Error("Failed to update user");
        toast.success("User updated successfully!");
      } else {
        const res = await fetch("http://localhost:9000/users", {
          method: "POST",
          headers,
          body: JSON.stringify(formData),
        });
        if (!res.ok) throw new Error("Failed to create user");
        const data = await res.json();
        userId = data.user?.id;
        toast.success("User created successfully!");
      }

      // ✅ Assign Role using role ID
    if (formData.role && userId) {
  const res = await fetch(`http://localhost:9000/users/${userId}/change_role`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          userId: userId,       // <-- add userId
          roleId: formData.role, // <-- role UUID from dropdown
    }),
  });
        if (!res.ok) throw new Error("Failed to assign role");
        toast.success("Role assigned successfully!");
      }
      else if (!formData.role || !userId) {
  throw new Error("User ID and Role ID are required");
}

      setShowUserModal(false);
      fetchUsers();
    } catch (error: any) {
      console.error("Error saving user:", error);
      toast.error(error.message || "Something went wrong!");
    }
  };

  return (
    <div className="space-y-6 p-4">
      <Toaster position="top-right" />

      {/* Header */}
      <div className="flex justify-between items-center flex-wrap gap-3">
        <h2 className="text-2xl font-bold">User Management</h2>
        <button
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          onClick={() => openUserModal()}
        >
          <Plus size={16} /> Add User
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3 items-center">
        <div className="flex items-center border rounded px-2 py-1">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search user"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ml-2 outline-none"
          />
        </div>

        <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="border rounded px-2 py-1">
          <option value="">All Roles</option>
          {roles.map((r) => (
            <option key={r.id} value={r.id}>{r.name}</option>
          ))}
        </select>

        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="border rounded px-2 py-1">
          <option value="">All Status</option>
          <option value="Active">Active</option>
          <option value="Pending">Pending</option>
        </select>
         <button
          onClick={clearFilters}
          className="flex items-center gap-1 px-3 py-1 bg-gray-400 text-white rounded hover:bg-gray-500"
        >
          <X size={16} /> Clear
        </button>
      </div>

      {/* Users Table */}
      <div className="overflow-x-auto bg-white shadow rounded">
        {loading ? (
          <div className="flex justify-center items-center p-6">
            <Loader2 className="animate-spin" size={24} />
            <span className="ml-2">Loading users...</span>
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
              {paginatedUsers.length > 0 ? (
                paginatedUsers.map((u) => (
                  <tr key={u.id} className="border-b hover:bg-gray-50">
                    <td className="px-4 py-2">{u.username}</td>
                    <td className="px-4 py-2">{u.createdAt}</td>
                    <td className="px-4 py-2">{u.email}</td>
                    <td className="px-4 py-2">{u.status}</td>
                    <td className="px-4 py-2">{u.role?.name}</td>
                    <td className="px-4 py-2 flex gap-2 justify-center">
                      <button onClick={() => openUserModal(u)} className="p-2 rounded hover:bg-gray-100">
                        <Edit size={16} />
                      </button>
                      <button onClick={() => handleDelete(u.id, u.username)} className="p-2 rounded hover:bg-red-100 text-red-500">
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="text-center py-4 text-gray-500">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      {/* User Modal */}
      {showUserModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white p-6 rounded shadow-lg max-w-md w-full">
            <h3 className="text-lg font-semibold mb-3">{selectedUser ? "Edit User" : "Add User"}</h3>
            <input
              type="text"
              placeholder="Username"
              value={formData.username}
              onChange={(e) => setFormData({ ...formData, username: e.target.value })}
              className="border px-2 py-1 rounded w-full mb-2"
            />
            <input
              type="email"
              placeholder="Email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="border px-2 py-1 rounded w-full mb-2"
            />
            {!selectedUser && <>
              <input type="password" placeholder="Password" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} className="border px-2 py-1 rounded w-full mb-2"/>
              <input type="password" placeholder="Confirm Password" value={formData.confirm_password} onChange={(e) => setFormData({ ...formData, confirm_password: e.target.value })} className="border px-2 py-1 rounded w-full mb-2"/>
            </>}
            <select value={formData.role || ""} onChange={(e) => setFormData({ ...formData, role: e.target.value })} className="border px-2 py-1 rounded w-full mb-2">
              <option value="">Select Role</option>
              {roles.map((r) => (<option key={r.id} value={r.id}>{r.name}</option>))}
            </select>
            <div className="flex justify-end gap-2 mt-4">
              <button onClick={() => setShowUserModal(false)} className="px-4 py-2 bg-gray-200 rounded hover:bg-gray-300">Cancel</button>
              <button onClick={handleSaveUser} className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">{selectedUser ? "Update" : "Create"}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
