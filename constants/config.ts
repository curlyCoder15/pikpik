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
  website: 'https://pikpikapp.com',
  support: 'thepikpikapp@gmail.com',
} as const;

export const URLS = {
  TERMS: 'https://pikpikapp.com/terms',
  PRIVACY: 'https://pikpikapp.com/privacy',
  SUPPORT: 'https://pikpikapp.com/support',
} as const;

// Build codename — bumped by hand with each OTA so the dev can tell at a
// glance which JS bundle is on a device without comparing 40-char update IDs.
// To outsiders the codename means nothing; the mapping lives in git log
// commit messages. Single short word.
//
// THEME (early builds): kitchen pantry — spice, salt, clove, mint, pepper,
//   honey, flour, yeast, olive. olive was the bridge to the next theme.
//
// THEME (current): best foods worldwide — iconic dishes / staples spread
//   across continents, single short word, instantly recognizable. Roster
//   below is a rough order; pick whatever fits the change's vibe.
//     ramen   (Japan)         · pasta   (Italy)     · tacos   (Mexico)
//     kimchi  (Korea)         · biryani (India)     · falafel (Levant)
//     paella  (Spain)         · jollof  (W. Africa) · pho     (Vietnam)
//     gelato  (Italy)         · tagine  (Morocco)   · arepa   (Venezuela)
//     dosa    (South India)   · baklava (Turkey)    · hummus  (Middle East)
//     ceviche (Peru)          · injera  (Ethiopia)  · pierogi (Poland)
//     sushi   (Japan)         · pizza   (Italy)
//
// Past codes, with what each shipped:
//   spice  → light-only theme, pro-gated filters, sort fix, dedupe deletes
//   salt   → total storage freed tracking + display in Settings + Home
//   clove  → swipe gesture moved to Reanimated worklets (UI-thread pan)
//   mint   → pre-render the next photo behind the current card
//   pepper → crossfade behind source + 2-ahead pre-decode + lower opacity
//   honey  → kill visible behind card; back-swipe on Settings/Review/Help
//   flour  → parallel review fetch, lazy current-card size, "X to review"
//   yeast  → paginate via endCursor — fixes the 500-photo per-filter cap
//   olive  → persist delete queue + preserve queue/stats on iOS cancel
//   ramen  → top-level <ErrorBoundary /> for JS crash visibility (shows
//            error + stack + component stack on a screen the user can
//            screenshot). Batch file-size lookups in chunks of 10 instead
//            of Promise.all(500) — fixes "crashes when reviewing pending
//            deletes" and "crashes when sorting videos by file size" by
//            keeping native bridge memory low.
//   pho    → VideoCard now resolves the real file:// localUri via
//            getAssetInfoAsync before instantiating useVideoPlayer.
//            Passing ph:// URIs directly to the player was triggering
//            FIGSANDBOX err=-17507 (CoreMedia sandbox refusing to read
//            the photo-library URI scheme) — visible in Console.app
//            device logs, manifested as video card crashes on real
//            devices.
//   pasta  → batch the bytes-credit fetch in App.tsx handleConfirmDelete.
//            ramen batched the file-info fetches in SwipeScreen and
//            ReviewScreen, but the bytes-credit calc in App.tsx still
//            did Promise.all over the entire delete queue without
//            chunking. Tap-Delete on a 30+ photo queue fired 60+
//            concurrent native calls and crashed the device. Now in
//            chunks of 10 same as everywhere else.
//   tacos  → fix videos staying black after pho. pho called
//            useVideoPlayer(localUri ?? '', ...) on first render, but
//            useVideoPlayer captures the source ARGUMENT only on the
//            first call — passing '' meant the player was created
//            sourceless and never recovered when localUri arrived.
//            Split VideoCard into loader + VideoPlayerView so the inner
//            player component is only mounted once a real URI exists,
//            so its useVideoPlayer gets the real URI on first render.
//            Plus key={asset.id} so React fully remounts per asset.
//   gelato → polish: "Clear" button at the end of the filter row that
//            resets all filters (date/size/media type/sort/album) to
//            defaults in one tap. Only shows when something's actually
//            non-default. Plus a new <LoadingPulse /> component that
//            "breathes" the heart-check logo (scale 0.85↔1.05 on a
//            slow ease) used wherever we were showing static "Loading"
//            text — feels alive, on theme with the "Breathe" tagline,
//            and runs on the UI thread via Reanimated so it stays
//            smooth while JS is busy fetching.
//   tagine → bump auto-pagination threshold from 20 to 50 so the deck
//            keeps a comfortable buffer (helps videos especially —
//            each card "spends" slower, chasing pagination at the
//            bottom felt laggy at 20). Plus a dedicated empty-state
//            for size filter when no items match ("No matches for
//            this size" + hint about iCloud) instead of the misleading
//            "You did it" copy that fired regardless of why the deck
//            was empty.
//   kimchi → video poster fallback. VideoCard now ALWAYS renders the
//            asset's still / first frame via expo-image (ph:// works
//            for posters even though it fails for AVFoundation
//            playback). VideoPlayerView overlays on top once localUri
//            resolves. Solves: iCloud-only videos that never had a
//            localUri so they stayed as a black card forever after
//            tacos. Now they still don't play but the content shows.
//            Also smooths the brief moment between mount and player
//            load — instead of black → video, it's still → video.
//   biryani → make iCloud videos actually play. Three changes:
//             1. Explicit shouldDownloadFromNetwork:true on the
//                getAssetInfoAsync call so iOS pulls the video from
//                iCloud if it's not on disk. (Default on paper, but
//                being explicit guards against any version drift.)
//             2. Prefetch the NEXT video's localUri the moment the
//                current card becomes current, so the iCloud download
//                starts while the user is still on the current card.
//                By the time they swipe over, the file is already on
//                disk and the player just plays.
//             3. Real feedback on the card: small spinner badge while
//                we're fetching, "iCloud · preview only" cloud badge
//                if the fetch finishes without a localUri (genuinely
//                not available — no signal / iCloud disabled / etc.).
//   falafel → clearer messaging for iCloud-only videos. The corner
//             badge from biryani was too subtle — users would see
//             the still poster and think the app was broken because
//             playback never started. Replaced with a centered card
//             overlay with a dim background tint, an iCloud icon, a
//             "Preview only" title, and copy explaining what's
//             happening + how to fix it ("Connect to wifi to play").
//             Loading state mirrors the same layout with a spinner
//             so users see motion. Plus a new "Videos & iCloud"
//             section in the Help screen explaining iOS's "Optimize
//             iPhone Storage" feature and how to switch to
//             "Download and Keep Originals" if they want every video
//             to play instantly.
//   paella → ReviewScreen scales to 10K+ delete queues. Was loading
//            every queued asset's info upfront, even after ramen's
//            batching (linear in queue size — ~1 minute to render
//            a 10K queue). Now uses a per-cell ReviewThumbnail that
//            lazily fetches its own getAssetInfoAsync on mount.
//            FlatList virtualization (initialNumToRender=24,
//            windowSize=5, removeClippedSubviews) means only ~30 cells
//            ever exist at once regardless of queue size — same
//            render time for 10 items or 10,000.
//   jollof → iOS delete prompt now appears INSTANTLY regardless of
//            queue size. handleConfirmDelete used to block on a
//            batched bytes-credit summation across every queued
//            asset (pasta). For 10K items that was ~60 seconds of
//            silence before the iOS prompt appeared. Now:
//            (1) deleteAssetsAsync is fired first — prompt appears
//                in <100ms;
//            (2) a sampled bytes estimate runs in parallel — looks
//                at first 20 IDs, averages their file size,
//                extrapolates to queue length. Always ~200ms.
//            User confirms iOS prompt after a few seconds of reading,
//            estimate has long since resolved, the "Storage freed"
//            stat is credited within ~30% of actual. Speed wins.
//   arepa  → stop "Documents and Data" from ballooning to 10+ GB.
//            Root cause: every Image in SwipeScreen + ReviewScreen
//            was rendered with cachePolicy="memory-disk", so
//            expo-image kept a decoded copy of every photo the user
//            ever swiped past in its on-disk cache forever. For a
//            user who's reviewed 10K+ photos that meant the cache
//            literally held a thumbnail for every photo in their
//            library. Three changes:
//            (1) Flip all 5 Image instances to cachePolicy="memory"
//                so the cache lives in RAM only — iOS auto-evicts
//                under memory pressure, nothing accumulates on disk.
//            (2) New "Storage → Clear Image Cache" row in Settings
//                wired to expo-image's clearDiskCache + clearMemoryCache.
//                This is what users on pre-arepa builds need to reclaim
//                the gigabytes already on disk.
//            (3) handleEraseAllData also clears the image cache, so
//                "Erase All Data" actually leaves the device looking
//                like a fresh install on disk too — not just on
//                screen.
//   dosa   → some videos never load. biryani / falafel did a single
//            getAssetInfoAsync({ shouldDownloadFromNetwork: true })
//            call — but iOS often returns localUri:null on that call
//            because the iCloud download is QUEUED, not done. We never
//            re-asked, so videos sat on "Preview only" forever even
//            though the file would have arrived a few seconds later.
//            Also: no listener on the player itself, so a file that
//            DID land but couldn't be decoded just left a black card.
//            Three changes:
//            (1) Poll. VideoCard now re-tries getAssetInfoAsync every
//                2.5s up to 12 times (~30s budget) until a localUri
//                arrives. Background iCloud downloads get picked up
//                automatically — no user action needed.
//            (2) Listen for player errors. VideoPlayerView subscribes
//                to statusChange on the player and bubbles status=
//                'error' to the parent, which falls through to the
//                preview-only card with caption "Couldn't play this
//                video — iOS couldn't decode it."
//            (3) Tap-to-retry. The preview-only / player-error card
//                is now a TouchableOpacity with a visible "Retry"
//                pill. Tap → reset state, restart the poll loop. One
//                tap turns a dead end into a recoverable case.
//   hummus → dosa change #2 was wrong and noisy. expo-video emits
//            status='error' for transient loading states on plenty of
//            normal videos (not just genuine decode failures), so the
//            "Couldn't play this video — iOS couldn't decode it"
//            overlay fired for MOST videos that would have played
//            perfectly a moment later. Rolled it back: VideoPlayerView
//            no longer subscribes to statusChange, and VideoCard no
//            longer carries a playerErrored state. Genuine decode
//            failures (rare) now show as a black player area on top
//            of the still poster — honest about the state instead of
//            falsely claiming everything failed. dosa changes #1
//            (polling) and #3 (tap-to-retry) are unchanged.
//   pierogi → dosa's polling was structurally broken. I'd assumed
//             getAssetInfoAsync({ shouldDownloadFromNetwork: true })
//             returned immediately with localUri:null when iCloud
//             wasn't done, and counted on my setTimeout retries to
//             catch the file later. But the iOS native code
//             (PHImageManager.requestAVAsset, isNetworkAccessAllowed:
//             true) BLOCKS until the download completes or fails —
//             for an old iCloud video that's 1–3 minutes. While the
//             await was sitting on the first attempt, my setTimeout
//             never fired. So "30-second polling budget" was fiction;
//             retries never ran, fall-through to preview-only never
//             ran, retry pill never appeared. Replaced the polling
//             architecture with:
//             (1) One fetch. Let iOS do its thing.
//             (2) Independent ticking interval that updates an
//                 elapsed-seconds counter shown in the UI, so users
//                 see progress while the native call is blocked.
//             (3) Independent 60-second give-up timer that flips the
//                 UI to "Preview only" — but does NOT cancel the
//                 in-flight fetch. Big videos that resolve at 90s or
//                 120s still swap to the player when they land.
//             (4) Retry pill visible from second 1 in BOTH loading
//                 and preview-only states, so users don't have to
//                 wait 60s to try again.
//             (5) "From iCloud · NNs" badge with cloud icon next to
//                 the spinner, plus a smaller hint underneath: "Swipe
//                 past anytime — iCloud keeps downloading in the
//                 background." Removes the "is this stuck?" anxiety.
//   ceviche → real suspected regression from KIMCHI: from kimchi
//             onward, the still-poster Image was stacked UNDERNEATH
//             VideoPlayerView so iCloud-only videos always showed
//             something. But AVPlayerLayer + a CALayer-backed Image
//             in the same View can make iOS silently no-op the video
//             render — known AVFoundation wart. User-visible effect:
//             video card shows just the still poster, no playback,
//             no error message. Three changes:
//             (1) Clean hierarchy when the player is up. If localUri
//                 is set AND the player hasn't failed, render
//                 VideoPlayerView as the SOLE child — no Image
//                 underneath. (Tacos-style.) The Image only renders
//                 while we're still fetching or after a player
//                 failure, where it's the right thing to show.
//             (2) Smart statusChange listener. dosa fired onFailed on
//                 ANY status='error'; hummus removed it because it
//                 false-positived on transient errors. This time we
//                 track whether the player EVER reached 'readyToPlay'.
//                 Only treat 'error' as terminal if it fires BEFORE
//                 that — transient blips after success are ignored.
//                 Plus a 10s backup timeout for hangs that never
//                 emit error.
//             (3) New "Still frame only" overlay when the player
//                 genuinely fails. Tells user "iOS couldn't play
//                 this here but the still is real — decide from the
//                 poster." With retry pill.
//   injera → ceviche fired "Still frame only" on every video — which
//            meant the player was never reaching readyToPlay even
//            with a clean view hierarchy. So the problem wasn't the
//            compositing. Went all the way back to the b4b5737 first
//            iteration and found: the ORIGINAL code passed the raw
//            ph:// URI directly to useVideoPlayer. No
//            getAssetInfoAsync, no file:// resolution. expo-video's
//            own type defs confirm PHAsset URIs are officially
//            supported via the VideoPlayer constructor (which
//            useVideoPlayer uses under the hood). So pho's "fix"
//            was probably the real regression all along — the
//            crashes pho thought it was fixing were almost
//            certainly the Promise.all memory-pressure crashes that
//            ramen actually fixed. Recent iOS / PhotoKit behavior
//            apparently made the file:// URLs we got from
//            PHImageManager fragile, so the player started silently
//            failing to load them.
//            Reverted VideoCard to b4b5737-style: pass asset.uri
//            (the ph:// URI) directly to useVideoPlayer. Dropped
//            the localUri fetch, elapsed counter, give-up timer,
//            iCloud loading overlays — iOS handles iCloud download
//            inside the player when given a ph:// URI. The
//            statusChange listener stays for genuine failure
//            detection, and we keep the still-poster +
//            "Still frame only" retry fallback for that case.
//            Backup timeout bumped to 30s so iCloud-only videos
//            have time to download via the player itself before
//            we declare failure.
//   baklava → size filter spun forever for sparse-match libraries.
//             Root cause: loadPhotos did batchFetchSizes over all
//             500 photos in a batch BEFORE filtering and rendering.
//             For a user whose library has matches at 1-in-1000
//             rate, every page fetched 50+ seconds of size lookups,
//             yielded zero matches, deck stayed empty, auto-
//             pagination fired, another 50 seconds of zero matches,
//             etc. — 1–3 minute spinner with no signal.
//             Three changes:
//             (1) Streaming. New streamScanSizes helper fetches
//                 sizes in batches of 10 and calls onMatch(asset)
//                 inline as each match is found. First match appears
//                 in ~1s, not 50s. Deck builds up while we keep
//                 scanning.
//             (2) Live scan progress. New scanProgress state
//                 ({ checked, matched, complete }) updates after
//                 every batch. While the deck is empty and we're
//                 still scanning, the empty state shows "Checked
//                 X photos · found Y matches so far" so users see
//                 real progress.
//             (3) Budget cap. SIZE_SCAN_BUDGET = 5000. Auto-
//                 pagination stops once we've scanned 5000 photos.
//                 Empty state switches to "Scanned 5000 photos,
//                 found N matches. Try a smaller size range or
//                 filter by album / date." Better to fail honestly
//                 than spin forever.
//             Also fixes a stale-data race: scanGenerationRef bumps
//             on every loadPhotos so an in-flight scan whose filters
//             have since changed aborts on its next isCancelled
//             check instead of writing into the new state.
//   sushi  → two small adds:
//            (1) Video loading pill. While the video player is
//                downloading the file from iCloud (no readyToPlay
//                yet), show a small black pill at the top of the
//                video card: "From iCloud · NNs" with "may take up
//                to 30 seconds" underneath, plus a spinner. Hides
//                the moment status hits readyToPlay. Users know
//                what's happening AND that there's a 30s expected
//                window so they're not staring at black wondering.
//            (2) New "Huge" size filter for >100MB. Splits the
//                existing "Large" bucket (was just >10MB) into:
//                Huge (>100MB) for the really big stuff — mostly
//                videos and RAW photos — and Large (10–100MB)
//                for the middle. Both compose with mediaType=video
//                if user wants "large videos only".
//   pizza  → two polish features users asked for:
//            (1) Mute toggle on video cards. Default still muted
//                (matches setup) but now a small speaker button at
//                the top-right of the video card lets users unmute
//                if they want to hear what's in a video before
//                deciding. State is local to VideoPlayerView, kept
//                in sync with player.muted via a useEffect.
//            (2) Full-screen photo viewer with pinch-zoom. The deck
//                renders photos at contentFit="cover" which crops
//                wide / tall photos. New ImageViewerModal opens
//                with contentFit="contain" (shows the whole image)
//                plus pinch-to-zoom and pan-when-zoomed via
//                Reanimated + gesture-handler. Triggered by a small
//                expand-icon button at top-right of photo cards.
//                Pinch is clamped to 1×–6× (no inverted pinch, no
//                pixel-mush at extreme zoom). Modal blocks the
//                underlying swipe gesture; close via X button.
//
// === NEW THEME: best drinks worldwide ===
// pizza was the last entry in the foods roster. From here on the
// codenames are iconic drinks across continents, single short word.
// Rough roster, pick by vibe:
//   espresso (Italy)   · matcha   (Japan)    · masala (India, chai)
//   horchata (Mexico)  · mezcal   (Mexico)   · mojito (Cuba)
//   sake     (Japan)   · arak     (Levant)   · soju  (Korea)
//   yerba    (Argentina, mate)   · bourbon  (US)  · sangria (Spain)
//   rooibos  (S. Africa)         · pisco    (Peru) · negroni (Italy)
//   tonic    (UK)      · prosecco (Italy)    · aperol  (Italy)
//
//   espresso → App Store launch prep. (1) URLs (terms, privacy,
//              support) now point at the dedicated marketing site
//              (pikpikapp.com) instead of simransachdeva.com/pikpik.
//              (2) New "Legal" section in Settings with Privacy
//              Policy and Terms of Use rows that open the
//              authoritative versions in Safari. Apple's review
//              guidelines require accessible privacy + terms links
//              from any paid app, especially auto-renewing
//              subscriptions; this is what satisfies that.
//   matcha   → typo / domain corrections. The actual purchased
//              domain is pikpikapp.com (not pikpik.app — that was
//              my assumption shipped in espresso), and the support
//              email is thepikpikapp@gmail.com (not hello@<domain>).
//              Updated URLS, BRAND.website, BRAND.support, and
//              SettingsScreen.handleContact (mailto: target) to
//              match. No behaviour change beyond what the user sees
//              when they tap a Settings link.
//   masala   → clean splash sequence. Pre-masala the launch went:
//              orange-with-blob-circles native splash (with logo +
//              name + tagline baked into the PNG) → white screen
//              flash with "Downloading 100%…" in a grey bar from
//              expo-updates → JS SplashScreen rendering the SAME
//              logo + name + tagline with a 2-second hardcoded
//              wait → home. Three different splash states, two of
//              them ugly, in ~3.5 seconds. Fixed:
//              (1) New splash asset (assets/splash.png +
//                  splash-icon.png): cream #FAF5EF background
//                  matching the in-app theme, just the heart
//                  logo centered, no decorative blobs, no baked
//                  text. The cream background eliminates color
//                  flash when JS mounts.
//              (2) ExpoSplashScreen.preventAutoHideAsync() at
//                  module load + hideAsync() inside an effect
//                  that fires the moment isReady flips true.
//                  This holds the NATIVE splash up until the
//                  first real screen is ready to render — kills
//                  the white "Downloading…" flash in the middle.
//              (3) Drop the in-app SplashScreen render entirely.
//                  The 2-second wait is gone; we go straight to
//                  home or onboarding the instant state is
//                  hydrated. Net launch feels ~2s faster.
//              REQUIRES BINARY REBUILD: the splash PNGs are native
//              assets, can't ship via OTA.
//
// When you publish the next `eas update`, change this constant first, then
// commit, then run `eas update --branch production`.
export const BUILD_CODE = 'masala';
