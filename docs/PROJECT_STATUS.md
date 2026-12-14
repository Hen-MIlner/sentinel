# SENTINEL: project status

Last updated: 2026-12-14

## Working now
- Next.js App Router, TypeScript, Tailwind CSS and responsive command-centre shell.
- Supabase authentication and per-user data storage with Row Level Security.
- Dashboard with live clock, upcoming events, tasks, goals, alarm and system status widgets.
- Tasks, goals, calendar and alarm sections with Supabase-backed records.
- Operating modes: Day, Focus, Night, Sleep and Custom.
- Training planner with planned/completed/skipped sessions, history and AI workload review context.
- DeepSeek chat endpoint with server-side API-key handling and calendar/task/training context.
- PWA manifest and portrait-friendly phone/tablet layout.
- Screen Wake Lock where supported by the browser.

## Configuration
- Supabase URL and publishable key are configured in Vercel.
- DEEPSEEK_API_KEY is not yet configured in the Vercel project. Add it as a Sensitive environment variable for Production, Preview and Development, then redeploy.
- The example file .env.example contains variable names only. Never commit real secrets.
- Vercel SSO protection is currently enabled for Vercel deployment domains. A custom domain is exempt from that protection; do not disable SSO without deciding whether the site should be publicly reachable.

## Known limitations
- Browser-based alarms only run while SENTINEL is open and the device is awake. Use the device Clock app for reliable wake-up alarms.
- A web app cannot change the device's physical brightness or control native system settings.
- Offline service-worker support and background sync are not implemented.
- Automatic time-based mode switching is not implemented.
- ESP32 sensor readings and physical controls are not connected yet; the hardware model and message protocol need to be agreed before implementation.

## Next build priorities
1. Keep navigation and recovery controls usable on phones and tablets.
2. Finish DeepSeek environment setup and verify a real AI request.
3. Add robust offline/read-only status and clear Supabase error handling.
4. Define the ESP32 message contract, then add sensor and physical-control integration.
5. Add automated interaction tests for navigation, forms and settings.
