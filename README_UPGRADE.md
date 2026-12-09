# HabitFlow 2.0 upgrade

This upgrade preserves the existing React/Express/MongoDB application and adds an explainable local recommendation engine.

## Added in this upgrade
- Habit category, priority, frequency and goal-duration fields.
- Insights API at `GET /api/insights`.
- Local recommendations based on the previous 14 days of completion history, streaks and habit activity. No external AI/API or API key is used.
- 14-day completion calendar view.
- Insights & Coach view with completion rate, completion count, XP and recommendations.
- Achievement and level view (10 XP per recorded habit completion; achievements are calculated from stored history).
- Recovery suggestion API at `POST /api/insights/recovery/:id`.
- Rollup WASM override retained in `client/package.json` to avoid the native Rollup binding that was blocked on the target Windows machine.

## Install / run
From the `habitflow` project root:

```powershell
npm install
npm run install:all
npm run dev
```

If you already configured `server/.env`, preserve it. The original `.env.example` remains available. Do not commit `.env` or expose VAPID private keys.

## Notes and limitations
- Existing habits remain compatible; new fields have schema defaults.
- The current app is still a single shared habit workspace. Authentication, per-user data isolation, real friends/community and a multi-user leaderboard are not included in this upgrade and should be implemented before exposing the app publicly.
- The frequency field is stored and displayed in habit metadata, but weekday-aware completion enforcement and calendar filtering need a follow-up implementation.
- Push notifications retain the original implementation. Verify reminder delivery in the browser after upgrading.
- The local coach is a deterministic rules-based recommendation engine, not a generative AI model. Its recommendations are explainable and based on saved habit completion history.
