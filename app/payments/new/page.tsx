"use client";

import React, { useEffect, useState, useCallback } from "react";
import axios from "axios";
import { toast } from "react-hot-toast";

type Patient = {
  id: string;
  firstName: string;
  lastName: string;
  phoneNumber?: string;
};

type Service = {
  id: string;
  name: string;
  price?: number;
};

type Payment = {
  id: number;
  patient: Patient;
  service: Service;
  amount: number;
  paymentMethod: string;
  status: "Paid" | "Unpaid";
  paymentDate: string;
};

const PAYMENT_API = "http://localhost:9000/payments"; // Adjust if your Next.js API proxy is configured differently

export default function PaymentPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | "Paid" | "Unpaid">("");
  const [totals, setTotals] = useState<{ totalPaid: number; totalUnpaid: number; grandTotal: number } | null>(null);

  // Fetch all payments or totals
  const fetchPayments = useCallback(async (fetchTotals = false) => {
    try {
      const res = await axios.get(`${PAYMENT_API}${fetchTotals ? "?totals=true" : ""}`);
      if (fetchTotals) {
        setTotals(res.data);
      } else {
        setPayments(res.data);
      }
    } catch (error) {
      console.error("Error fetching payments:", error);
      toast.error("Failed to fetch payments.");
    }
  }, []);

  // Search payments by patient
  const handleSearch = async () => {
    if (!searchQuery.trim()) return fetchPayments();
    try {
      const res = await axios.get(`${PAYMENT_API}/search`, { params: { query: searchQuery } });
      setPayments(res.data);
    } catch (error) {
      console.error("Search failed:", error);
      toast.error("Failed to search payments.");
    }
  };

  // Filter by status
  const handleFilter = async (status: "Paid" | "Unpaid" | "") => {
    setStatusFilter(status);
    try {
      const res = await axios.get(`${PAYMENT_API}/filter`, { params: { status } });
      setPayments(res.data);
    } catch (error) {
      console.error("Filter failed:", error);
      toast.error("Failed to filter payments.");
    }
  };

  useEffect(() => {
    fetchPayments();
    fetchPayments(true); // fetch totals
  }, [fetchPayments]);

  return (
    <div className="p-4">
      <h1 className="text-2xl font-bold mb-4">Payments</h1>

      <div className="flex flex-col md:flex-row gap-4 mb-4">
        <input
          type="text"
          placeholder="Search by patient"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="border p-2 rounded flex-1"
        />
        <button onClick={handleSearch} className="bg-blue-500 text-white px-4 py-2 rounded">
          Search
        </button>
        <select
          value={statusFilter}
          onChange={(e) => handleFilter(e.target.value as "" | "Paid" | "Unpaid")}
          className="border p-2 rounded"
        >
          <option value="">All Status</option>
          <option value="Paid">Paid</option>
          <option value="Unpaid">Unpaid</option>
        </select>
      </div>

      {totals && (
        <div className="mb-4 p-4 border rounded bg-gray-50">
          <p>Total Paid: ${totals.totalPaid.toFixed(2)}</p>
          <p>Total Unpaid: ${totals.totalUnpaid.toFixed(2)}</p>
          <p>Grand Total: ${totals.grandTotal.toFixed(2)}</p>
        </div>
      )}

      <table className="min-w-full border border-gray-300">
        <thead className="bg-gray-100">
          <tr>
            <th className="p-2 border">Patient</th>
            <th className="p-2 border">Service</th>
            <th className="p-2 border">Amount</th>
            <th className="p-2 border">Payment Method</th>
            <th className="p-2 border">Status</th>
            <th className="p-2 border">Date</th>
          </tr>
        </thead>
        <tbody>
          {payments.length > 0 ? (
            payments.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50">
                <td className="p-2 border">{p.patient.firstName} {p.patient.lastName}</td>
                <td className="p-2 border">{p.service.name}</td>
                <td className="p-2 border">${p.amount.toFixed(2)}</td>
                <td className="p-2 border">{p.paymentMethod}</td>
                <td className={`p-2 border font-semibold ${p.status === "Paid" ? "text-green-600" : "text-red-600"}`}>
                  {p.status}
                </td>
                <td className="p-2 border">{new Date(p.paymentDate).toLocaleString()}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={6} className="p-4 text-center">
                No payments found.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
