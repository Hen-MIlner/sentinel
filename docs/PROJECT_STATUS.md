# SENTINEL: project status

Last updated: 2026-12-14

## Current stage
Stage 1 of the build: foundation and app shell.

## Completed
- Next.js (App Router), TypeScript (strict), Tailwind CSS v4 project, builds cleanly
- Design tokens as CSS variables, re-themed per operating mode
- Swipe pager (native CSS scroll-snap) with bottom navigation, URL hash deep links, arrow keys on desktop
- Six sections: Dashboard, Tasks, Goals, Calendar, Alarms, Settings
- Operating modes: Day, Focus, Night, Sleep, Custom (manual switching; saved on this device)
- Dashboard: live clock, date, greeting, day progress, system status (connection, display, mode)
- Settings: mode picker, custom widget toggles, keep-screen-awake (Screen Wake Lock)
- PWA basics: manifest, generated app icons, standalone display

## Not built yet
- Login (Supabase Auth, magic link)
- Database tables and row-level security
- Tasks, Goals, Calendar, Alarm Centre (shown as "not built yet" pages)
- AI assistant (DeepSeek, server-side) and phone-to-iPad messaging
- Service worker / offline handling
- Automatic time-based mode switching

## Known limits
- A web page cannot set iPad brightness or native Clock alarms. Planned fallback: Apple Shortcuts.
- Preferences currently live in localStorage; they move to the database after login.

## Configuration
See `.env.example`. Real keys go in Vercel environment variables only, never in the repo.

## Decisions
- AI provider: DeepSeek via an OpenAI-compatible client behind a single provider file
- Repo stays public until the project is finished; no secrets are ever committed

## Training module (December 2026)

- Added a Training section to the swipe pager and bottom navigation.
- Training sessions are stored in Supabase `training_sessions` with per-user Row Level Security.
- The Training page supports planned/completed/skipped sessions, session type, date and notes.
- The assistant receives the latest training records plus the next 7 days of calendar events as review context.
- Training page buttons can open the assistant with a pre-filled session review prompt.
- Added a portrait-friendly PWA orientation (`any`) for phone and tablet use.

Setup: the connected Supabase project already has the `training_sessions` table, authenticated-user RLS policies, grants and Realtime publication. No new environment variables are required.
