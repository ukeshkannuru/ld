import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { auth } from "../services/auth";
import { useAuth } from "../context/AuthContext";

export default function Auth({ register = false }) {
    const navigate = useNavigate();
    const { login } = useAuth();

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        confirmPassword: "",
        role: "customer"
    });

    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");
    const [loading, setLoading] = useState(false);

    function change(e) {
        setForm({
            ...form,
            [e.target.name]: e.target.value
        });

        // Remove old error as soon as user starts correcting the form
        if (error) {
            setError("");
        }
    }

    async function submit(e) {
        e.preventDefault();

        setError("");
        setSuccess("");

        // Registration validation
        if (register) {
            if (!form.name.trim()) {
                setError("Please enter your name.");
                return;
            }

            if (!form.email.trim()) {
                setError("Please enter your email.");
                return;
            }

            if (!form.password) {
                setError("Please enter a password.");
                return;
            }

            if (form.password.length < 6) {
                setError(
                    "Password must be at least 6 characters."
                );
                return;
            }

            if (form.password !== form.confirmPassword) {
                setError("Passwords do not match.");
                return;
            }
        } else {
            // Login validation
            if (!form.email.trim()) {
                setError("Please enter your email.");
                return;
            }

            if (!form.password) {
                setError("Please enter your password.");
                return;
            }
        }

        setLoading(true);

        try {
            let result;

            if (register) {
                result = await auth.register({
                    name: form.name.trim(),
                    email: form.email.trim().toLowerCase(),
                    password: form.password,
                    role: form.role
                });

                setSuccess(
                    "Registration successful. Logging you in..."
                );
            } else {
                result = await auth.login({
                    email: form.email.trim().toLowerCase(),
                    password: form.password
                });
            }

            login(result);

            navigate("/dashboard");

        } catch (err) {
            console.error("Authentication error:", err);

            const message =
                err.response?.data?.message ||
                "Something went wrong. Please try again.";

            setError(message);

        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="auth">

            <div className="auth-card">

                <span className="eyebrow">
                    LOAD TRANSPORTER
                </span>

                <h1>
                    {register ? "Create Account" : "Login"}
                </h1>

                <p className="auth-subtitle">
                    {register
                        ? "Register to book and manage your transportation."
                        : "Login to continue to your account."
                    }
                </p>


                {/* ERROR MESSAGE */}

                {error && (
                    <div
                        className="auth-error"
                        role="alert"
                    >
                        <span className="auth-error-icon">
                            !
                        </span>

                        <div>
                            <strong>
                                {error.includes("does not exist")
                                    ? "Account not found"
                                    : error.includes("Invalid email")
                                        ? "Login failed"
                                        : "Error"
                                }
                            </strong>

                            <p>{error}</p>

                            {!register &&
                                error.includes("does not exist") && (
                                    <Link to="/register">
                                        Create an account
                                    </Link>
                                )
                            }
                        </div>
                    </div>
                )}


                {/* SUCCESS MESSAGE */}

                {success && (
                    <div
                        className="auth-success"
                        role="status"
                    >
                        ✓ {success}
                    </div>
                )}


                <form onSubmit={submit}>

                    {register && (
                        <>
                            <label>
                                Full Name
                            </label>

                            <input
                                type="text"
                                name="name"
                                placeholder="Enter your name"
                                value={form.name}
                                onChange={change}
                                disabled={loading}
                            />


                            <label>
                                Account Type
                            </label>

                            <select
                                name="role"
                                value={form.role}
                                onChange={change}
                                disabled={loading}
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


                    <label>
                        Email
                    </label>

                    <input
                        type="email"
                        name="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={change}
                        disabled={loading}
                        autoComplete="email"
                    />


                    <label>
                        Password
                    </label>

                    <input
                        type="password"
                        name="password"
                        placeholder="Enter password"
                        value={form.password}
                        onChange={change}
                        disabled={loading}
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
                                name="confirmPassword"
                                placeholder="Confirm password"
                                value={form.confirmPassword}
                                onChange={change}
                                disabled={loading}
                                autoComplete="new-password"
                            />
                        </>
                    )}


                    {/* LOGIN / REGISTER BUTTON */}

                    <button
                        type="submit"
                        className="btn primary full"
                        disabled={loading}
                    >
                        {loading
                            ? "Please wait..."
                            : register
                                ? "Create Account"
                                : "Login"
                        }
                    </button>

                </form>


                {/* SWITCH LOGIN / REGISTER */}

                <div className="auth-switch">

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

                </div>

            </div>

        </main>
    );
}