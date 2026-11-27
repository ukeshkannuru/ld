import React, { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { bookings } from "../services/booking";
import Map from "../components/Map";
import DeliveryProof from "../components/DeliveryProof";

const milestones = [
  { key: "REQUESTED", label: "Booking Requested", text: "Your booking request was created." },
  { key: "ACCEPTED", label: "Driver Assigned", text: "A verified driver has been assigned." },
  { key: "DRIVER_ON_THE_WAY", label: "Driver On The Way", text: "Driver is heading to pickup." },
  { key: "ARRIVED_PICKUP", label: "Picked Up", text: "Goods have been picked up." },
  { key: "IN_TRANSIT", label: "In Transit", text: "Your goods are on the way." },
  { key: "DELIVERED", label: "Delivered", text: "Goods delivered successfully." }
];

const statusOrder = [
  "REQUESTED",
  "ACCEPTED",
  "DRIVER_ON_THE_WAY",
  "ARRIVED_PICKUP",
  "LOAD_PICKED_UP",
  "IN_TRANSIT",
  "ARRIVED_DESTINATION",
  "DELIVERED"
];

const fallbackVehicle = "https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?auto=format&fit=crop&w=900&q=85";

function money(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
}

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatDuration(minutes) {
  if (!minutes) return "-";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h ? `${h}h ${m}m` : `${m} min`;
}

function highLevelStatus(status) {
  if (status === "DELIVERED") return "DELIVERED";
  if (["ACCEPTED", "DRIVER_ON_THE_WAY", "ARRIVED_PICKUP", "LOAD_PICKED_UP", "IN_TRANSIT", "ARRIVED_DESTINATION", "DELIVERED"].includes(status)) {
    return "CONFIRMED";
  }
  return status;
}

export default function BookingDetails() {
  const { id } = useParams();
  const [booking, setBooking] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let timer;
    setBooking(null);
    setError("");
    async function refresh(initial) {
      let complete = false;
      try {
        const current = await bookings.get(id);
        if (!active) return;
        setBooking(current);
        setError("");
        complete = ["DELIVERED", "CANCELLED"].includes(current.status);
      } catch (error) {
        if (active && initial) setError(error.response?.data?.message || "Unable to load booking details.");
      } finally {
        if (active && !complete) timer = setTimeout(() => refresh(false), 15000);
      }
    }
    refresh(true);
    return () => { active = false; clearTimeout(timer); };
  }, [id]);

  const fare = useMemo(() => {
    if (!booking) return null;
    const f = booking.fareBreakdown || {};
    return {
      baseFare: Number(f.baseFare ?? 0),
      distanceCharge: Number(f.distanceCharge ?? 0),
      weightCharge: Number(f.weightCharge ?? 0),
      vehicleCharge: Number(f.vehicleCharge ?? 0),
      platformFee: Number(f.platformFee ?? 0),
      gst: Number(f.gst ?? 0),
      total: Number(f.total ?? booking.finalFare ?? 0),
      perKm: f.perKm,
      perKg: f.perKg,
      baseKm: f.baseKm ?? 0
    };
  }, [booking]);

  if (error) return <main className="section"><div className="notice error">{error}</div></main>;
  if (!booking) return <main className="section center"><div className="loading-card">Loading booking details...</div></main>;

  const driver = booking.driverDetails;
  const currentIndex = statusOrder.indexOf(booking.status);
  const driverPhone = driver?.user?.phone || "";
  const vehiclePhotos = driver?.vehiclePhotos?.length ? driver.vehiclePhotos : [driver?.vehiclePhoto || fallbackVehicle];
  const routePoints = booking.pickupLocation && booking.dropLocation ? [booking.pickupLocation, booking.dropLocation] : [];

  return (
    <main className="booking-page">
      <div className="booking-shell">
        <div className="breadcrumbs">
          <Link to="/dashboard">Dashboard</Link><span>›</span>
          <Link to="/customer/bookings">My Bookings</Link><span>›</span>
          <span>Booking Details</span>
        </div>

        <div className="booking-heading">
          <div>
            <div className="title-line">
              <h1>Booking Details</h1>
              <span className={`status-pill ${booking.status === "DELIVERED" ? "blue" : "green"}`}>
                {highLevelStatus(booking.status)}
              </span>
            </div>
          </div>
          <div className="booking-meta">
            <strong>Booking ID: #{String(booking._id).slice(-10).toUpperCase()}</strong>
            <span>Booked on: {formatDate(booking.createdAt)}</span>
          </div>
        </div>

        <div className="booking-grid">
          <div className="booking-main">
            <section className="panel trip-panel">
              <div className="trip-info">
                <h2>Trip Details</h2>

                <div className="location-line pickup-line">
                  <span className="location-dot green-dot">●</span>
                  <div>
                    <span className="label">Pickup Location</span>
                    <p>{booking.pickupLocation?.address || "Pickup location not available"}</p>
                  </div>
                </div>

                <div className="location-line drop-line">
                  <span className="location-dot red-dot">●</span>
                  <div>
                    <span className="label">Drop Location</span>
                    <p>{booking.dropLocation?.address || "Drop location not available"}</p>
                  </div>
                </div>

                <div className="trip-stats">
                  <div><span>⚑</span><strong>{booking.weight} kg</strong><small>{booking.truckType}</small></div>
                  <div><span>◉</span><strong>{booking.distanceKm || 0} km</strong><small>Distance</small></div>
                  <div><span>◷</span><strong>{formatDuration(booking.estimatedTimeMin)}</strong><small>Estimated Time</small></div>
                </div>
              </div>

              <div className="trip-map">
                <Map pickup={booking.pickupLocation} drop={booking.dropLocation} driver={booking.currentLocation} />
              </div>
            </section>

            <div className="lower-grid">
              <section className="panel timeline-panel">
                <h2>Booking Timeline</h2>
                <div className="timeline">
                  {milestones.map((item, index) => {
                    const itemIndex = statusOrder.indexOf(item.key);
                    const done = currentIndex >= itemIndex;
                    const active = currentIndex === itemIndex || (item.key === "ARRIVED_PICKUP" && ["LOAD_PICKED_UP", "IN_TRANSIT", "ARRIVED_DESTINATION", "DELIVERED"].includes(booking.status));
                    return (
                      <div className={`timeline-item ${done ? "done" : ""} ${active ? "active" : ""}`} key={item.key}>
                        <div className="timeline-marker">{done ? "✓" : ""}</div>
                        <div className="timeline-copy">
                          <div className="timeline-title-row">
                            <strong>{item.label}</strong>
                            {done && index === 0 && <span>{formatDate(booking.createdAt)}</span>}
                          </div>
                          <p>{item.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="panel fare-panel">
                <h2>Fare Calculation</h2>
                <div className="fare-summary">
                  <div className="fare-summary-item"><span>⌖</span><div><strong>Distance</strong><small>{booking.distanceKm || 0} km</small></div><b>{money(fare.distanceCharge)}</b></div>
                  <div className="fare-summary-item"><span>♙</span><div><strong>Weight</strong><small>{booking.weight} kg</small></div><b>{money(fare.weightCharge)}</b></div>
                  <div className="fare-summary-item"><span>▣</span><div><strong>Vehicle Type</strong><small>{booking.truckType}</small></div><b>{money(fare.vehicleCharge)}</b></div>
                </div>
                <div className="fare-lines">
                  <div><span>Base Fare{fare.baseKm ? ` (First ${fare.baseKm} km)` : ""}</span><b>{money(fare.baseFare)}</b></div>
                  <div><span>Extra Distance</span><b>{money(fare.distanceCharge)}</b></div>
                  <div><span>Weight Charge</span><b>{money(fare.weightCharge)}</b></div>
                  <div><span>Vehicle Charge</span><b>{money(fare.vehicleCharge)}</b></div>
                  <div><span>Platform Fee</span><b>{money(fare.platformFee)}</b></div>
                  <div><span>GST</span><b>{money(fare.gst)}</b></div>
                </div>
                <div className="grand-total"><span>Grand Total</span><b>{money(fare.total)}</b></div>
              </section>
            </div>
          </div>

          <aside className="booking-side">
            <DeliveryProof key={booking._id} booking={booking} />
            <section className="panel driver-panel">
              <div className="side-title-row">
                <h2>Driver &amp; Vehicle Details</h2>
                <span className="assigned-pill">{driver ? "ASSIGNED" : "WAITING"}</span>
              </div>

              {driver ? (
                <>
                  <div className="driver-header">
                    <div className="driver-avatar">
                      {driver.user?.name?.charAt(0)?.toUpperCase() || "D"}
                    </div>
                    <div className="driver-name">
                      <strong>{driver.user?.name || "Driver"}</strong>
                      <span className="verified">● Verified</span>
                      <span>☎ {driver.user?.phone || "Phone not added"}</span>
                      <span>★ {driver.rating ?? 5} ({driver.trips ?? 0} trips)</span>
                    </div>
                  </div>

                  <div className="driver-actions">
                    <a className="outline-btn" href={driverPhone ? `tel:${driverPhone}` : undefined}>☎ Call Driver</a>
                    <a className="outline-btn" href={driverPhone ? `https://wa.me/${driverPhone.replace(/\D/g, "")}` : undefined} target="_blank" rel="noreferrer">◯ Chat</a>
                  </div>

                  <div className="vehicle-detail">
                    <img src={driver.vehiclePhoto || fallbackVehicle} alt={`${driver.vehicleMake || driver.vehicleType || "Vehicle"}`} />
                    <div>
                      <div className="vehicle-name-row">
                        <strong>{driver.vehicleMake || driver.vehicleType || "Transport Vehicle"}</strong>
                        <span>{driver.vehicleType || "Truck"}</span>
                      </div>
                      <p>{driver.vehicleNumber || "Vehicle number not added"}</p>
                      <p>Capacity: <b>{driver.vehicleCapacityKg || "-"} kg</b></p>
                      <p>Length: {driver.lengthFt || "-"} ft&nbsp;&nbsp; Width: {driver.widthFt || "-"} ft&nbsp;&nbsp; Height: {driver.heightFt || "-"} ft</p>
                    </div>
                  </div>

                  <div className="photo-title">Vehicle Images</div>
                  <div className="vehicle-gallery">
                    {vehiclePhotos.slice(0, 4).map((photo, index) => <img src={photo || fallbackVehicle} alt={`Vehicle ${index + 1}`} key={`${photo}-${index}`} />)}
                  </div>
                </>
              ) : (
                <div className="waiting-driver">
                  <div>Driver will appear here after a verified driver accepts your booking.</div>
                </div>
              )}
            </section>

            <section className="panel price-panel">
              <div className="side-title-row"><h2>Price Details</h2><strong className="price-total">{money(fare.total)}</strong></div>
              <div className="price-lines">
                <div><span>Base Fare{fare.baseKm ? ` (First ${fare.baseKm} km)` : ""}</span><b>{money(fare.baseFare)}</b></div>
                <div><span>Extra Distance</span><b>{money(fare.distanceCharge)}</b></div>
                <div><span>Weight Charge</span><b>{money(fare.weightCharge)}</b></div>
                <div><span>Vehicle Charge ({booking.truckType})</span><b>{money(fare.vehicleCharge)}</b></div>
                <div><span>Platform Fee</span><b>{money(fare.platformFee)}</b></div>
                <div><span>GST</span><b>{money(fare.gst)}</b></div>
              </div>
              <div className="price-grand"><span>Total Amount</span><b>{money(fare.total)}</b></div>
            </section>

            <section className="panel payment-panel">
              <div className="side-title-row"><h2>Payment Information</h2><span className={`paid-pill ${booking.paymentStatus === "PAID" ? "paid" : "pending"}`}>{booking.paymentStatus || "PENDING"}</span></div>
              <div className="payment-lines">
                <div><span>Payment Method</span><b>{booking.paymentMethod || "CASH"}</b></div>
                <div><span>Payment Status</span><b>{booking.paymentStatus || "PENDING"}</b></div>
                <div><span>Amount</span><b>{money(fare.total)}</b></div>
              </div>
            </section>
          </aside>
        </div>

        <div className="booking-actions">
          <Link className="bottom-btn" to={`/customer/bookings/${id}`}>⌖ Track Driver</Link>
          <button className="bottom-btn" onClick={() => window.print()}>⇩ Download Invoice</button>
          <a className="bottom-btn" href="mailto:support@loadtransporter.local">♧ Need Help?</a>
          <button className="bottom-btn cancel" disabled={booking.status === "DELIVERED" || booking.status === "CANCELLED"}>× Cancel Booking</button>
        </div>

        {routePoints.length === 0 && <div className="notice">Route coordinates are missing. Add latitude and longitude to show the route accurately.</div>}
      </div>
    </main>
  );
}
