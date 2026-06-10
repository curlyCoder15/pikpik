# 20 OTAs to fix a bug I introduced myself

*Or: how I spent six over-the-air updates "fixing" a problem that didn't
exist, broke video playback in the process, and finally fixed it by
reverting my own change.*

---

## The setup

[Pikpik](https://apps.apple.com/app/id6762243317) is a photo-decluttering
app for iOS. Swipe left to delete, right to keep, up to favorite. Built
on Expo SDK 54 with `expo-video` for video previews and `expo-media-library`
for photo access.

Since launching, I've shipped 30 OTA updates via EAS Update. Each one has
a one-word codename, kept in `constants/config.ts` next to a multi-line
comment explaining what shipped and why. The codenames make a roster:

> spice → salt → clove → mint → pepper → honey → flour → yeast → olive
>
> ramen → pho → pasta → tacos → gelato → tagine → kimchi → biryani →
> falafel → paella → jollof → arepa → **dosa → hummus → pierogi →**
> **ceviche → injera** → baklava → sushi → pizza

The bolded ones in the second-to-last row are the story I want to tell.

## How videos worked at first

The original code, before any of this happened, was tiny:

```tsx
function VideoCard({ uri, style }) {
  const player = useVideoPlayer(uri, p => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={style} ... />;
}

// caller:
<VideoCard uri={current.uri} style={styles.video} />
//              ^^^^^^^^^^^ this is a ph:// URI from expo-media-library
```

`current.uri` is a `ph://` URI — Apple's "PhotoKit asset" URL scheme.
Pass it to `useVideoPlayer`, and `expo-video`'s constructor under the
hood handles the rest, including downloading the file from iCloud if
the user's library is on "Optimize iPhone Storage" mode.

**This worked.** Videos played. iCloud-only videos played. Everything
played.

## pho: where the rot started

A user reported that some videos crashed the app. Console logs showed:

```
[CMSampleBufferRef] FIGSANDBOX err=-17507
```

`-17507` is `kFigSandboxError_PermissionDenied` — CoreMedia's sandbox
refusing to read the photo-library URI scheme. The internet's diagnosis:
AVFoundation can't always read `ph://` URIs directly; you should resolve
them to a `file://` path first.

I bought that diagnosis. The fix, codenamed **`pho`**:

```tsx
function VideoCard({ asset, style }) {
  const [localUri, setLocalUri] = useState<string | null>(null);

  useEffect(() => {
    MediaLibrary.getAssetInfoAsync(asset).then(info => {
      setLocalUri(info.localUri ?? null);
    });
  }, [asset.id]);

  if (!localUri) return <View style={[style, { backgroundColor: '#000' }]} />;
  return <VideoPlayerView uri={localUri} style={style} />;
}
```

Resolve the `ph://` URI to a `file:///private/var/mobile/Media/...` URI
via `getAssetInfoAsync`, then hand THAT to the player. Videos kept
working. Crashes stopped. I moved on.

What I didn't know:

1. The crashes were probably caused by the *next* OTA in the queue
   (`ramen`), which batched a `Promise.all(500)` over file-info lookups
   into chunks of 10. The memory-pressure crashes from blasting the
   native bridge with 1,000 concurrent calls were the real cause.
2. `expo-video`'s type definitions literally say PHAsset URIs are
   supported via the constructor (which `useVideoPlayer` uses):

   ```ts
   // node_modules/expo-video/build/VideoPlayer.types.d.ts
   //
   // On iOS, `PHAsset` URIs are supported, but can only be loaded using
   // the `replaceAsync` method or the default `VideoPlayer` constructor.
   ```
3. The `file://` paths returned by `PHImageManager` are fragile in recent
   iOS versions. They work — until they don't.

For a few months, they worked. Videos played. I shipped `tacos`, `kimchi`,
`biryani`, `falafel` — each adding features (still-poster fallback, iCloud
download UI, prefetching) on top of the `pho` foundation. Each one was
solving a real user-reported problem, badly, because the foundation was
already cracked.

## The drift years

Then a user reported videos weren't loading. Not the crashing kind — the
"I see the still image but it never plays" kind.

I diagnosed this as an iCloud download timing issue. The `localUri` was
sometimes `null`, sometimes set but stale. I added a polling loop to
re-fetch it:

```tsx
// dosa
useEffect(() => {
  let attempt = 0;
  const tryFetch = async () => {
    attempt++;
    const info = await MediaLibrary.getAssetInfoAsync(asset, {
      shouldDownloadFromNetwork: true,
    });
    if (info.localUri) {
      setLocalUri(info.localUri);
      return;
    }
    if (attempt < 12) setTimeout(tryFetch, 2500);
  };
  tryFetch();
}, [asset.id, retryNonce]);
```

12 retries, 2.5 seconds apart. 30-second budget. Plus a `statusChange`
listener on the player to show "Still frame only" if it errored. I
shipped this. Users reported every video now showed "Still frame only."

**`hummus`** rolled back the listener. The status listener was
false-positiving on transient `error` states that expo-video emits during
normal loading. Removed it. Now the player just sat silently doing
whatever it was doing.

The user reported videos still weren't loading. The retry pill didn't
appear, even after waiting 30 seconds.

I went to read the native code:

```swift
// node_modules/expo-media-library/ios/MediaLibraryModule.swift
private func resolveVideo(asset: PHAsset, options: AssetInfoOptions, ...) {
  videoOptions.isNetworkAccessAllowed = options.shouldDownloadFromNetwork
  PHImageManager.default().requestAVAsset(forVideo: asset, options: videoOptions) {
    asset, _, info in
    let urlAsset = asset as? AVURLAsset
    result["localUri"] = urlAsset?.url.absoluteString
    promise.resolve(result)
  }
}
```

`requestAVAsset` with `isNetworkAccessAllowed: true` **blocks**. It
doesn't return until iOS either downloads the iCloud asset or fails. For
a big video on slow wifi, that can be 1–3 minutes.

Which meant my polling loop was structural fiction. The `await` on the
first call sat there blocked the entire time. `setTimeout` for retry #2
never even got scheduled. My "30-second budget" had no clock.

**`pierogi`** restructured around a single non-blocking fetch plus an
independent give-up timer that flipped the UI to "Preview only" at 60s
regardless of fetch state. The retry pill appeared. The elapsed counter
ticked up.

The user reported the video card still just showed the still poster, no
playback, no message.

## ceviche: chasing the wrong cause

I thought I had found the regression. `kimchi` had been the OTA where I
added a still-poster `<Image />` *underneath* the `<VideoPlayerView />`
so iCloud-only videos at least showed a thumbnail. Maybe the Image's
CALayer was interfering with AVFoundation's AVPlayerLayer? A "known
AVFoundation wart" (which I had read about in some StackOverflow answer
that I should have re-read more carefully).

**`ceviche`** moved the structure so the Image only renders during
loading, and the player gets a clean view hierarchy with no sibling
underneath. I also brought back the `statusChange` listener — but this
time only treating `'error'` as terminal if the player had never reached
`'readyToPlay'`. That was supposed to filter out the transient errors
that bit me in `dosa`.

The user reported every video now showed "Still frame only" again. Same
overlay, same false positive.

Which actually told me something important: the player WAS firing
`status: 'error'` before `status: 'readyToPlay'`. Not transiently. It
was never reaching ready.

So the kimchi compositing theory was wrong. The player was failing to
load the file at the URL we were giving it.

## injera: going all the way back

The user said something I should have weighted more from the start:

> "I think it was working in the initial phase. I don't know what we
> changed."

I went back to the very first commit that introduced videos:

```bash
git show b4b5737:screens/SwipeScreen.tsx | sed -n '109,160p'
```

```tsx
function VideoCard({ uri, style }) {
  const player = useVideoPlayer(uri, player => {
    player.loop = true;
    player.muted = true;
    player.play();
  });
  return <VideoView player={player} style={style} ... />;
}

// caller:
<VideoCard uri={current.uri} style={styles.video} />
```

There it was, in the very first iteration. **Pass `current.uri` (the
`ph://` URI) directly to `useVideoPlayer`. No `getAssetInfoAsync`. No
`file://` resolution.** This worked.

And then I re-read the expo-video type definition I'd been ignoring:

> On iOS, `PHAsset` URIs are supported, but can only be loaded using the
> `replaceAsync` method or the default `VideoPlayer` constructor.

`useVideoPlayer` uses the constructor. The whole `pho` premise was wrong.
The FIGSANDBOX error I'd been "fixing" was probably the
`Promise.all(500)`-induced memory pressure that `ramen` had already
fixed independently. iOS / PhotoKit had since gotten stricter about the
`file://` URLs it returned from `PHImageManager` — so my "fix" started
silently failing.

**`injera`** reverted VideoCard to the b4b5737 version. Removed the
`getAssetInfoAsync` call. Removed the `localUri` state. Removed the
elapsed counter, the give-up timer, the iCloud loading overlay, the
polling, the retry pill, the still-poster fallback. Two component
files, ~50 lines, just like the original.

The user reported videos worked.

## What I learned

### 1. The first fix is sometimes the regression

There's a developer instinct that whenever something breaks, you look at
the most recent change. That instinct is good. But it stops at the most
recent change you remember writing — and conveniently, your own old
"fixes" get filed under "stable foundation." `pho` had been in the code
for months. I had a multi-paragraph comment explaining why it existed. It
felt load-bearing. It was the load.

### 2. "It used to work" is the most important piece of evidence

The user told me, twice, that videos worked at first. I treated this as
context. It was actually the answer. If a feature worked in your first
shipped build and doesn't now, and the only thing that changed between
then and now is your code, then **your code is the regression**, full
stop. Bisect against the working version instead of theorizing about
what might be wrong.

### 3. Read the upstream type definitions

I was passing a `file://` URI to `useVideoPlayer` for months. The
expo-video type definition that explicitly says "PHAsset URIs are
supported via the constructor" was sitting in `node_modules` the whole
time. I read it during the `injera` post-mortem, not before any of the
six OTAs I shipped trying to make `file://` URIs more reliable.

### 4. "Smart" defensive code is sometimes just lying

`dosa`'s polling loop and `pierogi`'s give-up timer and `ceviche`'s
statusChange filter were all increasingly elaborate compensations for a
URL that should never have been generated in the first place. Each one
added complexity, branches, state, edge cases. None of them addressed
the underlying issue. The fix that worked was a deletion.

### 5. Talk to your users about state, not about hypotheses

When I asked the user "do you see the retry pill after 30 seconds," they
said "it doesn't even show after 30 secs." That report cost me three more
OTAs because I interpreted it as "the UI is broken" rather than "your
mental model of when the UI appears is wrong." Sometimes "I don't see X
yet" is information about the state machine I built, not about UI bugs.

### 6. Codename your OTAs

The single most useful tool through this entire process was a one-line
constant in `constants/config.ts`:

```ts
export const BUILD_CODE = 'injera';
```

…and a multi-paragraph comment above it, in chronological order, saying
what each shipped OTA did and why. When I needed to ask the user "which
version are you on?" they could open Settings, read a single short word,
and tell me. When I came back to the codebase a week later, the comment
told me what state things were in. When I wrote this post, the comments
were the outline.

If your project ships JS over OTAs, codename your bundles. Future-you
will thank past-you.

---

## The full timeline

For anyone who wants to follow the chase commit-by-commit, here's the
sequence and what each one shipped:

| OTA | What I thought I was fixing | What I was actually doing |
|-----|-----------------------------|----------------------------|
| `pho` | FIGSANDBOX crashes on `ph://` URIs | Introducing the regression |
| `tacos` | Player created with empty source | Fixing a bug `pho` introduced |
| `kimchi` | iCloud videos show no preview | Adding a poster layer |
| `biryani` | iCloud videos don't actually play | Forcing download + prefetch |
| `falafel` | Subtle "iCloud" badge unclear | Bigger overlay |
| `dosa` | iCloud download timing | Fake polling loop |
| `hummus` | "Still frame only" on every video | Rolling back the listener |
| `pierogi` | Polling never times out | Single fetch + independent timers |
| `ceviche` | Compositing theory | Cleaner view hierarchy + smart listener |
| `injera` | **The actual regression** | **Reverting `pho`** |

If you're reading the codebase, the multi-paragraph comments in
[`constants/config.ts`](../constants/config.ts) have the full version of
each entry. They're written for future-me, and now for you.

---

*Pikpik is open source under
[Polyform Noncommercial 1.0.0](../LICENSE).*

*If this resonated, you can find Pikpik on the App Store, or read more
of the codebase on [GitHub](https://github.com/).*
