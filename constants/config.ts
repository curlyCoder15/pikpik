/**
 * Pikpik App Configuration
 */

export const CONFIG = {
  // Free tier limits
  FREE_DAILY_SWIPES: 50,
  
  // Trash
  TRASH_RETENTION_DAYS: 30,
  
  // Pro pricing
  PRO_YEARLY_PRICE: '$24.99',
  PRO_MONTHLY_EQUIV: '$2.08',
  TRIAL_DAYS: 7,
  
  // Photo loading
  PHOTOS_PER_BATCH: 20,
  PRELOAD_AHEAD: 3,
  
  // Animation
  SWIPE_THRESHOLD: 120,
  SWIPE_VELOCITY_THRESHOLD: 500,
  
  // Storage keys
  STORAGE_KEYS: {
    ONBOARDING_COMPLETE: '@pikpik/onboarding_complete',
    THEME: '@pikpik/theme',
    DAILY_SWIPES: '@pikpik/daily_swipes',
    LAST_SWIPE_DATE: '@pikpik/last_swipe_date',
    DELETED_PHOTOS: '@pikpik/deleted_photos',
    FAVED_PHOTOS: '@pikpik/faved_photos',
    KEPT_PHOTOS: '@pikpik/kept_photos',
  },
} as const;

export const BRAND = {
  name: 'Pikpik',
  tagline: 'Pick. Keep. Breathe.',
  website: 'https://pikpik.app',
  support: 'hello@pikpik.app',
} as const;

export const URLS = {
  TERMS: 'https://simransachdeva.com/pikpik/terms',
  PRIVACY: 'https://simransachdeva.com/pikpik/privacy',
  SUPPORT: 'https://simransachdeva.com/pikpik/support',
} as const;

// Build codename — bumped by hand with each OTA so the dev can tell at a
// glance which JS bundle is on a device without comparing 40-char update IDs.
// To outsiders the codename means nothing; the mapping lives in git log
// commit messages. Single short word. Past codes:
//
//   spice → light-only theme, pro-gated filters, sort fix, dedupe deletes
//   salt  → total storage freed tracking + display in Settings + Home
//   clove → swipe gesture moved to Reanimated worklets (UI-thread driven,
//           no JS bridge crossings during pan) — eliminates the swipe jitter
//   mint  → pre-render the next photo behind the current card so its image
//           decodes during the swipe, eliminating the post-swipe hiccup
//   pepper → smooth the behind-card "refresh" feeling: crossfade source
//            changes, pre-decode 2 photos ahead so cache hits beat decode
//            flashes, drop behind opacity from 0.5 → 0.35 (atmosphere not
//            distinct second photo)
//   honey  → kill the visible behind card entirely (it kept feeling like a
//            refresh no matter how soft); keep invisible pre-decode of the
//            next two photos so new-current is still instant. Edge-swipe-
//            back gesture extracted into shared <BackSwipeZone /> and
//            dropped into Settings, Review, Help (plus the existing Swipe).
//   flour  → speed: parallel asset fetch in ReviewScreen (was serial), drop
//            the bulk file-size pre-fetch in SwipeScreen.loadPhotos (was
//            10 native round-trips per load); fetch the current card's
//            size lazily in a useEffect instead. Also rename the "X left"
//            top badge to "X to review" for clarity.
//   yeast  → paginate beyond the 500-photo per-filter cap. MediaLibrary's
//            endCursor + hasNextPage drive an auto-load effect that fires
//            silently when the deck has fewer than 20 cards left. The
//            "X to review" header now shows the estimated total remaining
//            across the whole filter (totalCount - seen.size) instead of
//            capping at the loaded batch size.
//   olive  → persist the pending-delete queue to AsyncStorage so it survives
//            app close (was in-memory only — closing the app silently lost
//            every queued photo and they couldn't be re-reviewed because
//            they were already marked seen in SQLite). Also preserve the
//            queue + stats when iOS's native delete prompt is cancelled.
//
// When you publish the next `eas update`, change this constant first, then
// commit, then run `eas update --branch production`.
export const BUILD_CODE = 'olive';
