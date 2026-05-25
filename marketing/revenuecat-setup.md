# RevenueCat setup — Pikpik

This is the end-to-end walkthrough to get real prices showing in the
paywall and real Pro entitlements flowing back from a real purchase.

You'll touch three tools in this order:
1. **App Store Connect** — create the IAP products + an integration key
2. **RevenueCat dashboard** — wire it up to App Store Connect, create
   the entitlement, create the offering
3. **Your iPhone** — sandbox-test the full flow

Plan for ~45-60 minutes the first time, mostly waiting for App Store
Connect to save changes.

---

## Step 0 — What's already in the app code

So you know what we're matching against:

- **RevenueCat API key** in [services/purchases.ts:8](../services/purchases.ts) →
  `appl_AXIctHEXZBeWCJugllKyAWfmKvC`. This is the **public iOS SDK
  key** from your RevenueCat project. It identifies which RC project
  the app talks to. Safe to commit (it's a public key).
- **Entitlement ID** in [services/purchases.ts:9](../services/purchases.ts) →
  `pro`. The app checks `customerInfo.entitlements.active['pro']` to
  decide if the user is Pro.
- **Package types** used in [services/purchases.ts:72-82](../services/purchases.ts) →
  the app calls `offering.weekly`, `offering.annual`, `offering.lifetime`.
  RC auto-populates those when your packages use the standard package
  identifiers (`$rc_weekly`, `$rc_annual`, `$rc_lifetime`).

If RC's public API key doesn't match what's in `purchases.ts`, the
app talks to the wrong RC project. You can confirm this in RC at
**Project Settings → API Keys → Apple App Store**. If it differs,
edit the constant in `purchases.ts` to match.

---

## Step 1 — App Store Connect: create the three IAP products

Open [appstoreconnect.apple.com](https://appstoreconnect.apple.com) →
**My Apps** → **Pikpik** → left sidebar → **Monetization** →
**In-App Purchases** → **+** button.

### Product A — Pikpik Pro Weekly

- **Type:** Auto-Renewable Subscription
- **Reference Name:** `Pikpik Pro Weekly` (internal only, never shown
  to users)
- **Product ID:** `pikpik_pro_weekly`
- **Subscription Group:** click "Create New" → name it **"Pikpik Pro"**
  (this groups your weekly + yearly so iOS shows them together in the
  Manage Subscriptions screen and lets users switch between them
  without paying twice)
- **Subscription Duration:** 1 Week
- Click Save → you'll land on the product detail page

On the detail page:

- **Price:** click **Add Price** → pick your USD base price (e.g.,
  $1.99) → Apple auto-translates to every currency
- **Localizations → English (U.S.):**
  - **Display Name:** `Pikpik Pro Weekly`
  - **Description:** `Unlimited daily swipes, billed weekly. Cancel anytime.`
- **Review Information:**
  - **Screenshot:** Apple requires one. Upload any 640×920 image of
    your paywall. It can be a quick screenshot — they're checking
    that the paywall exists.
  - **Review Notes:** *(leave blank or paste your reviewer notes from
    [app-store-metadata.md](./app-store-metadata.md))*
- **Availability:** All territories ✓

> ⚠ **Important:** Mark this product to be reviewed **with the next
> app version** (there's a checkbox or it'll be implicit if you
> haven't submitted anything yet). Otherwise Apple won't approve the
> IAP until separately submitted and your paywall will show "loading"
> on launch day.

### Product B — Pikpik Pro Yearly

Same flow as Weekly, with these differences:

- **Product ID:** `pikpik_pro_yearly`
- **Subscription Group:** select the existing "Pikpik Pro" group (don't
  create a new one — the group is what enables upgrade/downgrade)
- **Subscription Duration:** 1 Year
- **Price:** e.g., $24.99
- **Display Name:** `Pikpik Pro Yearly`
- **Description:** `Unlimited daily swipes, billed yearly. Save 75% vs weekly.`

### Product C — Pikpik Pro Lifetime

- **Type:** Non-Consumable (NOT auto-renewable)
- **Product ID:** `pikpik_pro_lifetime`
- *No subscription group* — non-consumables don't belong to one
- **Price:** e.g., $49.99
- **Display Name:** `Pikpik Pro Lifetime`
- **Description:** `Unlimited daily swipes, one-time purchase. Yours forever.`

### Wait for state to flip to "Ready to Submit"

After saving each product, the state shows "Missing Metadata" until
you've completed every required field above. Once all three are
"Ready to Submit," you're good for step 2.

---

## Step 2 — App Store Connect: create the API key for RevenueCat

RC validates receipts via Apple's StoreKit. To do that, it needs API
access into App Store Connect. There are two methods — use the newer
**App Store Connect API Key** (App Specific Shared Secret is being
deprecated).

1. Top right of App Store Connect → click your profile picture →
   **Users and Access**
2. Top tabs → **Integrations**
3. Sub-tab → **App Store Connect API**
4. Section **In-App Purchase** (NOT Team Keys — different section)
5. Click **Generate In-App Purchase Key**
6. Name it `RevenueCat`
7. Click **Generate**
8. The page now shows the key. **Click "Download API Key"**. This
   `.p8` file can only be downloaded once — save it somewhere safe.
9. Also note these three values shown on the page (you'll paste them
   into RC):
   - **Issuer ID** (a UUID-looking string at the top of the page)
   - **Key ID** (next to the key you just created)
   - **The .p8 file** itself

---

## Step 3 — RevenueCat: connect to App Store Connect

Open [app.revenuecat.com](https://app.revenuecat.com) and find your
Pikpik project (or create one if it doesn't exist — name it `Pikpik`,
platform iOS).

1. Left sidebar → **Project Settings** → tab **Apps**
2. Find your iOS app entry (Bundle ID `com.curlycoder.pikpik`). If it
   doesn't exist, click **+ New** → iOS → enter bundle ID
3. Click the iOS app to open its settings
4. Section **App Store Connect API**:
   - **Issuer ID:** paste from step 2.9
   - **Key ID:** paste from step 2.9
   - **In-App Purchase Key (.p8):** upload the file from step 2.8
5. Click **Save**

RC will now do its first sync with App Store Connect. Takes
30 seconds to 2 minutes.

### Verify the public SDK key matches your code

While you're in **Project Settings**, click the **API Keys** tab.
Find the **Apple App Store** section. The key shown should start with
`appl_`.

- Compare it against the value in
  [services/purchases.ts](../services/purchases.ts) line 8:
  `const API_KEY = 'appl_AXIctHEXZBeWCJugllKyAWfmKvC';`
- **If they match:** great, nothing to do.
- **If they differ:** copy the value from RC, paste it into
  `purchases.ts`, save, commit. This will need a JS-only OTA update
  to deploy — the next `eas update --branch production` will ship it.

---

## Step 4 — RevenueCat: import the three products

1. Left sidebar → **Products** (under your app)
2. Click **Import Products** (or **+ New** if import doesn't show up)
3. RC will pull the three IAPs you created in step 1 directly from
   App Store Connect. Tick all three → **Import**

If import doesn't work (sometimes ASC's API is slow to expose new
products), create them manually:

1. **+ New Product**
2. **Store:** App Store
3. **Identifier:** `pikpik_pro_weekly` (exact match with ASC product ID)
4. **Type:** Auto-renewable subscription
5. **Duration:** 1 week
6. Save. Repeat for `pikpik_pro_yearly` (1 year) and
   `pikpik_pro_lifetime` (non-consumable).

---

## Step 5 — RevenueCat: create the `pro` entitlement

1. Left sidebar → **Entitlements**
2. **+ New Entitlement**
3. **Identifier:** `pro` (exact match with the code; lowercase, no
   spaces)
4. **Description:** `Unlimited daily swipes` (internal use only)
5. Save
6. Click into the new `pro` entitlement
7. **Attached Products** section → **+ Attach Products**
8. Tick all three: `pikpik_pro_weekly`, `pikpik_pro_yearly`,
   `pikpik_pro_lifetime`
9. Save

This is the linchpin: any purchase of any of these three products
will flip the user's `pro` entitlement to active. The app checks
`entitlements.active['pro']` and gates Pro features based on that.

---

## Step 6 — RevenueCat: create the offering

The Offering is the "menu" shown on your paywall — RC supports
multiple offerings so you can A/B test pricing later.

1. Left sidebar → **Offerings**
2. **+ New Offering**
3. **Identifier:** `default`
4. **Description:** `Pikpik Pro plans, launched v1`
5. Save
6. Click into `default` offering
7. **+ Add Package** three times, with exactly these identifiers
   (RC uses these to auto-populate `offering.weekly`,
   `offering.annual`, `offering.lifetime` which your code reads):

| Package Identifier | Product | Description |
|---|---|---|
| `$rc_weekly` | `pikpik_pro_weekly` | Weekly subscription |
| `$rc_annual` | `pikpik_pro_yearly` | Annual subscription |
| `$rc_lifetime` | `pikpik_pro_lifetime` | Lifetime purchase |

8. Back on the Offerings list, find `default` and click the
   "Make Current" button (or three-dot menu → Set as current). The
   green "Current" badge appears.

> Without "Make Current," `offerings.current` returns `null` and your
> paywall stays stuck on "Loading plans…" forever.

---

## Step 7 — Sandbox test

You need a separate **Sandbox Apple ID** because Apple won't let you
test purchases with your real one (you'd be charging yourself real
money on a test).

### Create a sandbox tester

1. App Store Connect → **Users and Access** → tab **Sandbox** →
   sub-tab **Testers**
2. **+** to add a new tester
3. Use an email Apple doesn't already know about. Easy trick: use
   `simran+sandbox@growwithnav.com` if your provider supports plus
   addressing (most do). Apple sees this as a different email but
   it forwards to your real inbox.
4. Pick a strong password — Apple makes you do 2FA on sandbox
   accounts too
5. Region: same as your storefront (e.g., Canada or US)

### Sign in on your iPhone

1. iPhone → **Settings → App Store**
2. Scroll all the way down → **Sandbox Account**
3. Sign in with the sandbox tester credentials from above

This does NOT affect your normal Apple ID for the main App Store.
The sandbox account is only used when an app initiates a purchase
flow.

### Trigger a purchase

1. Open Pikpik via TestFlight
2. Either exhaust your 50 daily swipes or go to **Settings → Upgrade to Pro**
3. The paywall now shows real prices (e.g., "$1.99 /week") instead of
   "...". **If you still see "..." here, the offering isn't set as
   Current or the entitlement isn't attached to products. Go back
   to steps 5-6.**
4. Tap a plan → tap the Continue button
5. iOS shows a system purchase sheet with a yellow **Environment:
   Sandbox** banner
6. Confirm with the sandbox account password
7. The badge in the corner flips to "PRO" — you now have unlimited
   swipes

### Verify the lifecycle

Without uninstalling:
1. Kill the app fully (swipe up, swipe Pikpik away)
2. Reopen — should still be Pro (entitlement cached in AsyncStorage
   + revalidated against RC on launch)

Now test restore:
1. Long-press Settings → About → "Version 1.0.0" → Erase All Data →
   confirm twice
2. Go through onboarding again
3. Open paywall → **Restore Purchases**
4. Pro comes back without paying again

If any of those fail, screenshot what you see and tell me. Common
failures and fixes:

| Symptom | Likely cause |
|---|---|
| Paywall shows "Loading plans…" forever | Offering not set as Current in RC |
| Paywall shows blank prices but Continue button works | Products not attached to the entitlement |
| Purchase sheet appears but purchase fails | Sandbox account not signed in on device, or product not yet "Ready to Submit" in ASC |
| Purchase succeeds but Pro doesn't activate | Entitlement ID mismatch — confirm it's exactly `pro` in both RC and `purchases.ts` |
| Restore returns "no purchases found" | Different sandbox account than the original purchase |

---

## Step 8 — Final checklist before submitting for App Review

- [ ] All 3 IAP products in App Store Connect show state **Ready to Submit**
- [ ] The next app version is set to "submit with version 1.0.0" for each
- [ ] App Store Connect → **App Information** → **App-Specific Shared
      Secret** is generated (not always required, but RC may use it as
      a fallback)
- [ ] RC dashboard shows 3 products imported, attached to entitlement
      `pro`, in offering `default` which is marked Current
- [ ] You've successfully completed a sandbox purchase + restore on a
      real device
- [ ] You've confirmed the paywall renders real prices (not "...")

Once all six boxes are ticked, you can submit Pikpik for review.

---

## What you DON'T need to do

- **Don't add a Google Play key.** You stripped Android from `app.json`,
  so you'll only configure iOS in RC. RC has a "no Android app" mode.
- **Don't create the "Apple App-Specific Shared Secret"** unless RC
  specifically asks for it as a fallback. The newer In-App Purchase
  Key from step 2 supersedes it for most setups.
- **Don't set up RC webhooks** unless you want server-side notifications
  of purchases (you don't — there's no server).
- **Don't enable RC's user identification system.** Pikpik has no
  accounts. RC's anonymous mode (the default) is what you want.

---

## Troubleshooting reference

**"This in-app purchase has already been bought" but Pro isn't active**

You purchased earlier on the same sandbox account. Apple sandbox
accounts are weird about repeat purchases of subscriptions — they'll
show as already-purchased but RC sometimes doesn't see them. Fix:
- Settings → App Store → Sandbox Account → Sign Out
- Open Pikpik → trigger paywall → tap **Restore Purchases**

**"Cannot connect to iTunes Store"**

The iOS device is in a flaky network state. Switch from cellular to
WiFi or vice versa, kill App Store + Pikpik, try again.

**RC dashboard says "App not found"**

App bundle ID mismatch. RC project's iOS app must have
`com.curlycoder.pikpik` exactly. Edit in Project Settings → Apps.

**Paywall shows old prices that don't match what you set in ASC**

ASC takes up to 24h to propagate new prices to sandbox. The price
WILL be correct in production, just not always in sandbox. Re-verify
in App Store Connect that the price is what you intended; if it is,
ignore the discrepancy in sandbox.
