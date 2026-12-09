import mongoose from "mongoose";

const habitSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  description: { type: String, default: "", maxlength: 240 },
  targetTime: { type: String, required: true },   // HH:mm in the user's timezone
  reminderTime: { type: String, required: true }, // HH:mm in the user's timezone
  timeZone: { type: String, default: "Asia/Kolkata" },
  category: { type: String, enum: ["Health", "Learning", "Fitness", "Mindfulness", "Personal", "Work"], default: "Personal" },
  priority: { type: String, enum: ["Low", "Medium", "High"], default: "Medium" },
  frequency: { type: String, enum: ["Daily", "Weekdays", "Weekends", "Custom"], default: "Daily" },
  daysOfWeek: { type: [Number], default: [0,1,2,3,4,5,6] },
  goalMinutes: { type: Number, default: 10, min: 1, max: 1440 },
  completedDates: { type: [String], default: [] }, // YYYY-MM-DD in user's timezone
  notifiedDates: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("Habit", habitSchema);
