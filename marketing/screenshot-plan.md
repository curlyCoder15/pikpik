# Screenshot plan — Pikpik v1.0.0

You need **three sets** of screenshots, one per required device size.
For each set, you'll capture the same five screens with the same five
overlays — just on different-sized devices.

> Apple now allows uploading only the largest size (6.9" iPhone 17 Pro
> Max) and they'll auto-downsize for smaller devices. **Recommended:
> capture once at 6.9" and let Apple scale.** This saves you two
> capture sessions. If a downscaled screenshot looks bad, only then
> capture that specific size manually.

---

## Required sizes (in priority order)

| Size | Device | Resolution | Required? |
|---|---|---|---|
| 6.9" | iPhone 17 Pro Max | 1320 × 2868 | ✅ **YES — required** |
| 6.7" | iPhone 16 Plus / 15 Pro Max | 1290 × 2796 | optional (auto-downsized) |
| 6.5" | iPhone 11 Pro Max | 1242 × 2688 | optional (auto-downsized) |
| 5.5" | iPhone 8 Plus | 1242 × 2208 | only if you support iOS 15 on iPhone 8 — Pikpik does, but the auto-downsized version is usually fine |

**My recommendation: just capture the 6.9" set well.**

---

## The five shots (in this order — order matters; first one is the
hero)

### Shot 1 — The hero shot: "Tinder for your camera roll"

**What to capture:**
- SwipeScreen with a real photo card mid-swipe to the LEFT (delete)
- The red "DELETE" badge visible in the top-left of the card
- Pick a photo card image that's clearly a "should-delete" candidate —
  e.g., a blurry food photo, a screenshot, a duplicate. Avoid faces
  (App Store reviewers can be weird about model releases).
- Daily-swipe counter visible in the top bar showing something like
  "37 left"

**Headline overlay copy (top of screenshot, above the card):**
> # Swipe left.
> Photos you'll never look at again — gone.

**Why this shot first:** the swipe gesture IS the product. Anyone
scrolling the App Store sees this in 0.3 seconds and understands the
entire app. Don't make them work for it.

---

### Shot 2 — Swipe right to keep

**What to capture:**
- SwipeScreen with a photo card mid-swipe to the RIGHT
- The green "KEEP" badge visible in the top-right of the card
- Pick a photo of a meaningful moment — a sunset, a pet, a family
  silhouette (no clear faces). The contrast with shot 1 sells the
  emotional binary: trash vs treasure.

**Headline copy:**
> # Swipe right.
> The ones that made you stop scrolling.

---

### Shot 3 — Pending deletes review screen

**What to capture:**
- ReviewScreen with 9-12 thumbnails in the 3-column grid
- The bottom action bar visible: "Keep All" + "Delete 12"
- Use varied photo thumbnails so the grid looks lived-in

**Headline copy:**
> # Nothing's lost
> until you say so.

**Why this shot:** addresses the #1 objection ("what if I delete
something by accident?"). Removes purchase friction in the App Store
listing itself, before they even install.

---

### Shot 4 — The filter row + smart targeting

**What to capture:**
- SwipeScreen with the filter row showing — date filter set to
  "2019", media type set to videos (camera icon highlighted), size
  filter showing ">10MB"
- The photo card behind shows a large file size badge ("18.2 MB")
- Daily counter visible

**Headline copy:**
> # Hunt the storage hogs.
> Old. Huge. Forgotten.

**Why this shot:** explains the "smart cleanup" angle that makes
Pikpik more than "swipe randomly through everything."

---

### Shot 5 — Privacy / open-source promise

**What to capture:**
- A custom marketing graphic, NOT an in-app screen. Same dimensions
  (1320 × 2868) but a designed graphic with:
  - Big text top half: "Your photos never leave your phone."
  - Sub-text middle: "No accounts. No server. No analytics. Open
    source on GitHub."
  - Small icons row at the bottom: shield, lock, code brackets — or
    just a screenshot of the GitHub repo with a "Source code →"
    label
- Use your terracotta brand color as the background, cream/peach
  accents.

**Headline copy** (incorporated into the graphic itself, not a
separate overlay):
> # Built so you can see exactly what it does.

**Why this shot:** privacy as a feature. Differentiates from the
dozens of "free photo cleaner" apps that secretly upload everything
to a server somewhere. This shot will convert privacy-conscious users
into installers more reliably than any other.

---

## Headline overlay style spec

**Font:** Use a serif for the headline (matches your in-app Georgia /
Fraunces typography). Inter or SF Pro for the sub-line.

**Sizes:**
- Headline: 72-96pt
- Sub-line: 28-36pt

**Position:** Top 1/3 of the screenshot. Leave the bottom 2/3 for the
actual phone-screen content.

**Color:** White text on terracotta (`#D4522A`) for shots 1, 3, 5.
White text on charcoal (`#1A1310`) for shots 2, 4. Alternating bg
colors makes the carousel feel rhythmic when users scroll.

**Padding:** 100pt from top of screenshot canvas, 80pt left/right
gutter.

---

## Tooling — fastest way to actually make these

I told you I can't generate images. Here are the three sane paths,
ranked by speed:

### Option A (recommended for v1): Hotpot AI App Store Screenshot
Free at https://hotpot.ai/templates/app-store-screenshot. Upload your
device screenshot, pick a template, type your headline, download.
20 minutes per set if you've prepped the device screenshots.

### Option B: Figma Community templates
Search "App Store Screenshot template" in Figma. Pick one with iPhone
Pro Max frame, drop your screenshots inside the device frame, edit the
overlay text. Free, more control, takes ~1 hour first time.

### Option C: Rotato
Mac app, $29 one-time, lets you put screenshots inside 3D-rotated
device mockups. Looks more premium but takes longer to learn. Skip
for v1; consider for v2 when you have evidence the app converts.

---

## Capture workflow on a real iPhone

For shots 1, 2, 4 you need real swipe-in-progress moments. The trick:

1. Connect iPhone to Mac via cable, open **QuickTime → New Movie
   Recording → click the dropdown arrow next to record → select your
   iPhone as the camera and microphone source.**
2. Record video of your swipes.
3. Scrub through the video, pause on the exact frame you want, and
   take a screenshot of the QuickTime window. **OR** use iOS
   Screen Recording (Control Center) and extract frames after.

For shots 3 it's a static screen — just swipe-left enough photos
beforehand so the queue is populated, then take a regular iOS
screenshot (Volume Up + Side button on Face ID iPhones).

For shot 5 it's a designed graphic in Figma/Canva, not a phone
capture.

---

## Order to upload in App Store Connect

Apple shows them left-to-right in the listing carousel. The order
the visitor scrolls is exactly the order you upload. Don't shuffle —
shot 1 must be first; it's load-bearing for conversion.

1. Hero swipe-left (red DELETE badge)
2. Swipe-right (green KEEP badge)
3. Review queue (Nothing's lost until you say so)
4. Filters (Hunt the storage hogs)
5. Privacy promise (Built so you can see exactly what it does)
