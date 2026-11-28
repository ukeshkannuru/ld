import { fileURLToPath } from "node:url";
import "dotenv/config";
import express from "express";
import cors from "cors";
import http from "http";
import { Server } from "socket.io";

import { connectDB } from "./config/db.js";
import auth from "./routes/auth.js";
import booking from "./routes/booking.js";
import driver from "./routes/driver.js";
import admin from "./routes/admin.js";

const clientOrigins = [
  process.env.CLIENT_URL || "http://localhost:5173",
  ...(process.env.PAGES_CLIENT_ORIGINS || "").split(",").map(origin => origin.trim()).filter(Boolean)
];
const app = express();

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: clientOrigins,
        credentials: true
    }
});

app.set("io", io);

app.use(
    cors({
        origin: clientOrigins,
        credentials: true
    })
);

app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (q, s) => s.json({ ok: true }));

app.use("/api/auth", auth);
app.use("/api/bookings", booking);
app.use("/api/drivers", driver);
app.use("/api/admin", admin);

if (process.env.SERVE_CLIENT === "true") {
  const dist = fileURLToPath(new URL("../client/dist/", import.meta.url));
  app.use(express.static(dist));
  app.get(/^(?!\/api(?:\/|$)|\/assets\/|\/socket\.io\/).*/, (req, res, next) => {
    if (!req.accepts("html")) return next();
    res.sendFile("index.html", { root: dist });
  });
}
io.on("connection", s =>
    s.on("join-booking", id => id && s.join(`booking:${id}`))
);

app.use((e, q, s, n) => {
    console.error(e);
    s.status(e.status || 500).json({
        message: e.message || "Internal server error."
    });
});

connectDB().then(() => {
    server.listen(
        +(process.env.PORT || 5000),
        "0.0.0.0",
        () => console.log(`API running on port ${process.env.PORT || 5000}`)
    );
});
