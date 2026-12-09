import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import habitsRouter from "./routes/habits.js";
import insightsRouter from "./routes/insights.js";
import { getPublicKey, pushReady } from "./services/push.js";
import { startReminderScheduler } from "./services/reminderScheduler.js";

const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
app.use(express.json());

const subscriptionSchema = new mongoose.Schema({
  subscription: { type: Object, required: true },
  endpoint: { type: String, required: true, unique: true }
});
const Subscription = mongoose.model("Subscription", subscriptionSchema);

app.get("/api/health", (_req, res) => res.json({ status: "ok", pushReady }));
app.get("/api/push/public-key", (_req, res) => res.json({ publicKey: getPublicKey(), pushReady }));
app.post("/api/push/subscribe", async (req, res) => {
  const subscription = req.body;
  if (!subscription?.endpoint) return res.status(400).json({ message: "Invalid subscription." });
  await Subscription.findOneAndUpdate(
    { endpoint: subscription.endpoint },
    { endpoint: subscription.endpoint, subscription },
    { upsert: true, new: true }
  );
  res.status(201).json({ message: "Push subscription saved." });
});
app.use("/api/habits", habitsRouter);
app.use("/api/insights", insightsRouter);

const port = process.env.PORT || 5000;
try {
  await mongoose.connect(process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/habitflow");
  console.log("MongoDB connected");
  startReminderScheduler(Subscription);
  app.listen(port, () => console.log(`HabitFlow API running at http://localhost:${port}`));
} catch (error) {
  console.error("Could not start server:", error.message);
  process.exit(1);
}
