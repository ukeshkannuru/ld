import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { bookings } from "../services/booking";
import Map from "../components/Map";

const steps = {
  ACCEPTED: ["DRIVER_ON_THE_WAY", "Head to pickup"],
  DRIVER_ON_THE_WAY: ["ARRIVED_PICKUP", "Mark arrived at pickup"],
  ARRIVED_PICKUP: ["LOAD_PICKED_UP", "Mark load picked up"],
  LOAD_PICKED_UP: ["IN_TRANSIT", "Start trip"],
  IN_TRANSIT: ["ARRIVED_DESTINATION", "Mark arrived at destination"],
  ARRIVED_DESTINATION: ["DELIVERED", "Confirm delivery"]
};
const stages = [...Object.keys(steps), "DELIVERED"];

export default function TripDetails() {
  const { id } = useParams();
  const [trip, setTrip] = useState(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    setTrip(null);
    setCode("");
    setMessage("");
    bookings.get(id).then(data => { if (active) setTrip(data); })
      .catch(e => { if (active) setMessage(e.response?.data?.message || "Unable to load trip."); });
    return () => { active = false; };
  }, [id]);

  async function update(e) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      setTrip(await bookings.status(id, steps[trip.status][0], code || undefined));
      setCode("");
    } catch (e) {
      setMessage(e.response?.data?.message || "Unable to update the trip.");
    } finally { setBusy(false); }
  }

  function shareLocation() {
    if (!navigator.geolocation) return setMessage("Geolocation is not supported.");
    navigator.geolocation.getCurrentPosition(async position => {
      try {
        const currentLocation = await bookings.location(id, {
          latitude: position.coords.latitude, longitude: position.coords.longitude
        });
        setTrip(t => ({ ...t, currentLocation }));
        setMessage("Location shared.");
      } catch (e) { setMessage(e.response?.data?.message || "Unable to share location."); }
    }, () => setMessage("Allow location access to share your position."));
  }

  if (!trip) return <main className="section">{message || "Loading trip…"}</main>;
  const atDestination = trip.status === "ARRIVED_DESTINATION";
  const step = steps[trip.status];
  return <main className="section">
    <h1>Trip Details</h1>
    <div className="two"><div>
      <div className="card">
        <div className="row"><h2>Status</h2><span className="badge">{trip.status.replaceAll("_", " ")}</span></div>
        <p>Pickup · {trip.pickupLocation.address}</p><p>Drop · {trip.dropLocation.address}</p>
        <div className="mini">
          <div>Load<b>{trip.loadType}</b></div><div>Weight<b>{trip.weight} kg</b></div>
          <div>Vehicle<b>{trip.truckType}</b></div><div>Distance<b>{trip.distanceKm} km</b></div>
        </div>
      </div>
      <div className="card"><h2>Trip Actions</h2>
        {step && <form onSubmit={update}>
          {atDestination && <>
            <label htmlFor="delivery-code">Recipient’s six-digit delivery code</label>
            <p>Ask for the code after handing over the goods.</p>
            <input id="delivery-code" inputMode="numeric" autoComplete="one-time-code"
              pattern="[0-9]{6}" maxLength={6} required value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ""))} />
          </>}
          <button className="btn primary full" disabled={busy || (atDestination && code.length !== 6)}>
            {busy ? "Updating…" : step[1]}
          </button>
        </form>}
        {trip.status === "DELIVERED" && <p className="success">
          {trip.deliveryVerifiedBy ? "Recipient code verified. " : ""}Delivered
          {trip.completedAt && <> on {new Date(trip.completedAt).toLocaleString("en-IN")}</>}.
        </p>}
        <button className="btn secondary full" onClick={shareLocation}>Share current location</button>
        {message && <p role="status">{message}</p>}
      </div>
    </div><div className="card map"><h2>Route Map</h2>
      <Map pickup={trip.pickupLocation} drop={trip.dropLocation} driver={trip.currentLocation} />
    </div></div>
    <div className="card"><h2>Trip Progress</h2><div className="progress">
      {stages.map((stage, i) => <div className={i <= stages.indexOf(trip.status) ? "done" : ""} key={stage}>
        {stage.replaceAll("_", " ")}
      </div>)}
    </div></div>
  </main>;
}
