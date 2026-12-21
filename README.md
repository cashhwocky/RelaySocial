# Relay Social

A chat-first, private social app for Android. Built with an original visual identity, a floating liquid-glass navigation bar, and customizable code-drawn cartoon avatars. An iOS-friendly web client is planned for later.

## Android alpha

Download the latest **prerelease APK** from [GitHub Releases](https://github.com/cashhwocky/RelaySocial/releases). GitHub Actions assembles a debug-signed APK, runs client tests and Android lint, uploads an artifact and publishes a prerelease. Debug signing is intended for test builds; successive builds may require uninstalling the earlier APK.

## Screenshots

These screenshots are rendered by the actual Android app's packaged HTML/CSS/JS client in a phone-sized Chromium viewport using isolated fictional data. They are not AI-generated artwork or Android emulator captures. The screenshot CI job publishes PNGs to the [screenshots](screenshots/) directory.

| Chats | Conversation | Avatar editor |
| --- | --- | --- |
| ![Chat list](screenshots/02-chats.png) | ![Conversation](screenshots/03-conversation.png) | ![Avatar editor](screenshots/06-avatar.png) |
| ![Login](screenshots/01-login.png) | ![Group chat creation](screenshots/04-group-create.png) | ![Moments](screenshots/05-moments.png) |

## Features implemented

- Invite-only Supabase Auth with real username/password accounts and secure Android Keystore-backed session storage.
- Exact username friend search, request/accept, private direct conversations and consent-based group chats.
- Text, photos, short videos, voice notes and camera capture.
- Foreground voice and video calls, including small group calls using WebRTC and database signaling.
- Private friend-only posts, 24-hour moments, likes and comments.
- Original customizable cartoon avatars: hairstyles, colors, outfits, backgrounds, accessories and expressions.
- Blocking, reporting, private storage and server-enforced row-level access control.

## First use

1. Open the app and select Create account. Use a privately shared one-time invite code, a unique username, and a password of at least 12 characters.
2. Open **You → Settings → Invite friends** to generate more one-time codes. Share privately with people you know.
3. Add a friend by exact username. After they accept, start a direct chat or create a group with accepted friends.

Relay is an invite-only 13+ alpha. Do not publish invite codes or share unnecessary personal information.

## Build and architecture

The Android application is a Java WebView shell around the actual mobile client, packaged with the APK. It uses Android Keystore session protection, native permission and document-picker handling, HTTPS, and a restricted WebView origin. The client is deliberately portable to a future iOS web app.

Prerequisites: JDK 17, Gradle 8.9, Android SDK platform 35 and build tools.

```sh
node --test tests/*.test.cjs
gradle :app:assembleDebug :app:lintDebug
```

The APK is at `app/build/outputs/apk/debug/app-debug.apk`. Reproduce screenshots with Python Playwright:

```sh
pip install playwright
playwright install chromium
python tests/capture_screenshots.py
```

The dedicated RelaySocial Supabase project is configured via a public publishable key, not a secret. SQL migrations are in `supabase/migrations/`; the registration Edge Function is in `supabase/functions/register/`. For another backend, apply the migrations, deploy the function, adjust `config.js` and the CSP in `index.html`, and mint the first invite server-side. Never commit a service-role key, invite code, account password, or private media.

## Alpha limitations

- Call signaling is implemented; STUN-only peer connections may fail on restrictive carrier/Wi-Fi NATs. Reliable calling across all networks needs authenticated TURN and two-device testing. Calls are foreground-only; no OS-level push notifications or background incoming calls.
- No email password recovery; use a password manager. Accounts are created via the invite function using an internal email identifier, not a user-supplied email.
- HTTPS and RLS protect access; messages are **not end-to-end encrypted**. Moment expiry hides content from the feed rather than guaranteeing immediate physical deletion, and no anti-screenshot promise is made.
- Reports are recorded privately in a moderation queue; this is not a staffed production moderation service.
- Media is limited to supported MIME types and 20 MB. Free backend quotas and polling may limit scale.
- APK CI and two-device end-to-end testing are required before distributing beyond a small invited test circle. iOS web app is not released yet.
