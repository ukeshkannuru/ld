import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { bookings } from "../services/booking";

export default function AvailableLoads() {
    const [loads, setLoads] = useState([]);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    useEffect(() => {
        let mounted = true;

        async function load() {
            try {
                const data = await bookings.available();

                if (mounted) {
                    setLoads(data);
                }
            } catch (error) {
                console.error("Unable to load available loads:", error);
            } finally {
                if (mounted) {
                    setLoading(false);
                }
            }
        }

        load();

        return () => {
            mounted = false;
        };
    }, []);

    async function accept(id) {
        try {
            const booking = await bookings.accept(id);

            navigate(`/driver/trips/${booking._id}`);
        } catch (error) {
            alert(
                error.response?.data?.message ||
                "Unable to accept load."
            );
        }
    }

    if (loading) {
        return (
            <main className="section">
                <div className="loading-card">
                    Loading available loads...
                </div>
            </main>
        );
    }

    return (
        <main className="section">

            <div className="row">
                <div>
                    <span className="eyebrow">
                        DRIVER DASHBOARD
                    </span>

                    <h1>Available Loads</h1>
                </div>

                <span className="badge">
                    {loads.length} Available
                </span>
            </div>

            <br />

            {loads.length === 0 ? (
                <div className="card center">
                    <div>
                        <h2>No loads available</h2>

                        <p>
                            There are currently no loads waiting
                            for an approved driver.
                        </p>
                    </div>
                </div>
            ) : (
                <div className="list">

                    {loads.map((booking) => (

                        <div
                            className="list-card"
                            key={booking._id}
                        >

                            <div>

                                <b>
                                    {booking.loadType}
                                </b>

                                <span>
                                    📍{" "}
                                    {booking.pickupLocation?.address ||
                                        "Pickup location"}
                                </span>

                                <span>
                                    🏁{" "}
                                    {booking.dropLocation?.address ||
                                        "Drop location"}
                                </span>

                                <span>
                                    ⚖️{" "}
                                    {Number(booking.weight || 0).toFixed(2)}
                                    {" "}tonnes
                                    {" · "}
                                    🚚 {booking.truckType}
                                </span>

                                {booking.distanceKm && (
                                    <span>
                                        🛣️{" "}
                                        {Number(
                                            booking.distanceKm
                                        ).toFixed(1)}
                                        {" "}km
                                    </span>
                                )}

                            </div>


                            <div>

                                <b>
                                    ₹{booking.finalFare || 0}
                                </b>

                                <button
                                    className="btn primary"
                                    onClick={() =>
                                        accept(booking._id)
                                    }
                                >
                                    Accept Load
                                </button>

                            </div>

                        </div>

                    ))}

                </div>
            )}

        </main>
    );
}