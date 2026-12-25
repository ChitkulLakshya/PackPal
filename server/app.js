const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");

const authRoutes = require("./routes/authRoutes");
const tripRoutes = require("./routes/tripRoutes");
const travelRoutes = require("./routes/travelRoutes");

const DEFAULT_ORIGINS = [
  "http://localhost:8080",
  "http://localhost:3000",
  "http://localhost:5173",
  "http://127.0.0.1:5173",
  "http://127.0.0.1:8080",
  "https://pack-pal-zeta.vercel.app",
];

// Extra origins (preview deployments, custom domains) as a comma-separated list.
const extraOrigins = (process.env.CORS_ORIGINS || "")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

const app = express();

// Hosting platforms put exactly one proxy in front of us. Without this every
// visitor shares one IP address and therefore one rate-limit bucket.
app.set("trust proxy", 1);
app.disable("x-powered-by");

app.use(helmet());
app.use(
  cors({
    origin: [...DEFAULT_ORIGINS, ...extraOrigins],
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

app.get("/", (req, res) => {
  res.send("PackPal Backend is Running Successfully 🚀");
});

app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({ status: connected ? "ok" : "degraded", database: connected });
});

app.use("/api/auth", authRoutes);
app.use("/api/trips", tripRoutes);
app.use("/api", travelRoutes);

app.use((req, res) => {
  res.status(404).json({ message: "Not found" });
});

// Every route forwards its errors here, so internal details are logged but never sent out.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON" });
  }
  if (err.type === "entity.too.large") {
    return res.status(413).json({ message: "Request is too large" });
  }
  if (err instanceof mongoose.Error.ValidationError || err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: "Some of the submitted data is not valid" });
  }
  console.error(`❌ ${req.method} ${req.path}:`, err);
  return res.status(500).json({ message: "Something went wrong on our side. Please try again." });
});

module.exports = app;
