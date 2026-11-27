import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, HashRouter } from "react-router-dom";
import App from "./App";
import { AuthProvider } from "./context/AuthContext";
import "./style.css";

const Router = import.meta.env.MODE === "github-pages" ? HashRouter : BrowserRouter;
createRoot(document.getElementById("root")).render(
  <Router><AuthProvider><App /></AuthProvider></Router>
);
