import React, { useEffect, useState } from "react";
import { admin } from "../services/admin";

const types = ["Mini Truck", "Tata 407", "Pickup", "6-Wheeler", "10-Wheeler", "Container"];
const fallback = {
  "Mini Truck": { base: 750, baseKm: 10, perKm: 12, perKg: 3, vehicle: 100 },
  "Tata 407": { base: 900, baseKm: 10, perKm: 15, perKg: 3.5, vehicle: 175 },
  "Pickup": { base: 650, baseKm: 10, perKm: 11, perKg: 2.5, vehicle: 80 },
  "6-Wheeler": { base: 1200, baseKm: 10, perKm: 20, perKg: 4, vehicle: 300 },
  "10-Wheeler": { base: 1700, baseKm: 10, perKm: 28, perKg: 5, vehicle: 450 },
  "Container": { base: 2300, baseKm: 10, perKm: 35, perKg: 6, vehicle: 650 }
};

export default function AdminFare() {
  const [d, setD] = useState({ rates: fallback, platformRate: 2, gstRate: 5 });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    admin.fare().then((data) => {
      setD({ ...data, rates: { ...fallback, ...(data.rates || {}) } });
    });
  }, []);

  const change = (type, key, value) => {
    setD((q) => ({
      ...q,
      rates: {
        ...q.rates,
        [type]: { ...fallback[type], ...(q.rates?.[type] || {}), [key]: Number(value) }
      }
    }));
  };

  async function save() {
    try {
      await admin.setFare(d);
      setMsg("Fare settings saved successfully.");
    } catch (e) {
      setMsg(e.response?.data?.message || "Save failed.");
    }
  }

  return (
    <main className="section">
      <h1>Fare Settings</h1>
      <div className="card">
        <p className="notice">Base fare covers the first 10 km. Extra distance, load weight, vehicle type, platform fee and GST are then added transparently.</p>
        {types.map((type) => (
          <div className="rates fare-rate-row" key={type}>
            <b>{type}</b>
            {["base", "baseKm", "perKm", "perKg", "vehicle"].map((key) => (
              <label key={key}>{key === "baseKm" ? "Base km" : key}
                <input type="number" min="0" step="0.01" value={d.rates?.[type]?.[key] ?? fallback[type][key]} onChange={(e) => change(type, key, e.target.value)} />
              </label>
            ))}
          </div>
        ))}
        <div className="form-grid">
          <div><label>Platform fee (%)</label><input value={d.platformRate} onChange={(e) => setD({ ...d, platformRate: Number(e.target.value) })} /></div>
          <div><label>GST (%)</label><input value={d.gstRate} onChange={(e) => setD({ ...d, gstRate: Number(e.target.value) })} /></div>
        </div>
        <button className="btn primary" onClick={save}>Save Fare Settings</button>
        {msg && <div className="notice">{msg}</div>}
      </div>
    </main>
  );
}
