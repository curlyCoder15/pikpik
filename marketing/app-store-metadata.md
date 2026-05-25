# App Store metadata — Pikpik v1.0.0

Copy each field into App Store Connect → **App Information** or
**1.0.0 Prepare for Submission**. Character counts are Apple's hard
limits — if you exceed them you can't save.

---

## App Name
**Field limit: 30 chars · Used: 6**

```
Pikpik
```

> If "Pikpik" is taken by another app in your region (it isn't, as of
> the bundle ID being approved), fall back to `Pikpik – Photo Cleanup`
> (27 chars).

---

## Subtitle
**Field limit: 30 chars**

Primary recommendation (**30 chars**):

```
Swipe to declutter your photos
```

Alternates:
- `Photo cleanup that feels good` (29)
- `Tinder for your camera roll` (27)
- `Clean your photos by swiping` (28)

> The subtitle is searchable. Keep "photo" + "swipe" in it for keyword
> juice.

---

## Promotional Text
**Field limit: 170 chars · Editable any time without a new submission**

```
8,000 photos in your library. You'll never look at most of them. Pikpik turns the cleanup into 60 seconds a day — swipe left to delete, right to keep, up to ❤.
```
(165 chars)

> Promo text is the first thing visible above the description. Use it
> for time-sensitive copy ("Now with iCloud sync!", launch discounts,
> seasonal hooks). At launch, set it to the hook above.

---

## Description
**Field limit: 4,000 chars · Used: ~1,900**

```
Your camera roll is a graveyard of duplicates, blurry selfies, dog photos you'll never look at again, and 47 screenshots of the same Instagram story. Pikpik fixes it — one satisfying swipe at a time.

Swipe LEFT to delete. RIGHT to keep. UP to favorite. The cards animate, the haptics tap back, and your library shrinks one decision at a time. It's the closest thing to a guilt-free spring clean for your phone.

WHY PIKPIK FEELS DIFFERENT

✦ One photo at a time. No grid view, no analysis paralysis. Just you and the next decision.
✦ Nothing leaves your phone. No cloud, no account, no server, no analytics SDKs that watch you swipe. Your photos are read by iOS, shown to you, and that's it.
✦ Pending delete queue. Photos you swipe left aren't gone forever. They sit in a review queue until you confirm — change your mind, restore them, keep going.
✦ Smart filters. Target by year ("clean up 2019"), by size ("show me 10MB+ videos hogging space"), or by album ("just the screenshots"). Pick your battle.
✦ Daily progress. See exactly how many photos you've cleared, how much space you've freed, and how far you've come.

FREE & PRO

Free: 50 swipes per day. Plenty to start.

Pikpik Pro unlocks unlimited daily swipes for the days when you sit down with a coffee and clear 500 in one session. Available as a weekly, yearly, or lifetime purchase.

PRIVACY YOU CAN VERIFY

The full source code is on GitHub at github.com/simran-dev/pikpik. If you've ever wondered whether a privacy policy is honest, you can read the code yourself — it's about 2,000 lines of TypeScript and there isn't a single network call to a Pikpik server, because there is no Pikpik server.

The only third party that sees anything is RevenueCat, which validates your Pro subscription. They get an anonymous device ID — not your name, not your email, not your photos.

Built for iPhone. Privacy-first. No accounts. No clutter.

Pick. Keep. Breathe.
```

> Apple ignores HTML — line breaks render as paragraph breaks. The
> "✦" characters render fine as bullets. Don't use markdown.

---

## Keywords
**Field limit: 100 chars · comma-separated, no spaces after commas**

```
photo,cleanup,declutter,swipe,delete,gallery,camera roll,storage,space,cleaner,organize,duplicates
```
(99 chars)

> Don't repeat words that are already in your **name** or **subtitle**
> — Apple indexes those automatically. So no "pikpik", no "photos"
> (already in subtitle).

**Keyword rationale:**
- `photo,cleanup,declutter` — primary intent
- `swipe,delete` — feature words people search for
- `gallery,camera roll` — what people call the library
- `storage,space,cleaner` — the *outcome* people want
- `organize,duplicates` — adjacent intents that drive discovery

---

## Support URL
```
https://simransachdeva.com/pikpik/support
```

## Marketing URL (optional)
```
https://simransachdeva.com/pikpik
```

## Privacy Policy URL
```
https://simransachdeva.com/pikpik/privacy
```

---

## Categories
- **Primary:** Photo & Video
- **Secondary:** Productivity

> Photo & Video has high competition but matches intent. Productivity as
> secondary widens reach to people searching for cleanup/organizer apps.

---

## Age Rating
- **4+** (no objectionable content)

## Pricing
- **Free** — IAPs handle the upgrade

## What's New (v1.0.0)
```
Welcome to Pikpik 🌱

Pick. Keep. Breathe.

Swipe through your camera roll to declutter your photos — left to delete, right to keep, up to favorite. Pending deletes sit safely in a review queue until you confirm.

Pikpik Pro unlocks unlimited daily swipes.
```

---

## Copy Apple will also ask for during submission

### App Review Information → Contact
- First name: Simran
- Last name: Sachdeva
- Phone: [your number]
- Email: hello@pikpik.app (or whichever you keep monitored)

### App Review Information → Notes
```
Pikpik is a local-only photo decluttering app. To test the full flow:

1. Launch the app — onboarding will request Photo Library access. Please grant it.
2. Swipe left/right/up on photos in the deck to test the gesture actions.
3. Tap a few left-swipes to populate the delete queue, then tap the trash icon (top right of swipe screen) to review and confirm deletion. Deleted photos move to iOS Recently Deleted, not permanent.
4. To test the paywall: exhaust the 50 free daily swipes, OR tap "Go Pro" in Settings. Use a sandbox account to test purchase. Pro entitlement is gated by RevenueCat.
5. There is no account system, no login, no test credentials needed.

All photo processing happens on-device. The only network call is to RevenueCat to validate subscription state.
```

### Sign-In Required?
**No.** Pikpik has no accounts.

### Demo Account
**Not applicable.** No login.

---

## A note on App Privacy questionnaire

The privacy questionnaire is a separate section in App Store Connect.
Answer it like this:

**Data collected:**
- Purchases → Purchase History — Linked to user, NOT used for tracking. (RevenueCat receives Apple's purchase receipt.)
- Identifiers → Device ID — Linked to user, NOT used for tracking. (RevenueCat anonymous user ID.)

**Data not collected:**
- Photos — *We access photos for app functionality but do not collect them.* Apple's questionnaire distinguishes "access" from "collect." You access photos via expo-media-library, but they never leave the device, so you do NOT collect them.
- Everything else (location, contacts, browsing, etc.) — Not collected.

**Tracking:** No, Pikpik does not track users across apps or websites owned by other companies.

---

## Build settings to confirm before submission

- ✅ Bundle ID: `com.curlycoder.pikpik`
- ✅ Version: `1.0.0`
- ✅ Build number: auto-managed by EAS
- ✅ Minimum iOS: 15.1 (Expo SDK 54 default — covers ~98% of devices)
- ✅ Device family: iPhone only (you set `supportsTablet: false`)
- ✅ Export compliance: `ITSAppUsesNonExemptEncryption: false` already set
