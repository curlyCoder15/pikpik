# Pikpik

> Pick. Keep. Breathe.

A gamified photo-decluttering app for iOS. Swipe left to delete, right to
keep, up to favorite. Everything happens on your device.

[![App Store](https://img.shields.io/badge/App%20Store-coming%20soon-blue)](https://apps.apple.com/app/id6762243317)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

---

## Why this repo is public

I want anyone considering Pikpik to be able to verify — by reading the code,
not just trusting the privacy policy — that:

1. **Your photos never leave your phone.** They are read by
   [`expo-media-library`](https://docs.expo.dev/versions/latest/sdk/media-library/),
   shown to you, and that's it. No uploads. No server-side analytics. No
   remote cache.
2. **There is no Pikpik server.** I do not run one. There is no Pikpik
   account, no email collected, no telemetry. The only network call this
   app makes at runtime is to RevenueCat to validate subscription state,
   and RevenueCat only sees an anonymous device ID + your purchase
   receipt.
3. **Your decision history stays local.** Photo IDs and your keep/delete/
   favorite choices live in a local SQLite database (`pikpik.db`). You
   can wipe it any time from inside the app.

If something in the code contradicts the [privacy policy](legal/privacy-policy.md),
that's a bug — please [open an issue](../../issues).

---

## Architecture, in one diagram

```
┌─────────────────────────────────────────────┐
│                YOUR iPHONE                  │
│                                             │
│  ┌─────────────┐    ┌───────────────────┐   │
│  │ Photos app  │ ─► │  expo-media-library│  │
│  └─────────────┘    └────────┬──────────┘   │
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

That's it. There is no other backend.

## Tech stack

- [Expo](https://expo.dev/) SDK 54
- React Native 0.81
- TypeScript (strict)
- [expo-media-library](https://docs.expo.dev/versions/latest/sdk/media-library/) for photo access
- [expo-sqlite](https://docs.expo.dev/versions/latest/sdk/sqlite/) for local "seen photos" history
- [expo-image](https://docs.expo.dev/versions/latest/sdk/image/) for fast image loading + caching
- [expo-video](https://docs.expo.dev/versions/latest/sdk/video/) for video previews
- [react-native-reanimated](https://docs.swmansion.com/react-native-reanimated/) + [react-native-gesture-handler](https://docs.swmansion.com/react-native-gesture-handler/) for swipe gestures
- [RevenueCat](https://www.revenuecat.com/) for in-app purchase plumbing on top of Apple's StoreKit
- [EAS Build](https://docs.expo.dev/build/introduction/) + [EAS Update](https://docs.expo.dev/eas-update/introduction/) for builds + OTA updates

## Running locally

```bash
git clone https://github.com/<your-username>/pikpik.git
cd pikpik
npm install
npx expo start
```

You'll need an iOS device or simulator. Note that the photo permission and
in-app-purchase flows do **not** work in the simulator — for real testing
you need a physical iPhone.

## Project layout

```
pikpik/
├── App.tsx                # Screen state machine + top-level state
├── screens/
│   ├── SplashScreen.tsx
│   ├── OnboardingScreen.tsx
│   ├── HomeScreen.tsx
│   ├── SwipeScreen.tsx    # The main deck — photos load from MediaLibrary
│   ├── ReviewScreen.tsx   # Grid of pending deletes
│   ├── PaywallScreen.tsx
│   ├── SettingsScreen.tsx
│   └── HelpScreen.tsx
├── components/
│   ├── PickHeartLogo.tsx
│   ├── AlbumPickerModal.tsx
│   ├── DateFilterModal.tsx
│   └── SizeFilterModal.tsx
├── context/
│   └── ThemeContext.tsx   # Light / dark / system
├── database/
│   └── db.ts              # SQLite schema + queries for seen_photos
├── services/
│   └── purchases.ts       # RevenueCat wrapper
├── hooks/
│   └── useColors.ts
├── constants/
│   ├── config.ts          # URLs, daily-swipe limits, brand strings
│   └── tokens.ts          # Spacing, typography, colors
├── legal/
│   ├── privacy-policy.md
│   └── terms-of-use.md
└── assets/                # Icons + splash
```

## Privacy & data

See [legal/privacy-policy.md](legal/privacy-policy.md) for the full version.
Short version:

- No accounts, no server, no analytics SDK.
- Photos are read by the OS, shown to you, and decisions are stored in a
  local SQLite database keyed by the iOS asset ID.
- RevenueCat receives an anonymous device ID + Apple's purchase receipt so
  it can tell the app whether Pro is active.
- Apple may receive anonymized crash logs if you opted in to "Share with
  App Developers" in iOS Settings.

## Contributing

This is primarily a personal project, but bug reports and small PRs are
welcome — especially anything that improves swipe-deck performance on
older iPhones, expands accessibility, or tightens privacy further.

## License

[MIT](LICENSE) © Simran Sachdeva / Curlycoder Inc.
