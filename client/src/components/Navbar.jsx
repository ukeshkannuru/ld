import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();

  function doLogout() {
    logout();
    setOpen(false);
    nav("/login");
  }

  return (
    <header className="site-header">
      <div className="nav">
        <Link className="brand" to="/">
          <span className="brand-icon">▰</span>
          <span>Load Transporter</span>
        </Link>

        <nav className="main-nav">
          <Link to="/">Home</Link>
          <Link to="/#about" className="desktop-only">About</Link>
          <Link to="/#contact" className="desktop-only">Contact</Link>
          {user && <Link to="/dashboard">Dashboard</Link>}

          {user ? (
            <div className="account-wrap">
              <button className="account-button" onClick={() => setOpen((v) => !v)}>
                <span className="account-icon">◯</span>
                <span className="account-text"><strong>{user.name || "Account"}</strong><small>{user.role || "Customer"}</small></span>
                <span className="account-chevron">⌄</span>
              </button>
              {open && (
                <div className="account-menu">
                  <Link to="/account" onClick={() => setOpen(false)}>My Account</Link>
                  {user.role === "customer" && <Link to="/customer/bookings" onClick={() => setOpen(false)}>My Bookings</Link>}
                  {user.role === "driver" && <Link to="/driver/profile" onClick={() => setOpen(false)}>Driver &amp; Vehicle</Link>}
                  {user.role === "admin" && <Link to="/admin" onClick={() => setOpen(false)}>Admin Panel</Link>}
                  <button onClick={doLogout}>Logout</button>
                </div>
              )}
            </div>
          ) : (
            <Link className="login-link" to="/login">Login</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
