# HabitFlow – Smart Habit Reminder & Streak Tracker

A full-stack habit tracker built with React, Tailwind CSS, Node.js, Express, MongoDB and Web Push.

## Features
- Create habits with a target time and a separate reminder time.
- Mark a habit complete from the dashboard or the notification's **Completed** action.
- Each habit has an independent streak.
- If a habit is not completed by the end of its local day, only that habit's streak breaks.
- Browser push notifications are sent once per habit per day after its reminder time.
- The **OK** notification action dismisses the reminder without marking the habit complete.
- Responsive dashboard and weekly completion view.

## Requirements
- Node.js 18+
- MongoDB running locally or a MongoDB Atlas connection
- Chrome/Edge or another browser supporting Web Push actions for the full notification experience

## Setup
1. Open this folder in VS Code.
2. In the project root, run:
   ```bash
   npm install
   npm run install:all
   ```
3. Create `server/.env` by copying `server/.env.example`.
4. Set `MONGODB_URI`. Generate VAPID keys:
   ```bash
   cd server
   npx web-push generate-vapid-keys
   ```
   Copy the public and private keys into `server/.env`.
5. Start MongoDB.
6. From the project root, run:
   ```bash
   npm run dev
   ```
7. Open http://localhost:5173 and allow notifications when prompted.

## Notification behaviour and important limitations
- The server checks due reminders every 30 seconds and sends a Web Push notification to subscribed browsers.
- Push notifications can arrive while the tab is in the background or closed, provided the browser permits background push, the user has granted notification permission, a push subscription exists, and the server is running.
- Production Web Push requires HTTPS (localhost is allowed for development).
- Browser and operating-system support for notification action buttons varies. The dashboard's **Complete** button is the fallback.
- The reminder time must be later than or equal to the habit target time. If a habit is still incomplete when the reminder time arrives, a notification is sent.
- This starter project is a single-user/demo app and does not include authentication or per-user data isolation. Add authentication before using it with multiple real users.

## Project structure
```
habitflow/
  client/
    public/sw.js
    src/
      components/
      App.jsx
      main.jsx
      index.css
    index.html
    package.json
    vite.config.js
  server/
    src/
      models/Habit.js
      routes/habits.js
      services/push.js
      services/reminderScheduler.js
      index.js
    .env.example
    package.json
```
