import express from "express";
import Habit from "../models/Habit.js";

const router = express.Router();
const validTime = value => /^([01]\d|2[0-3]):[0-5]\d$/.test(value || "");

function dateInZone(timeZone = "Asia/Kolkata") {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
}

function calculateStreak(completedDates, today) {
  const completed = new Set(completedDates);
  // During today, yesterday's run remains active until the day ends.
  const anchor = completed.has(today) ? today : shiftDate(today, -1);
  let streak = 0;
  let cursor = anchor;
  while (completed.has(cursor)) {
    streak++;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

function shiftDate(date, amount) {
  const [y, m, d] = date.split("-").map(Number);
  const value = new Date(Date.UTC(y, m - 1, d + amount));
  return value.toISOString().slice(0, 10);
}

function serialize(habit) {
  const h = habit.toObject();
  const today = dateInZone(h.timeZone);
  return { ...h, today, completedToday: h.completedDates.includes(today),
    streak: calculateStreak(h.completedDates, today) };
}

router.get("/", async (_req, res) => {
  const habits = await Habit.find({}).sort({ createdAt: -1 });
  res.json(habits.map(serialize));
});

router.post("/", async (req, res) => {
  const { name, targetTime, reminderTime, description = "", timeZone = "Asia/Kolkata", category = "Personal", priority = "Medium", frequency = "Daily", daysOfWeek = [0,1,2,3,4,5,6], goalMinutes = 10 } = req.body;
  if (!name?.trim() || !validTime(targetTime) || !validTime(reminderTime)) {
    return res.status(400).json({ message: "Enter a habit name and valid target/reminder times." });
  }
  if (reminderTime < targetTime) {
    return res.status(400).json({ message: "Reminder time must be at or after the habit time." });
  }
  const habit = await Habit.create({ name: name.trim(), description, targetTime, reminderTime, timeZone, category, priority, frequency, daysOfWeek, goalMinutes });
  res.status(201).json(serialize(habit));
});

router.patch("/:id", async (req, res) => {
  const allowed = ["name", "description", "targetTime", "reminderTime", "category", "priority", "frequency", "daysOfWeek", "goalMinutes"];
  const updates = Object.fromEntries(Object.entries(req.body).filter(([key]) => allowed.includes(key)));
  if (updates.targetTime && !validTime(updates.targetTime)) return res.status(400).json({ message: "Invalid target time." });
  if (updates.reminderTime && !validTime(updates.reminderTime)) return res.status(400).json({ message: "Invalid reminder time." });
  const habit = await Habit.findByIdAndUpdate(req.params.id, updates, { new: true, runValidators: true });
  if (!habit) return res.status(404).json({ message: "Habit not found." });
  res.json(serialize(habit));
});

router.post("/:id/complete", async (req, res) => {
  const habit = await Habit.findById(req.params.id);
  if (!habit) return res.status(404).json({ message: "Habit not found." });
  const date = req.body.date || dateInZone(habit.timeZone);
  if (!habit.completedDates.includes(date)) habit.completedDates.push(date);
  await habit.save();
  res.json(serialize(habit));
});

router.delete("/:id", async (req, res) => {
  const habit = await Habit.findByIdAndDelete(req.params.id);
  if (!habit) return res.status(404).json({ message: "Habit not found." });
  res.json({ message: "Habit deleted." });
});

export default router;
