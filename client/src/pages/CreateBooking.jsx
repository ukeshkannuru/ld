import React, { useEffect, useState } from "react";
import {
    MapContainer,
    TileLayer,
    Marker,
    Popup,
    Polyline,
    useMap,
    useMapEvents
} from "react-leaflet";

import L from "leaflet";
import "leaflet/dist/leaflet.css";

import { useNavigate } from "react-router-dom";
import { bookings } from "../services/booking";


// -----------------------------------------------------
// Leaflet marker icons
// -----------------------------------------------------

delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
    iconRetinaUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",

    iconUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",

    shadowUrl:
        "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png"
});


// -----------------------------------------------------
// Vehicle types
// -----------------------------------------------------

const trucks = [
    "Mini Truck",
    "Tata 407",
    "Pickup",
    "6-Wheeler",
    "10-Wheeler",
    "Container"
];


// -----------------------------------------------------
// Default map location
// India
// -----------------------------------------------------

const DEFAULT_CENTER = [20.5937, 78.9629];


// -----------------------------------------------------
// Initial form
// -----------------------------------------------------

const initialForm = {
    loadType: "General Goods",
    weight: 100,
    truckType: "Mini Truck",
    paymentMethod: "CASH",

    pickupAddress: "",
    pickupLat: null,
    pickupLng: null,

    dropAddress: "",
    dropLat: null,
    dropLng: null
};


// -----------------------------------------------------
// Reverse geocoding
// Coordinates -> Address
// -----------------------------------------------------

async function getAddressFromCoordinates(lat, lng) {

    const url =
        `https://nominatim.openstreetmap.org/reverse` +
        `?format=jsonv2` +
        `&lat=${lat}` +
        `&lon=${lng}` +
        `&zoom=18` +
        `&addressdetails=1`;

    const response = await fetch(url, {
        headers: {
            Accept: "application/json"
        }
    });

    if (!response.ok) {
        throw new Error("Unable to find address.");
    }

    const data = await response.json();

    return (
        data.display_name ||
        `${lat.toFixed(6)}, ${lng.toFixed(6)}`
    );
}


// -----------------------------------------------------
// Search location
// User presses Enter / Search button
// -----------------------------------------------------

async function searchLocation(query) {

    if (!query || query.trim().length < 3) {
        return [];
    }

    const url =
        `https://nominatim.openstreetmap.org/search` +
        `?format=jsonv2` +
        `&q=${encodeURIComponent(query)}` +
        `&limit=5` +
        `&countrycodes=in` +
        `&addressdetails=1`;

    const response = await fetch(url, {
        headers: {
            Accept: "application/json"
        }
    });

    if (!response.ok) {
        throw new Error("Location search failed.");
    }

    return response.json();
}


// -----------------------------------------------------
// Get actual road route
// -----------------------------------------------------

async function getRoute(
    pickupLat,
    pickupLng,
    dropLat,
    dropLng
) {

    const url =
        `https://router.project-osrm.org/route/v1/driving/` +
        `${pickupLng},${pickupLat};${dropLng},${dropLat}` +
        `?overview=full&geometries=geojson`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to calculate route.");
    }

    const data = await response.json();

    if (
        data.code !== "Ok" ||
        !data.routes ||
        !data.routes.length
    ) {
        throw new Error("No driving route found.");
    }

    const route = data.routes[0];

    return {
        distanceKm: route.distance / 1000,
        durationMinutes: route.duration / 60,
        geometry: route.geometry.coordinates.map(
            ([lng, lat]) => [lat, lng]
        )
    };
}


// -----------------------------------------------------
// Map click component
// -----------------------------------------------------

function MapClickHandler({
    selectionMode,
    onLocationSelected
}) {

    useMapEvents({

        click: async (event) => {

            if (!selectionMode) {
                return;
            }

            const lat = event.latlng.lat;
            const lng = event.latlng.lng;

            onLocationSelected(lat, lng);
        }

    });

    return null;
}


// -----------------------------------------------------
// Map center updater
// -----------------------------------------------------

function MapCenterUpdater({ position }) {

    const map = useMap();

    useEffect(() => {

        if (!position) {
            return;
        }

        map.setView(position, 15);

    }, [position, map]);

    return null;
}


// -----------------------------------------------------
// Booking Map
// -----------------------------------------------------

function BookingMap({
    pickup,
    drop,
    currentLocation,
    selectionMode,
    onLocationSelected,
    route
}) {

    const center =
        currentLocation ||
        pickup ||
        drop ||
        DEFAULT_CENTER;


    return (

        <div
            className="booking-map-wrapper"
            style={{
                width: "100%",
                height: "450px",
                borderRadius: "14px",
                overflow: "hidden",
                border: "1px solid #ddd",
                marginTop: "15px",
                marginBottom: "20px"
            }}
        >

            <MapContainer
                center={center}
                zoom={currentLocation ? 15 : 5}
                scrollWheelZoom={true}
                style={{
                    width: "100%",
                    height: "100%"
                }}
            >

                <TileLayer
                    attribution='&copy; OpenStreetMap contributors'
                    url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                    maxZoom={19}
                />


                <MapCenterUpdater
                    position={currentLocation}
                />


                <MapClickHandler
                    selectionMode={selectionMode}
                    onLocationSelected={onLocationSelected}
                />


                {currentLocation && (

                    <Marker
                        position={currentLocation}
                    >

                        <Popup>
                            📍 Your current location
                        </Popup>

                    </Marker>

                )}


                {pickup && (

                    <Marker
                        position={pickup}
                    >

                        <Popup>
                            <b>Pickup Location</b>
                        </Popup>

                    </Marker>

                )}


                {drop && (

                    <Marker
                        position={drop}
                    >

                        <Popup>
                            <b>Drop Location</b>
                        </Popup>

                    </Marker>

                )}


                {route && route.length > 0 && (

                    <Polyline
                        positions={route}
                        pathOptions={{
                            weight: 5
                        }}
                    />

                )}

            </MapContainer>

        </div>
    );
}


// -----------------------------------------------------
// Main component
// -----------------------------------------------------

export default function CreateBooking() {

    const [form, setForm] =
        useState(initialForm);

    const [selectionMode, setSelectionMode] =
        useState("pickup");

    const [currentLocation, setCurrentLocation] =
        useState(null);

    const [route, setRoute] =
        useState([]);

    const [distanceKm, setDistanceKm] =
        useState(null);

    const [durationMinutes, setDurationMinutes] =
        useState(null);

    const [fare, setFare] =
        useState(null);

    const [message, setMessage] =
        useState("");

    const [searchText, setSearchText] =
        useState("");

    const [searchResults, setSearchResults] =
        useState([]);

    const [searching, setSearching] =
        useState(false);

    const [calculating, setCalculating] =
        useState(false);

    const [locating, setLocating] =
        useState(false);

    const navigate = useNavigate();


    // -------------------------------------------------
    // Keep browser GPS updated
    // -------------------------------------------------

    useEffect(() => {

        if (!navigator.geolocation) {

            setMessage(
                "Your browser does not support GPS location."
            );

            return;
        }


        const watchId =
            navigator.geolocation.watchPosition(

                (position) => {

                    setCurrentLocation([
                        position.coords.latitude,
                        position.coords.longitude
                    ]);

                    setLocating(false);
                },

                (error) => {

                    console.log(
                        "GPS error:",
                        error.message
                    );

                    setLocating(false);
                },

                {
                    enableHighAccuracy: true,
                    maximumAge: 5000,
                    timeout: 10000
                }
            );


        return () => {

            navigator.geolocation.clearWatch(
                watchId
            );

        };

    }, []);


    // -------------------------------------------------
    // Update form
    // -------------------------------------------------

    function update(field, value) {

        setForm((previous) => ({
            ...previous,
            [field]: value
        }));

        setFare(null);
        setDistanceKm(null);
        setDurationMinutes(null);
        setRoute([]);
    }


    // -------------------------------------------------
    // Select map location
    // -------------------------------------------------

    async function selectMapLocation(
        lat,
        lng
    ) {

        try {

            setMessage(
                "Finding address..."
            );


            const address =
                await getAddressFromCoordinates(
                    lat,
                    lng
                );


            if (selectionMode === "pickup") {

                setForm((previous) => ({
                    ...previous,

                    pickupAddress: address,
                    pickupLat: lat,
                    pickupLng: lng
                }));

            } else {

                setForm((previous) => ({
                    ...previous,

                    dropAddress: address,
                    dropLat: lat,
                    dropLng: lng
                }));

            }


            setFare(null);
            setDistanceKm(null);
            setDurationMinutes(null);
            setRoute([]);

            setMessage(
                `${selectionMode === "pickup"
                    ? "Pickup"
                    : "Drop"} location selected.`
            );

        } catch (error) {

            setMessage(
                "Unable to get the address for this location."
            );

        }

    }


    // -------------------------------------------------
    // Use current GPS location
    // -------------------------------------------------

    async function useCurrentLocation() {

        if (!currentLocation) {

            setLocating(true);

            setMessage(
                "Waiting for your GPS location..."
            );

            return;
        }


        const [
            latitude,
            longitude
        ] = currentLocation;


        await selectMapLocation(
            latitude,
            longitude
        );

    }


    // -------------------------------------------------
    // Search location
    // -------------------------------------------------

    async function handleSearch(event) {

        event.preventDefault();

        if (!searchText.trim()) {
            return;
        }


        try {

            setSearching(true);
            setMessage("");

            const results =
                await searchLocation(
                    searchText
                );

            setSearchResults(results);

            if (!results.length) {

                setMessage(
                    "No locations found."
                );
            }

        } catch (error) {

            setMessage(
                "Unable to search for this location."
            );

        } finally {

            setSearching(false);
        }

    }


    // -------------------------------------------------
    // Select search result
    // -------------------------------------------------

    async function selectSearchResult(
        result
    ) {

        const lat = Number(result.lat);
        const lng = Number(result.lon);

        await selectMapLocation(
            lat,
            lng
        );

        setSearchText(
            result.display_name
        );

        setSearchResults([]);

    }


    // -------------------------------------------------
    // Calculate route + fare
    // -------------------------------------------------

    async function calculateFare() {

        setMessage("");
        setFare(null);


        if (
            form.pickupLat === null ||
            form.pickupLng === null
        ) {

            setMessage(
                "Please select a pickup location on the map."
            );

            return;
        }


        if (
            form.dropLat === null ||
            form.dropLng === null
        ) {

            setMessage(
                "Please select a drop location on the map."
            );

            return;
        }


        if (
            !form.weight ||
            Number(form.weight) <= 0
        ) {

            setMessage(
                "Please enter a valid cargo weight."
            );

            return;
        }


        try {

            setCalculating(true);


            // -----------------------------------------
            // Get actual driving route
            // -----------------------------------------

            const routeData =
                await getRoute(

                    form.pickupLat,
                    form.pickupLng,

                    form.dropLat,
                    form.dropLng

                );


            setDistanceKm(
                routeData.distanceKm
            );

            setDurationMinutes(
                routeData.durationMinutes
            );

            setRoute(
                routeData.geometry
            );


            // -----------------------------------------
            // Existing backend fare API
            // -----------------------------------------

            const fareResult =
                await bookings.fare({

                    distanceKm:
                        routeData.distanceKm,

                    weight:
                        Number(form.weight),

                    truckType:
                        form.truckType

                });


            setFare(fareResult);


            setMessage(
                "Route and fare calculated successfully."
            );

        } catch (error) {

            console.error(error);

            setMessage(
                error.response?.data?.message ||
                error.message ||
                "Unable to calculate route or fare."
            );

        } finally {

            setCalculating(false);
        }

    }


    // -------------------------------------------------
    // Confirm booking
    // -------------------------------------------------

    async function submitBooking(event) {

        event.preventDefault();

        setMessage("");


        if (
            form.pickupLat === null ||
            form.pickupLng === null
        ) {

            setMessage(
                "Please select a pickup location."
            );

            return;
        }


        if (
            form.dropLat === null ||
            form.dropLng === null
        ) {

            setMessage(
                "Please select a drop location."
            );

            return;
        }


        if (!fare) {

            setMessage(
                "Please calculate the fare first."
            );

            return;
        }


        try {

            const booking =
                await bookings.create({

                    loadType:
                        form.loadType,

                    weight:
                        Number(form.weight),

                    truckType:
                        form.truckType,

                    pickupLocation: {

                        address:
                            form.pickupAddress,

                        latitude:
                            Number(form.pickupLat),

                        longitude:
                            Number(form.pickupLng)

                    },

                    dropLocation: {

                        address:
                            form.dropAddress,

                        latitude:
                            Number(form.dropLat),

                        longitude:
                            Number(form.dropLng)

                    },

                    distanceKm:
                        distanceKm,

                    paymentMethod:
                        form.paymentMethod

                });


            navigate(
                `/customer/bookings/${booking._id}`
            );

        } catch (error) {

            console.error(error);

            setMessage(
                error.response?.data?.message ||
                "Unable to create booking."
            );

        }

    }


    // -------------------------------------------------
    // Render
    // -------------------------------------------------

    return (

        <main className="section">

            <h1>Book a Truck</h1>

            <form
                className="form"
                onSubmit={submitBooking}
            >

                {/* ----------------------------------- */}
                {/* Basic load information */}
                {/* ----------------------------------- */}

                <div className="form-grid">

                    <div>

                        <label>
                            Load Type
                        </label>

                        <input
                            value={form.loadType}
                            onChange={(event) =>
                                update(
                                    "loadType",
                                    event.target.value
                                )
                            }
                        />

                    </div>


                    <div>

                        <label>
                            Weight (kg)
                        </label>

                        <input
                            type="number"
                            min="1"
                            value={form.weight}
                            onChange={(event) =>
                                update(
                                    "weight",
                                    event.target.value
                                )
                            }
                        />

                    </div>


                    <div>

                        <label>
                            Vehicle
                        </label>

                        <select
                            value={form.truckType}
                            onChange={(event) =>
                                update(
                                    "truckType",
                                    event.target.value
                                )
                            }
                        >

                            {trucks.map((truck) => (

                                <option
                                    key={truck}
                                    value={truck}
                                >
                                    {truck}
                                </option>

                            ))}

                        </select>

                    </div>


                    <div>

                        <label>
                            Payment
                        </label>

                        <select
                            value={form.paymentMethod}
                            onChange={(event) =>
                                update(
                                    "paymentMethod",
                                    event.target.value
                                )
                            }
                        >

                            <option value="CASH">
                                CASH
                            </option>

                            <option value="ONLINE">
                                ONLINE
                            </option>

                        </select>

                    </div>

                </div>


                {/* ----------------------------------- */}
                {/* Location selection */}
                {/* ----------------------------------- */}

                <h2>
                    📍 Live Location Selection
                </h2>


                <div
                    style={{
                        display: "flex",
                        gap: "10px",
                        flexWrap: "wrap",
                        marginBottom: "15px"
                    }}
                >

                    <button
                        type="button"
                        className={
                            selectionMode === "pickup"
                                ? "btn primary"
                                : "btn secondary"
                        }
                        onClick={() =>
                            setSelectionMode(
                                "pickup"
                            )
                        }
                    >
                        📍 Set Pickup
                    </button>


                    <button
                        type="button"
                        className={
                            selectionMode === "drop"
                                ? "btn primary"
                                : "btn secondary"
                        }
                        onClick={() =>
                            setSelectionMode(
                                "drop"
                            )
                        }
                    >
                        🏁 Set Drop
                    </button>


                    <button
                        type="button"
                        className="btn secondary"
                        onClick={
                            useCurrentLocation
                        }
                        disabled={locating}
                    >
                        {locating
                            ? "Getting GPS..."
                            : "📡 Use My Current Location"}
                    </button>

                </div>


                <div
                    className="notice"
                    style={{
                        marginBottom: "12px"
                    }}
                >

                    Click on the map to set{" "}

                    <b>
                        {selectionMode === "pickup"
                            ? "Pickup"
                            : "Drop"}
                    </b>

                    {" "}location.

                </div>


                {/* ----------------------------------- */}
                {/* Search */}
                {/* ----------------------------------- */}

                <div
                    style={{
                        marginBottom: "10px"
                    }}
                >

                    <label>
                        Search a location
                    </label>

                    <div
                        style={{
                            display: "flex",
                            gap: "8px"
                        }}
                    >

                        <input
                            type="text"
                            value={searchText}
                            onChange={(event) =>
                                setSearchText(
                                    event.target.value
                                )
                            }
                            placeholder="Search city, area, road..."
                        />

                        <button
                            type="button"
                            className="btn secondary"
                            onClick={
                                handleSearch
                            }
                            disabled={searching}
                        >
                            {searching
                                ? "Searching..."
                                : "Search"}
                        </button>

                    </div>

                </div>


                {/* ----------------------------------- */}
                {/* Search results */}
                {/* ----------------------------------- */}

                {searchResults.length > 0 && (

                    <div
                        style={{
                            border:
                                "1px solid #ddd",
                            borderRadius: "8px",
                            marginBottom: "15px",
                            overflow: "hidden"
                        }}
                    >

                        {searchResults.map(
                            (result) => (

                                <button
                                    key={
                                        result.place_id
                                    }
                                    type="button"
                                    onClick={() =>
                                        selectSearchResult(
                                            result
                                        )
                                    }
                                    style={{
                                        width: "100%",
                                        display:
                                            "block",
                                        padding:
                                            "12px",
                                        border: "none",
                                        borderBottom:
                                            "1px solid #eee",
                                        background:
                                            "#fff",
                                        textAlign:
                                            "left",
                                        cursor:
                                            "pointer"
                                    }}
                                >

                                    📍{" "}
                                    {
                                        result.display_name
                                    }

                                </button>

                            )
                        )}

                    </div>

                )}


                {/* ----------------------------------- */}
                {/* Map */}
                {/* ----------------------------------- */}

                <BookingMap

                    pickup={
                        form.pickupLat !== null
                            ? [
                                form.pickupLat,
                                form.pickupLng
                            ]
                            : null
                    }

                    drop={
                        form.dropLat !== null
                            ? [
                                form.dropLat,
                                form.dropLng
                            ]
                            : null
                    }

                    currentLocation={
                        currentLocation
                    }

                    selectionMode={
                        selectionMode
                    }

                    onLocationSelected={
                        selectMapLocation
                    }

                    route={route}

                />


                {/* ----------------------------------- */}
                {/* Selected addresses */}
                {/* ----------------------------------- */}

                <div
                    className="notice"
                    style={{
                        marginBottom: "15px"
                    }}
                >

                    <p>
                        <b>📍 Pickup:</b>{" "}
                        {form.pickupAddress ||
                            "Not selected"}
                    </p>

                    <p>
                        <b>🏁 Drop:</b>{" "}
                        {form.dropAddress ||
                            "Not selected"}
                    </p>

                </div>


                {/* ----------------------------------- */}
                {/* Route information */}
                {/* ----------------------------------- */}

                {distanceKm !== null && (

                    <div
                        className="fare"
                        style={{
                            marginBottom: "15px"
                        }}
                    >

                        <div>

                            <span>
                                Road Distance
                            </span>

                            <b>
                                {distanceKm.toFixed(1)}
                                {" "}km
                            </b>

                        </div>


                        {durationMinutes !== null && (

                            <div>

                                <span>
                                    Estimated Driving Time
                                </span>

                                <b>

                                    {Math.floor(
                                        durationMinutes / 60
                                    ) > 0 &&
                                        `${Math.floor(
                                            durationMinutes / 60
                                        )}h `}

                                    {Math.round(
                                        durationMinutes % 60
                                    )} min

                                </b>

                            </div>

                        )}

                    </div>

                )}


                {/* ----------------------------------- */}
                {/* Calculate fare */}
                {/* ----------------------------------- */}

                <button
                    type="button"
                    className="btn secondary"
                    onClick={
                        calculateFare
                    }
                    disabled={calculating}
                >

                    {calculating
                        ? "Calculating Route & Fare..."
                        : "Calculate Fare"}

                </button>


                {/* ----------------------------------- */}
                {/* Fare */}
                {/* ----------------------------------- */}

                {fare && (

                    <div className="fare">

                        <div>

                            <span>
                                Base Fare
                            </span>

                            <b>
                                ₹{fare.baseFare}
                            </b>

                        </div>


                        <div>

                            <span>
                                Distance
                            </span>

                            <b>
                                ₹{fare.distanceCharge}
                            </b>

                        </div>


                        <div>

                            <span>
                                Weight
                            </span>

                            <b>
                                ₹{fare.weightCharge}
                            </b>

                        </div>


                        <div>

                            <span>
                                Vehicle
                            </span>

                            <b>
                                ₹{fare.vehicleCharge}
                            </b>

                        </div>


                        <div>

                            <span>
                                Platform Fee
                            </span>

                            <b>
                                ₹{fare.platformFee}
                            </b>

                        </div>


                        <div>

                            <span>
                                GST
                            </span>

                            <b>
                                ₹{fare.gst}
                            </b>

                        </div>


                        <div className="total">

                            <span>
                                Total
                            </span>

                            <b>
                                ₹{fare.total}
                            </b>

                        </div>

                    </div>

                )}


                {/* ----------------------------------- */}
                {/* Message */}
                {/* ----------------------------------- */}

                {message && (

                    <div className="notice">

                        {message}

                    </div>

                )}


                {/* ----------------------------------- */}
                {/* Confirm */}
                {/* ----------------------------------- */}

                <button
                    type="submit"
                    className="btn primary full"
                    disabled={!fare}
                >
                    Confirm Booking
                </button>

            </form>

        </main>

    );
}