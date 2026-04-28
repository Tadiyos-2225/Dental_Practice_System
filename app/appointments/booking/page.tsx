"use client";
import { useEffect, useState } from "react";

interface Slot {
  time: string;
  available: boolean;
}
interface Patient {
  id: number;
  name: string;
  dob: string;
}

export default function AppointmentBookingPage() {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [patientQuery, setPatientQuery] = useState("");
  const [patientResults, setPatientResults] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [newPatient, setNewPatient] = useState({ name: "", dob: "", contact: "" });
  const [message, setMessage] = useState("");

  // Fetch slots for selected date
  useEffect(() => {
    setSlots([]);
    setSelectedSlot(null);
    fetch(`/appointments/availability?date=${date}`)
      .then(res => res.json())
      .then(data => setSlots(data.slots || []));
  }, [date]);

  // Patient search
  useEffect(() => {
    if (patientQuery.length < 2) {
      setPatientResults([]);
      return;
    }
    fetch(`/patients/search?q=${encodeURIComponent(patientQuery)}`)
      .then(res => res.json())
      .then(data => setPatientResults(data));
  }, [patientQuery]);

  // Quick add patient
  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/patients", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(newPatient),
    });
    if (res.ok) {
      const patient = await res.json();
      setSelectedPatient(patient);
      setShowQuickAdd(false);
      setPatientQuery("");
      setMessage("Patient added!");
    } else {
      setMessage("Failed to add patient");
    }
  };

  // Book appointment (stub)
  const handleBook = () => {
    if (!selectedSlot || !selectedPatient) {
      setMessage("Select a slot and patient");
      return;
    }
    setMessage(`Appointment booked for ${selectedPatient.name} at ${selectedSlot} on ${date}`);
    // TODO: POST to backend
  };

  return (
    <div style={{ padding: 32 }}>
      <h1>Book Appointment</h1>
      <div style={{ marginBottom: 16 }}>
        <label>Date: <input type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
      </div>
      <div style={{ display: "flex", gap: 32 }}>
        {/* Slots */}
        <div>
          <h2>Available Slots</h2>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {slots.map(slot => (
              <li key={slot.time}>
                <button
                  disabled={!slot.available}
                  style={{
                    margin: 4,
                    padding: 8,
                    background: selectedSlot === slot.time ? "#0070f3" : slot.available ? "#e0f7fa" : "#eee",
                    color: selectedSlot === slot.time ? "#fff" : "#333",
                    border: "none",
                    borderRadius: 4,
                    cursor: slot.available ? "pointer" : "not-allowed"
                  }}
                  onClick={() => slot.available && setSelectedSlot(slot.time)}
                >
                  {slot.time}
                </button>
              </li>
            ))}
          </ul>
        </div>
        {/* Patient search */}
        <div>
          <h2>Patient</h2>
          <input
            type="text"
            placeholder="Search patient..."
            value={patientQuery}
            onChange={e => {
              setPatientQuery(e.target.value);
              setSelectedPatient(null);
            }}
            style={{ padding: 8, width: 200 }}
          />
          <button onClick={() => setShowQuickAdd(true)} style={{ marginLeft: 8 }}>+ Add New</button>
          <ul style={{ listStyle: "none", padding: 0 }}>
            {patientResults.map(p => (
              <li key={p.id}>
                <button
                  style={{
                    background: selectedPatient?.id === p.id ? "#0070f3" : "#f0f0f0",
                    color: selectedPatient?.id === p.id ? "#fff" : "#333",
                    border: "none",
                    borderRadius: 4,
                    margin: 2,
                    padding: 6,
                    cursor: "pointer"
                  }}
                  onClick={() => setSelectedPatient(p)}
                >
                  {p.name} ({p.dob})
                </button>
              </li>
            ))}
          </ul>
          {selectedPatient && (
            <div style={{ marginTop: 8, color: "#0070f3" }}>
              Selected: {selectedPatient.name}
            </div>
          )}
        </div>
      </div>
      {/* Book button */}
      <div style={{ marginTop: 32 }}>
        <button onClick={handleBook} style={{ padding: 12, fontWeight: "bold", background: "#0070f3", color: "#fff", border: "none", borderRadius: 6 }}>
          Book Appointment
        </button>
        {message && <div style={{ marginTop: 12, color: "#0070f3" }}>{message}</div>}
      </div>
      {/* Quick add modal */}
      {showQuickAdd && (
        <div style={{ position: "fixed", top: 0, left: 0, width: "100vw", height: "100vh", background: "rgba(0,0,0,0.3)", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <form onSubmit={handleQuickAdd} style={{ background: "#fff", padding: 32, borderRadius: 8, minWidth: 300 }}>
            <h3>Add New Patient</h3>
            <div>
              <label>Name: <input required value={newPatient.name} onChange={e => setNewPatient({ ...newPatient, name: e.target.value })} /></label>
            </div>
            <div>
              <label>DOB: <input required type="date" value={newPatient.dob} onChange={e => setNewPatient({ ...newPatient, dob: e.target.value })} /></label>
            </div>
            <div>
              <label>Contact: <input value={newPatient.contact} onChange={e => setNewPatient({ ...newPatient, contact: e.target.value })} /></label>
            </div>
            <div style={{ marginTop: 16 }}>
              <button type="submit" style={{ marginRight: 8, background: "#0070f3", color: "#fff", padding: 8, border: "none", borderRadius: 4 }}>Add</button>
              <button type="button" onClick={() => setShowQuickAdd(false)} style={{ padding: 8 }}>Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
