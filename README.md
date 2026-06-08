# GëstuSaDine — Mobile

[![React Native](https://img.shields.io/badge/React_Native-0.74-61DAFB?style=flat-square&logo=react)](https://reactnative.dev)
[![Expo](https://img.shields.io/badge/Expo-51-000020?style=flat-square&logo=expo)](https://expo.dev)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178C6?style=flat-square&logo=typescript)](https://www.typescriptlang.org)
[![Convex](https://img.shields.io/badge/Convex-Backend-EE342F?style=flat-square)](https://convex.dev)
[![NativeWind](https://img.shields.io/badge/NativeWind-v4-38BDF8?style=flat-square)](https://nativewind.dev)
[![License](https://img.shields.io/badge/license-MIT-green?style=flat-square)](./LICENSE)

Native iOS and Android app for the GëstuSaDine Islamic knowledge platform. Shares the same Convex backend as the web app — all user data syncs in real time across devices.

---

## Features

- **AI Council** — multi-voice Islamic Q&A powered by the Fanar API with RAG over curated Islamic texts
- **Prayer Times** — GPS-based times using the Muslim World League calculation method (adhan.js)
- **Quran** — full 114-surah index with Arabic text and Sahih International translation via alquran.cloud
- **Daily Guidance** — rotating ayah, hadith, dua, and Islamic fact
- **Gamification** — XP, ranks (Talib to Faqih), daily streak, leaderboard
- **Library** — downloadable Islamic books
- **Events** — community events and registration
- **Journal** — private Islamic reflection journal with mood tagging
- **Zakat Calculator** — XOF-based calculator using the gold nisab threshold
- **Islamic Calendar** — Gregorian calendar with key Hijri dates
- **Push Notifications** — prayer alerts (location-based), Quran reminder at 10 AM, daily content at 10 PM

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Expo 51 (managed workflow) |
| Navigation | Expo Router v3 (file-based) |
| Styling | NativeWind v4 (Tailwind for React Native) |
| Backend | Convex (real-time database, serverless functions, auth) |
| Auth | @convex-dev/auth with SecureStore token persistence |
| Push | Expo Push Notifications (APNs via Expo service) |
| Prayer times | adhan.js + expo-location |
| AI | Fanar API (OpenAI-compatible, Islamic-focused LLM) |
| Forms | react-hook-form + zod |
| Language | French / English (in-app toggle) |

---

## Prerequisites

- Node.js 20+
- Expo CLI: `npm install -g expo-cli`
- EAS CLI: `npm install -g eas-cli`
- iOS: Xcode 15+ on macOS (required for iOS builds and simulator)
- Android: Android Studio with an emulator

---

## Getting Started

### 1. Clone and install

```bash
git clone https://github.com/utachicodes/gestusadine-mobile.git
cd gestusadine-mobile
npm install
```

### 2. Configure environment

Create `.env` at the project root:

```env
EXPO_PUBLIC_CONVEX_URL=https://elegant-schnauzer-786.convex.cloud
```

### 3. Run on a simulator / device

```bash
# iOS simulator (macOS only)
npx expo start --ios

# Android emulator
npx expo start --android

# Physical device via Expo Go
npx expo start
# Then scan the QR code with the Expo Go app
```

> For push notifications and location to work, a **physical device** is required.

---

## Project Structure

```
gestusadine-mobile/
├── app/
│   ├── _layout.tsx          # Root layout — ConvexAuthProvider, fonts
│   ├── index.tsx            # Root redirect (auth-aware)
│   ├── (auth)/
│   │   └── login.tsx        # Sign in / sign up
│   └── (app)/
│       ├── _layout.tsx      # Tab navigator
│       ├── index.tsx        # Dashboard
│       ├── chat.tsx         # AI Council
│       ├── prayer-times.tsx # Prayer times (GPS)
│       ├── settings.tsx     # Settings + notifications + location
│       ├── profile.tsx      # Profile editor
│       ├── quran/
│       │   ├── index.tsx    # Surah list
│       │   └── [number].tsx # Surah detail (ayahs + translations)
│       ├── library.tsx      # Islamic library
│       ├── events.tsx       # Community events
│       ├── journal.tsx      # Private journal
│       ├── zakat.tsx        # Zakat calculator
│       └── calendar.tsx     # Islamic calendar
├── contexts/
│   ├── auth.tsx             # Auth context (mirrors web)
│   └── language.tsx         # FR/EN language context
├── constants/
│   ├── colors.ts            # Design tokens
│   └── surahs.ts            # All 114 surahs metadata
├── lib/
│   ├── convex.ts            # Convex client
│   └── notifications.ts     # Expo push token registration
├── convex/_generated/       # Auto-generated Convex API types (shared backend)
├── app.json                 # Expo config (bundle ID, permissions)
├── eas.json                 # EAS Build config
├── tailwind.config.js       # NativeWind theme
├── babel.config.js          # NativeWind + module-resolver
└── global.css               # Tailwind entry for NativeWind
```

---

## Backend

The mobile app shares the same Convex backend as the web app (`gestusadine`). There is no separate backend — all data (users, conversations, notifications, journal, quizzes, etc.) is real-time synced across web and mobile via Convex reactive queries.

To regenerate Convex types after a backend change:

```bash
# From the web (gestusadine) project:
npx convex dev
# Then copy convex/_generated/ into the mobile project
```

---

## Building for iOS

### Development build (simulator)

```bash
eas build --platform ios --profile development
```

### Production build (App Store)

```bash
# First run: EAS sets up your Apple certificates automatically
eas build --platform ios --profile production

# Submit to TestFlight
eas submit --platform ios --latest
```

Before running `eas submit`, fill in `eas.json`:
- `ascAppId` — your App Store Connect app numeric ID
- `appleTeamId` — your Apple Developer Team ID

---

## Notifications

The app uses Expo Push Notifications (APNs for iOS, FCM for Android). Push tokens are stored in the shared Convex `pushSubscriptions` table and the backend routes them through Expo's push service — no VAPID keys required for mobile.

Prayer time notifications require the user to grant location permission once via Settings. The device timezone is detected automatically via `Intl.DateTimeFormat`.

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `EXPO_PUBLIC_CONVEX_URL` | Convex deployment URL (set in `.env`) |

All other secrets (API keys, VAPID, etc.) live on the Convex backend and are never exposed to the client.

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Commit your changes
4. Open a pull request against `main`

---

## License

MIT
