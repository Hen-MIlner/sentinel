# SENTINEL Training setup

1. The `training_sessions` table, ownership policies, access grants and Realtime publication are already installed in the connected Supabase project.
2. Push the project changes to `main`; Vercel should start a deployment automatically if the repository is connected.
3. Open SENTINEL while signed in. The **Training** section saves planned, completed and skipped sessions to your account.
4. On Android, open SENTINEL in Chrome, open the browser menu, and choose **Install app** or **Add to Home screen**. On iPad, use Safari's **Share** menu and choose **Add to Home Screen**.

Training data is stored in Supabase and protected by Row Level Security, so the signed-in account can access its own records across devices. No new environment variables are required.

The assistant receives the latest 12 training records and the next seven days of calendar events as context when it reviews a session. It does not create or change training records through chat.
