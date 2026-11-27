import React, { useState } from "react";
import "./delivery-proof.css";
import { bookings } from "../services/booking";

export default function DeliveryProof({ booking }) {
  const [issued, setIssued] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (booking.status === "DELIVERED" && booking.deliveryVerifiedBy) {
    return <section className="panel">
      <h2>Proof of delivery</h2>
      <p>Recipient code verified by the assigned driver.</p>
      <time dateTime={booking.completedAt}>{new Date(booking.completedAt).toLocaleString("en-IN")}</time>
    </section>;
  }
  if (booking.status !== "ARRIVED_DESTINATION") return null;

  async function issue() {
    setBusy(true);
    setError("");
    try {
      setIssued(await bookings.issueDeliveryCode(booking._id));
    } catch (e) {
      setError(e.response?.data?.message || "Unable to generate a code. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="panel delivery-code-panel">
    <h2>Confirm the handoff</h2>
    <p>Send this code to your recipient. They should give it to the driver after receiving the goods.</p>
    {issued && <div aria-live="polite">
      <strong className="delivery-code">{issued.code}</strong>
      <p>Valid until {new Date(issued.expiresAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}.</p>
    </div>}
    <button type="button" className="btn primary" onClick={issue} disabled={busy}>
      {busy ? "Generating…" : issued ? "Replace code" : "Generate delivery code"}
    </button>
    <p>A new code replaces the previous one.</p>
    {error && <p role="alert">{error}</p>}
  </section>;
}
