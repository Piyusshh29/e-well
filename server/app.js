const path = require("path");
const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
require("dotenv").config();
const { apiLimiter } = require("./middleware/rateLimit");

const authRoutes = require("./routes/authRoutes");
const moodRoutes = require("./routes/moodRoutes");
const waterRoutes = require("./routes/waterRoutes");
const sleepRoutes = require("./routes/sleepRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const aiRoutes = require("./routes/aiRoutes");
const profileRoutes = require("./routes/profileRoutes");
const rpgRoutes = require("./routes/rpgRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const stressRoutes = require("./routes/stressRoutes");
const reminderRoutes = require("./routes/reminderRoutes");
const meditationRoutes = require("./routes/meditationRoutes");
const burnoutRoutes = require("./routes/burnoutRoutes");
const campusRoutes = require("./routes/campusRoutes");
const futureverseRoutes = require("./routes/futureverseRoutes");
const teacherRoutes = require("./routes/teacherRoutes");

const app = express();

const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173,http://127.0.0.1:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.set("trust proxy", 1);
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
}));
app.use(compression());
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use("/api", apiLimiter);

app.get("/", (req, res) => {
  res.send("Welcome to E-WELL Backend");
});

app.get("/api/health", async (req, res) => {
  try {
    const db = require("./config/db");
    await db.query("SELECT 1");
    res.json({ success: true, status: "ok" });
  } catch (error) {
    res.status(503).json({ success: false, status: "db_unavailable" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/mood", moodRoutes);
app.use("/api/water", waterRoutes);
app.use("/api/sleep", sleepRoutes);
app.use("/api/appointments", appointmentRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/profile", profileRoutes);
app.use("/api/rpg", rpgRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/stress", stressRoutes);
app.use("/api/reminders", reminderRoutes);
app.use("/api/meditation", meditationRoutes);
app.use("/api/burnout", burnoutRoutes);
app.use("/api/campus", campusRoutes);
app.use("/api/futureverse", futureverseRoutes);
app.use("/api/teacher", teacherRoutes);

app.use("/api", (req, res) => {
  res.status(404).json({
    success: false,
    message: "API route not found",
  });
});

if (process.env.NODE_ENV === "production") {
  const clientDist = path.resolve(__dirname, "../client/dist");
  app.use(express.static(clientDist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api")) return next();
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

module.exports = app;
