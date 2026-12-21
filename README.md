<p align="center"><img src="app/src/main/assets/icon-512.png" width="112" alt="Relay icon"></p>

<h1 align="center">Relay Social</h1>

<p align="center"><b>Flicks, Sparks and Moments with your actual friends.</b></p>

A camera-first, private social app for Android: send view-once Flicks, keep Sparks going, post 24-hour Moments, and call friends with real system calls. Customizable code-drawn cartoon avatars. The same client is available as an iOS-friendly installable web app.

## Android alpha

Download the latest **prerelease APK** from [GitHub Releases](https://github.com/cashhwocky/RelaySocial/releases). GitHub Actions assembles a debug-signed APK, runs client tests and Android lint, uploads an artifact and publishes a prerelease. Debug signing is intended for test builds; successive builds may require uninstalling the earlier APK.

## Screenshots

These screenshots are rendered by the actual Android app's packaged HTML/CSS/JS client in a phone-sized Chromium viewport using isolated fictional data. They are not AI-generated artwork or Android emulator captures. The screenshot CI job publishes PNGs to the [screenshots](screenshots/) directory.

| Sign in | Chats | Chat | Opening a Flick |
| --- | --- | --- | --- |
| ![Sign in](screenshots/01-login.png) | ![Chats](screenshots/02-chats.png) | ![Chat](screenshots/03-chat.png) | ![Flick](screenshots/04-flick-viewer.png) |
| **Camera** | **Send a Flick** | **Moments** | **You** |
| ![Camera](screenshots/05-camera.png) | ![Send](screenshots/06-send-flick.png) | ![Moments](screenshots/07-moments.png) | ![You](screenshots/08-you.png) |
| **Avatar studio** | **People search** | **Public profile** | **In-app update** |
| ![Avatar](screenshots/09-avatar.png) | ![Search](screenshots/10-search.png) | ![Profile](screenshots/11-profile.png) | ![Update](screenshots/12-update.png) |
| **Chat backgrounds** | **Relay+ (free)** | **Hold to pick launch screen** | **Pet buddies** |
| ![Chat style](screenshots/13-chat-style.png) | ![Relay+](screenshots/14-relay-plus.png) | ![Launch](screenshots/15-launch.png) | ![Pets](screenshots/16-pets.png) |

## Features implemented

- **Relay+ — free for everyone:** pet buddies next to your avatar (cat, pup, bunny, frog, dino, axolotl, chick, panda), per-chat backgrounds (12 presets or your own photo), friend emojis, private nicknames, pinned chats, accent colors, AMOLED/graphite modes, bubble styles, text size, typing in the chat list, typing notifications, Moment viewer list, and more toggles in Settings.
- Opens on Chats by default — **hold any dock icon** to choose which screen Relay opens on.

- Opens on Chats, edge-to-edge with haptics. Camera: tap for photo, hold for video. Send **Flicks** (view-once photos/videos) to friends and/or your 24h **Moment**.
- **Sparks** ⚡: days in a row you and a friend both send Flicks. Moment view counts.
- Search people by name or username; public profiles with bios and optional profile photos.
- Avatar studio: face shape, 12 hairstyles, eyes, brows, mouths, facial hair, glasses, hats, earrings, outfits, colours, freckles/blush, shuffle.
- In-app updates from GitHub Releases (needs the release signing key secrets).
- Database: run migrations `0005` → `0008` in order in the Supabase SQL Editor.

- Open 13+ registration with Supabase Auth with real username/password accounts and secure Android Keystore-backed session storage.
- Exact username friend search, request/accept, private direct conversations and consent-based group chats.
- Text, photos, short videos, voice notes and camera capture.
- Voice and video calls (including small groups) over WebRTC. On Android, calls show as real system calls (call chip, CallStyle notification with hang-up), keep going when you leave the app, and ring with a full-screen incoming-call screen even when Relay is closed.
- Private friend-only posts, 24-hour moments, likes and comments.
- Original customizable cartoon avatars: hairstyles, colors, outfits, backgrounds, accessories and expressions.
- Blocking, reporting, private storage and server-enforced row-level access control.

## iPhone / web

Open [Relay Social](https://relay-social.spiritedlotus32.chatgpt.site) in Safari, tap Share, then Add to Home Screen. Create an account or sign in to the same account used on Android. This is a web app, not an App Store native app. Background notifications and reliable cross-network calls are not yet implemented.

## First use

1. Open the app and select Create account. Choose a unique username and a password of at least 12 characters, and confirm you are 13 or older. No invite code is needed.
2. Share the app link with people you know.
3. Add a friend by exact username. After they accept, start a direct chat or create a group with accepted friends.

Relay is a 13+ alpha with open registration, rate limits and private-by-default profiles. Share your username only with people you know; do not share unnecessary personal information.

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

The dedicated RelaySocial Supabase project is configured via a public publishable key, not a secret. SQL migrations are in `supabase/migrations/`; the registration Edge Function is in `supabase/functions/register/`. For another backend, apply the migrations, deploy the function, adjust `config.js` and the CSP in `index.html`, and verify the service-only signup limiter. Never commit a service-role key, account password, or private media.

## Alpha limitations

- STUN-only peer connections may fail on restrictive carrier/Wi-Fi NATs; reliable calling across all networks needs a TURN server.
- Android background ringing uses a quiet always-on listener (no push server), checking for calls every few seconds. Turn it off in Settings → Calls. Apply `supabase/migrations/202612210005_calls_v2.sql` for the call fixes.
- iPhone web app: no system call UI or ringing when closed (iOS doesn't allow it for web apps); calls survive brief app switches but iOS may pause them.
- No email password recovery; use a password manager. Accounts are created via the invite function using an internal email identifier, not a user-supplied email.
- HTTPS and RLS protect access; messages are **not end-to-end encrypted**. Moment expiry hides content from the feed rather than guaranteeing immediate physical deletion, and no anti-screenshot promise is made.
- Reports are recorded privately in a moderation queue; this is not a staffed production moderation service.
- Media is limited to supported MIME types and 20 MB. Free backend quotas and polling may limit scale.
- APK CI and two-device end-to-end testing are required before distributing beyond a small test circle. The iOS web app uses the same backend. Voice/video, camera and background behavior require physical-device Safari testing.

