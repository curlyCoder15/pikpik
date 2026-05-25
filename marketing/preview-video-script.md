# App Preview Video — Pikpik v1.0.0

App Store preview videos auto-play (muted) in the listing. They
convert about 2× better than screenshots alone. Apple's specs:

- **Length:** 15-30 seconds
- **Resolution:** 1080×1920 (portrait), 30fps
- **Audio:** optional — most plays are muted, so design for silent
- **No marketing copy that says "click", "tap", "buy"** (Apple will
  reject)
- **No prices** (they change per region)
- **Up to 3 videos**, one per device size

Target: **27 seconds.** Leaves margin if you over-shoot a beat.

---

## Storyboard

| Time | Visual | On-screen text | Notes |
|---|---|---|---|
| 0:00–0:02 | Black screen, fade in: Pikpik logo (terracotta heart with checkmark) centered. Tagline "Pick. Keep. Breathe." fades up below. | — | Cold open, no sound needed. Builds the brand mark first. |
| 0:02–0:05 | Cut to: the Home screen on a real iPhone. Stats showing 0/0/0. Tap "Start Cleansing" → transition to Swipe screen. | Text overlay top: **"Your camera roll has 8,217 photos."** | Use a real iPhone screen recording. The big number sells the problem. |
| 0:05–0:08 | First photo card appears. A finger (yours, well-lit) swipes it LEFT. Red DELETE badge flashes. Card flies off-screen. Next card appears. | Text overlay bottom: **"Left to delete."** | Show, don't tell. The gesture is the demo. |
| 0:08–0:11 | Second card. Finger swipes RIGHT. Green KEEP badge. Next card. | Text overlay bottom: **"Right to keep."** | Same rhythm. The user is learning the language. |
| 0:11–0:14 | Third card (something pretty — sunset, pet). Finger swipes UP. Yellow star badge. Heart particles burst. | Text overlay bottom: **"Up to favorite."** | The "up" gesture is the one users discover last in apps that don't show it. Highlight it. |
| 0:14–0:17 | Fast-cut montage: 6-8 swipes back-to-back, alternating left/right at 2× speed. Counter at top ticks down: 50 → 44 → 38 → 32. | Text overlay top: **"60 seconds a day."** | Speed up the playback in iMovie. The visual rhythm makes it feel addictive. |
| 0:17–0:20 | Cut to: Review screen with thumbnails of pending deletes. Camera pans across the grid. | Text overlay top: **"Pending deletes wait for you."** | Reassures the viewer that nothing is permanent. Reduces install anxiety. |
| 0:20–0:23 | Tap "Delete 12" → iOS native delete sheet appears → confirm → grid empties to a "All cleaned" state. | Text overlay top: **"Confirm. Done."** | Show the closure moment — the cleanup IS satisfying. |
| 0:23–0:26 | Cut to: Stats screen showing "247 deleted · 1.4GB freed." Numbers count up animated. | Text overlay top: **"Reclaim your phone."** | The outcome. Storage freed is the tangible win. |
| 0:26–0:27 | End card: Pikpik logo + tagline + small "Available now" pill in terracotta. | "Pick. Keep. Breathe." | Brand sign-off. |

**Total runtime: 27 seconds.**

---

## How to capture the footage

You'll need ~8 minutes of raw iPhone recording to cut down to 27
seconds. Workflow:

### 1. Prep the phone

- Have ~50 photos in the library, varied enough to look real (some
  good, some clearly-delete-able)
- Set the daily swipe counter to start at 50 (kill the app and
  reopen after midnight, or use the dev erase to reset)
- Set theme to **light mode** (looks brighter, friendlier, sells
  better than dark mode in preview videos)
- Set haptics ON (you won't hear it but the camera might capture the
  subtle screen response)
- Set wallpaper to something neutral (in case you accidentally swipe
  to the home screen)

### 2. Record the device screen, not the phone with another camera

Connect iPhone to Mac via USB cable.
**QuickTime → New Movie Recording → dropdown arrow next to record →
select iPhone as Camera + Audio source → Record.**

This gives you a clean 1170×2532 (or 1320×2868 on Pro Max)
screen-only recording. No hands, no glare, no reflections.

### 3. Record the gestures separately (optional, more polished)

If you want the "finger doing the swipe" effect like Apple's ads use,
that's a separate composite. Easiest hack: record the screen with
QuickTime as above, then in iMovie, overlay a small finger
illustration that moves left/right/up at the right moments. There are
free "finger pointer" PNG packs on the internet.

Or skip the finger entirely — most preview videos these days just
show the screen content with the swipe animation; viewers infer
the gesture.

### 4. Edit in iMovie

iMovie is free, lives on every Mac, handles 1080p portrait. Workflow:

1. New project → Movie
2. Import all your raw clips
3. Drag them to the timeline in storyboard order
4. Use the speed tool to 2× the montage segment (0:14-0:17)
5. Add text overlays via the Titles panel. Use a clean sans-serif
   (Helvetica Neue Bold) at 90pt.
6. Add a half-second fade between cuts to keep it feeling
   intentional, not jarring.
7. Export → File → 1080p 30fps

### 5. Audio (optional)

Apple's preview videos default to muted. But adding subtle audio
helps the ~30% of users who unmute:

- Background: any royalty-free lofi track at -20dB (search "lofi
  beat free download")
- A subtle "tick" sound at each swipe (search "click sound effect
  free")
- NO voiceover (you said no "tap/click" copy, voiceover usually
  triggers Apple rejection)

Keep audio under 10s of any one music sample to stay within fair-use
of free music libraries.

---

## What NOT to include

- ❌ Prices ($24.99, $1.99, etc.) — Apple rejects, prices vary by
  region
- ❌ The word "buy", "tap", "click", "free", "best", "limited time"
- ❌ Star ratings, screenshots from review sites
- ❌ Showing other apps (especially competitors)
- ❌ Showing real identifiable faces in the photos (without
  permission) — use landscapes, pets, objects
- ❌ "Coming soon" or future-tense claims
- ❌ The Apple logo, App Store icon, Apple device imagery (Apple's
  trademark guidelines)

---

## Production realism check

Total time investment:
- Prep + record raw: 30 min
- Edit in iMovie: 60-90 min for first version
- Export + upload: 10 min

You can ship a v1 video this evening. It won't be perfect. Ship it
anyway — a v1 video converts 2× better than no video, and you can
replace it with a v2 in three months once you know what users
respond to.
