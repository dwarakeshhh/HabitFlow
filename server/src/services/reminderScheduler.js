import Habit from "../models/Habit.js";
import { sendPush } from "./push.js";

// Get the current date/time in the habit's own timezone.
function localParts(date, timeZone) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23"
  }).formatToParts(date);
  const value = Object.fromEntries(parts.map(p => [p.type, p.value]));
  return { date: `${value.year}-${value.month}-${value.day}`, time: `${value.hour}:${value.minute}` };
}

export function startReminderScheduler(Subscription) {
  let running = false;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      const now = new Date();
      const habits = await Habit.find({});
      const subscriptions = await Subscription.find({});
      for (const habit of habits) {
        const { date, time } = localParts(now, habit.timeZone || "Asia/Kolkata");
        if (time < habit.reminderTime) continue;
        if (habit.completedDates.includes(date) || habit.notifiedDates.includes(date)) continue;

        const payload = {
          title: "HabitFlow reminder",
          body: `You haven't completed "${habit.name}" yet. Complete it now!`,
          habitId: String(habit._id),
          date,
          url: "/"
        };

        if (subscriptions.length === 0) continue;
        let delivered = false;
        for (const sub of subscriptions) {
          try {
            await sendPush(sub.subscription, payload);
            delivered = true;
          } catch (error) {
            // 404/410 means the browser subscription has expired.
            if ([404, 410].includes(error.statusCode)) await Subscription.deleteOne({ _id: sub._id });
            else console.error("Push delivery failed:", error.message);
          }
        }
        if (delivered) {
          habit.notifiedDates.push(date);
          await habit.save();
        }
      }
    } catch (error) {
      console.error("Reminder scheduler error:", error.message);
    } finally {
      running = false;
    }
  };
  tick();
  setInterval(tick, 30_000);
}
