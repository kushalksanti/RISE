# RISE-BEC Cloud Deployment & Operations Guide

## Architecture Overview
RISE-BEC uses a zero-server-maintenance cloud architecture powered by:
- **Frontend**: React 18 + TypeScript + Vite SPA hosted on **Vercel** or **Netlify** (HTTPS enforced automatically).
- **Backend, Auth, Database, Realtime & Storage**: **Supabase** (`https://xxfnxeolzlykythfdjrj.supabase.co`).
- **Real-Time Audio/Video Calling**: WebRTC (`RTCPeerConnection`) signaled via **Supabase Realtime Broadcast** channels with Google STUN + configurable TURN relay.

---

## Step 1: Apply Database Schema & Security Policies in Supabase
1. Open your Supabase Dashboard (`https://supabase.com/dashboard`) and select project `xxfnxeolzlykythfdjrj`.
2. Navigate to **SQL Editor** -> **New Query**.
3. Paste the full contents of [`src/supabase/schema.sql`](./src/supabase/schema.sql) and click **Run**.
4. Verify in **Table Editor** that all 24 tables exist and have **RLS Enabled** (`profiles`, `student_profiles`, `alumni_profiles`, `faculty_profiles`, `mentorship_requests`, `mentorship_connections`, `mentorship_goals`, `mentorship_activities`, `mentorship_feedback`, `messages`, `call_sessions`, `announcements`, `notifications`, `referral_opportunities`, `referral_requests`, `mock_interviews`, `career_roadmaps`, `saved_roadmaps`, `alumni_stories`, `knowledge_resources`, `events_webinars`, `event_registrations`, `moderation_reports`, `admin_audit_logs`).
5. Verify in **Storage** that buckets `profile-photos`, `chat-attachments`, and `knowledge-resources` were created.
6. Enable automated daily backups in **Project Settings -> Database -> Backups** (or scheduled `pg_dump` via GitHub Actions on free tier).

---

## Step 2: Configure Genuine Email OTP Verification (Module 1)
1. In Supabase Dashboard, go to **Authentication -> Providers -> Email**:
   - Enable **Email** provider.
   - Enable **Confirm email** (required so unverified accounts cannot sign in!).
2. Configure a reliable SMTP provider in **Authentication -> SMTP Settings** (recommended: **Resend**, **Brevo**, **SendGrid**, or institutional **Gmail/Google Workspace SMTP**):
   - Supabase's built-in emailer is rate-limited to 2 emails/hour and only delivers to project team members on free plans. Custom SMTP is **required** for real student/alumni inbox delivery!
3. Update **Authentication -> Email Templates -> Confirm signup** & **Magic Link**:
   - Include both the 6-digit OTP token and confirmation link so users can verify either way:
     ```html
     <h2>Verify your RISE-BEC Account</h2>
     <p>Your 6-digit verification OTP code is: <strong>{{ .Token }}</strong></p>
     <p>Or click this link to confirm your email: <a href="{{ .ConfirmationURL }}">Confirm Email</a></p>
     ```
4. Under **Authentication -> URL Configuration**:
   - Set **Site URL** to your production HTTPS URL (e.g., `https://rise-bec.vercel.app`).
   - Add `https://rise-bec.vercel.app/**` and `http://localhost:5173/**` to **Redirect URLs**.
5. Under **Authentication -> Rate Limits**, keep email OTP limits enabled to prevent abuse.

---

## Step 3: Configure TURN Relay for Cross-Network WebRTC Audio Calls (Module 2)
Google STUN servers work on most home Wi-Fi networks, but **mobile 4G/5G carrier NATs and campus/corporate firewalls** often require a TURN relay server:
1. Create a free/production TURN account on **Metered.ca** (`https://www.metered.ca/tools/openrelay/`), **Twilio**, or self-host **Coturn**.
2. Set these environment variables in your hosting dashboard:
   - `VITE_TURN_URL=turn:global.relay.metered.ca:80,turn:global.relay.metered.ca:443?transport=tcp`
   - `VITE_TURN_USERNAME=<your-turn-username>`
   - `VITE_TURN_CREDENTIAL=<your-turn-credential>`
3. Ensure the site is served over **HTTPS** (browser `getUserMedia` for microphone access is blocked on insecure `http://` origins except `localhost`).

---

## Step 4: Deploy Frontend to Vercel or Netlify (Module 3)

### Option A: Vercel
1. Push `rise-alumni-mentorship/` to GitHub.
2. Import the repository in **Vercel** -> set Root Directory to `rise-alumni-mentorship` (if nested).
3. Add Environment Variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_TURN_URL`, `VITE_TURN_USERNAME`, `VITE_TURN_CREDENTIAL` (optional)
4. Click **Deploy** (`vercel.json` is pre-configured with SPA rewrites and `Permissions-Policy: microphone=(self), camera=(self)`).

### Option B: Netlify
1. Connect the repository in **Netlify** -> Base directory `rise-alumni-mentorship`, Build command `npm run build`, Publish directory `dist`.
2. Add the same `VITE_*` environment variables under **Site settings -> Environment variables**.
3. `netlify.toml` is pre-configured with SPA redirects and security headers.

---

## Step 5: First Faculty Admin Setup
1. Open the deployed HTTPS URL and register a Faculty Coordinator using an official `@becbgk.edu` email (or the invite code verified server-side by `verify_faculty_eligibility`).
2. Confirm the 6-digit email OTP.
3. Log into the **Admin Dashboard** to approve pending alumni, review moderation reports, and manage announcements/events.
