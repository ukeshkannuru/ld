import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../services/auth";
import { useAuth } from "../context/AuthContext";


export default function Auth({ register = false }) {

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "customer"
    });

    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const { login } = useAuth();
    const navigate = useNavigate();


    const updateField = (field, value) => {
        setForm((previous) => ({
            ...previous,
            [field]: value
        }));
    };


    async function handleSubmit(event) {

        event.preventDefault();

        setMessage("");


        if (register) {

            if (!form.name.trim()) {
                setMessage("Please enter your name.");
                return;
            }

            if (!form.email.trim()) {
                setMessage("Please enter your email.");
                return;
            }

            if (!form.password) {
                setMessage("Please enter a password.");
                return;
            }

            if (form.password.length < 6) {
                setMessage("Password must be at least 6 characters.");
                return;
            }

            if (form.password !== form.confirmPassword) {
                setMessage("Passwords do not match.");
                return;
            }
        }


        try {

            setBusy(true);


            let data;


            if (register) {

                data = await auth.register({
                    name: form.name,
                    email: form.email,
                    password: form.password,
                    role: form.role
                });

            } else {

                data = await auth.login({
                    email: form.email,
                    password: form.password
                });

            }


            login(data);

            navigate("/dashboard");


        } catch (error) {

            setMessage(
                error.response?.data?.message ||
                "Something went wrong. Please try again."
            );

        } finally {

            setBusy(false);

        }
    }


    return (
        <main className="auth">

            <div className="auth-card">

                <span className="eyebrow">
                    LOAD TRANSPORTER
                </span>


                <h1>
                    {register
                        ? "Create account"
                        : "Login"}
                </h1>


                <form onSubmit={handleSubmit}>

                    {register && (
                        <>
                            <label>Name</label>

                            <input
                                type="text"
                                value={form.name}
                                onChange={(event) =>
                                    updateField(
                                        "name",
                                        event.target.value
                                    )
                                }
                                placeholder="Your name"
                            />


                            <label>Account type</label>

                            <select
                                value={form.role}
                                onChange={(event) =>
                                    updateField(
                                        "role",
                                        event.target.value
                                    )
                                }
                            >
                                <option value="customer">
                                    Customer
                                </option>

                                <option value="driver">
                                    Driver
                                </option>
                            </select>
                        </>
                    )}


                    <label>Email</label>

                    <input
                        type="email"
                        value={form.email}
                        onChange={(event) =>
                            updateField(
                                "email",
                                event.target.value
                            )
                        }
                        placeholder="you@example.com"
                        autoComplete="email"
                    />


                    <label>Password</label>

                    <input
                        type="password"
                        value={form.password}
                        onChange={(event) =>
                            updateField(
                                "password",
                                event.target.value
                            )
                        }
                        placeholder="Enter password"
                        autoComplete={
                            register
                                ? "new-password"
                                : "current-password"
                        }
                    />


                    {register && (
                        <>
                            <label>
                                Confirm Password
                            </label>

                            <input
                                type="password"
                                value={form.confirmPassword}
                                onChange={(event) =>
                                    updateField(
                                        "confirmPassword",
                                        event.target.value
                                    )
                                }
                                placeholder="Confirm password"
                                autoComplete="new-password"
                            />
                        </>
                    )}


                    <button
                        type="submit"
                        className="btn primary full"
                        disabled={
                            busy ||
                            !form.email ||
                            !form.password
                        }
                    >
                        {busy
                            ? register
                                ? "Creating account..."
                                : "Logging in..."
                            : register
                                ? "Create Account"
                                : "Login"}
                    </button>

                </form>


                {message && (
                    <div className="notice">
                        {message}
                    </div>
                )}


                <p>
                    {register ? (
                        <>
                            Already have an account?{" "}
                            <Link to="/login">
                                Login
                            </Link>
                        </>
                    ) : (
                        <>
                            New user?{" "}
                            <Link to="/register">
                                Register
                            </Link>
                        </>
                    )}
                </p>

            </div>

        </main>
    );
}