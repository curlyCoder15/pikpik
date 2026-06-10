# Pikpik

> Pick. Keep. Breathe.

A gamified photo-decluttering app for iOS. Swipe left to delete, right to
keep, up to favorite. Everything happens on your device.

[![App Store](https://img.shields.io/badge/App%20Store-Pikpik-blue?logo=apple)](https://apps.apple.com/app/id6762243317)
[![License: Polyform Noncommercial](https://img.shields.io/badge/License-Polyform%20NC%201.0-orange.svg)](LICENSE)
[![Built with Expo](https://img.shields.io/badge/built%20with-Expo%20SDK%2054-000000?logo=expo)](https://expo.dev)

---

## Why this repo is public

Pikpik touches your entire photo library — every photo you've ever
taken, going back years, sometimes including things you forgot you
took. You shouldn't have to *trust* a privacy policy about software
like that. You should be able to read the code and verify for
yourself.

That's why this repo is public:

1. **Your photos never leave your phone.** They are read by
   [`expo-media-library`](https://docs.expo.dev/versions/latest/sdk/media-library/),
   shown to you, and that's it. No uploads. No server-side analytics.
   No remote cache.
2. **There is no Pikpik server.** I do not run one. There is no Pikpik
   account, no email collected, no telemetry. The only network call
   this app makes at runtime is to RevenueCat to validate subscription
   state, and RevenueCat only sees an anonymous device ID + Apple's
   purchase receipt.
3. **Your decision history stays local.** Photo IDs and your
   keep/delete/favorite choices live in a local SQLite database
   (`pikpik.db`). You can wipe it any time from inside the app.

If something in the code contradicts the [privacy policy](https://simransachdeva.com/pikpik/privacy),
that's a bug — please [open an issue](../../issues).

---

## Architecture, in one diagram

```
┌─────────────────────────────────────────────┐
│                YOUR iPHONE                  │
│                                             │
│  ┌─────────────┐    ┌────────────────────┐  │
│  │ Photos app  │ ─► │ expo-media-library │  │
│  └─────────────┘    └────────┬───────────┘  │
│                              │              │
│                              ▼              │
│                     ┌─────────────────┐     │
│                     │   Pikpik UI     │     │
│                     │  (React Native) │     │
│                     └────────┬────────┘     │
│                              │              │
│                              ▼              │
│  ┌────────────────────────────────────┐     │
│  │  Local SQLite (pikpik.db)          │     │
│  │  + AsyncStorage (preferences)      │     │
│  └────────────────────────────────────┘     │
│                                             │
└──────────────────┬──────────────────────────┘
                   │  (only network call)
                   ▼
        ┌──────────────────────┐
        │     RevenueCat       │
        │  (subscription state │
        │   check on launch +  │
        │   purchase events)   │
        └──────────────────────┘
```

That's it. No other backend.

## Tech stack

- [Expo](https://expo.dev/) SDK 54
- React Native 0.81
- TypeScript (strict)
- [expo-media-library](https://docs.expo.dev/versions/latest/sdk/media-library/) for photo access
- [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) for local seen-photos history
- [expo-image](https://docs.expo.dev/versions/latest/sdk/image/) for fast image loading + caching
- [expo-video](https://docs.expo.dev/versions/latest/sdk/video/) for video previews
- [react-native-reanimated 4](https://docs.swmansion.com/react-native-reanimated/) + [react-native-gesture-handler](https://docs.swmansion.com/react-native-gesture-handler/) for UI-thread swipe gestures
- [RevenueCat](https://www.revenuecat.com/) for in-app purchase plumbing on top of Apple's StoreKit
- [EAS Build](https://docs.expo.dev/build/introduction/) + [EAS Update](https://docs.expo.dev/eas-update/introduction/) for binary builds + OTA updates

## The build-codename system

Every JS bundle pushed via EAS Update has a one-word codename, set
manually in [`constants/config.ts`](constants/config.ts). The codenames
double as a changelog written for humans, in the order they shipped:

> `spice → salt → clove → mint → pepper → honey → flour → yeast → olive →`
> `ramen → pho → pasta → tacos → gelato → tagine → kimchi → biryani →`
> `falafel → paella → jollof → arepa → dosa → hummus → pierogi →`
> `ceviche → injera → baklava → sushi → pizza`

Each entry in `config.ts` describes what was broken, what the fix was,
and what we learned. It is the most honest changelog I've ever written,
and the source for the blog post below.

📖 **[20 OTAs to fix a bug I introduced myself →](docs/ota-saga.md)** —
the story of `pho` through `injera`, and the lesson about not trusting
your own diagnosis.

## Running locally

```bash
git clone https://github.com/<your-username>/pikpik.git
cd pikpik
npm install
npx expo start --ios
```

You need an iOS device or simulator. Note:
- Photo permission and in-app-purchase flows do **not** work in the
  simulator — for real testing you need a physical iPhone.
- For purchases you'll also need your own RevenueCat project + iOS SDK
  key in `services/purchases.ts`.

## Project layout

```
pikpik/
├── App.tsx                # Screen state machine + top-level state
├── screens/
│   ├── SplashScreen.tsx
│   ├── OnboardingScreen.tsx
│   ├── HomeScreen.tsx
│   ├── SwipeScreen.tsx    # The main deck — photos load from MediaLibrary
│   ├── ReviewScreen.tsx   # Grid of pending deletes, virtualized for 10K+
│   ├── PaywallScreen.tsx
│   ├── SettingsScreen.tsx
│   └── HelpScreen.tsx
├── components/
│   ├── PickHeartLogo.tsx
│   ├── LoadingPulse.tsx
│   ├── BackSwipeZone.tsx
│   ├── ErrorBoundary.tsx
│   ├── AlbumPickerModal.tsx
│   ├── DateFilterModal.tsx
│   ├── SizeFilterModal.tsx
│   └── ImageViewerModal.tsx
├── context/
│   └── ThemeContext.tsx
├── database/
│   └── db.ts              # SQLite schema + queries for seen_photos
├── services/
│   └── purchases.ts       # RevenueCat wrapper
├── hooks/
│   └── useColors.ts
├── constants/
│   ├── config.ts          # Build codename history + URLs + brand
│   └── tokens.ts          # Spacing, typography, colors
├── legal/
│   ├── privacy-policy.md
│   └── terms-of-use.md
├── docs/
│   └── ota-saga.md        # Blog post: how I shipped 20 OTAs to undo my own fix
└── assets/                # Icons + splash
```

## Privacy & data

See the [full privacy policy](https://simransachdeva.com/pikpik/privacy)
on the marketing site. Short version:

- No accounts, no server, no analytics SDK.
- Photos are read by the OS, shown to you, and your decisions are
  stored in a local SQLite database keyed by the iOS asset ID.
- RevenueCat receives an anonymous device ID + Apple's purchase
  receipt so it can tell the app whether Pro is active.
- Apple may receive anonymized crash logs if you opted in to "Share
  with App Developers" in iOS Settings.

## Contributing

This is primarily a personal project, but PRs are welcome — especially:
- Performance improvements for older iPhones / very large libraries
- Accessibility tightening
- Anything that improves the privacy story further

If you find a bug, open an issue with reproduction steps. If you find a
security issue, please email `hello@pikpik.app` instead.

## License

[Polyform Noncommercial 1.0.0](LICENSE) © 2026 Simran Sachdeva /
Curlycoder Inc.

You can read, study, modify, and contribute to this code freely for
**non-commercial** purposes. You cannot ship a competing app or service
built on this code without a separate commercial license — reach out
to `hello@pikpik.app` if you want one.
