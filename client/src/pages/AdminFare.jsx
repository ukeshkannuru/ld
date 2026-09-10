import React, { useEffect, useState } from "react";
import { admin } from "../services/admin";

const types = [
    "Mini Truck",
    "Tata 407",
    "Pickup",
    "6-Wheeler",
    "10-Wheeler",
    "Container"
];

const fallback = {
    "Mini Truck": {
        base: 800,
        baseKm: 10,
        perKm: 22,
        perKg: 0.75,
        vehicle: 100,
        mileage: 13
    },

    "Tata 407": {
        base: 1100,
        baseKm: 10,
        perKm: 27,
        perKg: 0.90,
        vehicle: 175,
        mileage: 8
    },

    "Pickup": {
        base: 900,
        baseKm: 10,
        perKm: 25,
        perKg: 0.70,
        vehicle: 100,
        mileage: 11
    },

    "6-Wheeler": {
        base: 1500,
        baseKm: 10,
        perKm: 32,
        perKg: 0.80,
        vehicle: 300,
        mileage: 7
    },

    "10-Wheeler": {
        base: 2200,
        baseKm: 10,
        perKm: 40,
        perKg: 0.85,
        vehicle: 450,
        mileage: 5
    },

    "Container": {
        base: 3000,
        baseKm: 10,
        perKm: 50,
        perKg: 0.90,
        vehicle: 650,
        mileage: 4
    }
};

export default function AdminFare() {

    const [d, setD] = useState({
        rates: fallback,
        platformRate: 2,
        gstRate: 5
    });

    const [msg, setMsg] = useState("");


    useEffect(() => {

        admin.fare()
            .then((data) => {

                setD({
                    ...data,

                    rates: {
                        ...fallback,
                        ...(data.rates || {})
                    }
                });

            })
            .catch(() => {

                setD({
                    rates: fallback,
                    platformRate: 2,
                    gstRate: 5
                });

            });

    }, []);


    const change = (type, key, value) => {

        setD((q) => ({

            ...q,

            rates: {

                ...q.rates,

                [type]: {
                    ...fallback[type],
                    ...(q.rates?.[type] || {}),
                    [key]: Number(value)
                }

            }

        }));

    };


    async function save() {

        try {

            await admin.setFare(d);

            setMsg("Fare settings saved successfully.");

        } catch (e) {

            setMsg(
                e.response?.data?.message ||
                "Save failed."
            );

        }

    }


    return (

        <main className="section">

            <h1>Fare Settings</h1>

            <div className="card">

                <p className="notice">
                    Base fare covers the first 10 km.
                    Extra distance, load weight, vehicle type,
                    platform fee and GST are added transparently.
                </p>


                {types.map((type) => (

                    <div
                        className="rates fare-rate-row"
                        key={type}
                    >

                        <b>{type}</b>


                        <label>
                            Base Fare (₹)

                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={
                                    d.rates?.[type]?.base ??
                                    fallback[type].base
                                }
                                onChange={(e) =>
                                    change(
                                        type,
                                        "base",
                                        e.target.value
                                    )
                                }
                            />
                        </label>


                        <label>
                            Base km

                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={
                                    d.rates?.[type]?.baseKm ??
                                    fallback[type].baseKm
                                }
                                onChange={(e) =>
                                    change(
                                        type,
                                        "baseKm",
                                        e.target.value
                                    )
                                }
                            />
                        </label>


                        <label>
                            Extra ₹/km

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={
                                    d.rates?.[type]?.perKm ??
                                    fallback[type].perKm
                                }
                                onChange={(e) =>
                                    change(
                                        type,
                                        "perKm",
                                        e.target.value
                                    )
                                }
                            />
                        </label>


                        <label>
                            Weight ₹/kg

                            <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={
                                    d.rates?.[type]?.perKg ??
                                    fallback[type].perKg
                                }
                                onChange={(e) =>
                                    change(
                                        type,
                                        "perKg",
                                        e.target.value
                                    )
                                }
                            />
                        </label>


                        <label>
                            Vehicle Charge (₹)

                            <input
                                type="number"
                                min="0"
                                step="1"
                                value={
                                    d.rates?.[type]?.vehicle ??
                                    fallback[type].vehicle
                                }
                                onChange={(e) =>
                                    change(
                                        type,
                                        "vehicle",
                                        e.target.value
                                    )
                                }
                            />
                        </label>


                        <label>
                            Mileage (km/L)

                            <input
                                type="number"
                                min="0"
                                step="0.1"
                                value={
                                    d.rates?.[type]?.mileage ??
                                    fallback[type].mileage
                                }
                                onChange={(e) =>
                                    change(
                                        type,
                                        "mileage",
                                        e.target.value
                                    )
                                }
                            />
                        </label>

                    </div>

                ))}


                <div className="form-grid">

                    <div>

                        <label>
                            Platform fee (%)
                        </label>

                        <input
                            type="number"
                            min="0"
                            step="0.1"
                            value={d.platformRate}
                            onChange={(e) =>
                                setD({
                                    ...d,
                                    platformRate:
                                        Number(e.target.value)
                                })
                            }
                        />

                    </div>


                    <div>

                        <label>
                            GST (%)
                        </label>

                        <input
                            type="number"
                            min="0"
                            step="0.1"
                            value={d.gstRate}
                            onChange={(e) =>
                                setD({
                                    ...d,
                                    gstRate:
                                        Number(e.target.value)
                                })
                            }
                        />

                    </div>

                </div>


                <button
                    className="btn primary"
                    onClick={save}
                >
                    Save Fare Settings
                </button>


                {msg && (
                    <div className="notice">
                        {msg}
                    </div>
                )}

            </div>

        </main>

    );

}