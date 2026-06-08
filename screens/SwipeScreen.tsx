import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Ionicons } from '@expo/vector-icons';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import * as FileSystem from 'expo-file-system/legacy';
import * as Haptics from 'expo-haptics';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { typography, spacing, radius } from '../constants/tokens';
import { CONFIG } from '../constants/config';
import { AlbumPickerModal, AlbumWithCover } from '../components/AlbumPickerModal';
import { DateFilterModal, DateFilter, getDateFilterLabel, getDateRange } from '../components/DateFilterModal';
import { SizeFilterModal, SizeFilter, getSizeFilterLabel, formatFileSize } from '../components/SizeFilterModal';
import { BackSwipeZone } from '../components/BackSwipeZone';
import { LoadingPulse } from '../components/LoadingPulse';
import { useColors } from '../hooks/useColors';
import * as db from '../database/db';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;
const CARD_HEIGHT = CARD_WIDTH * (4 / 3);
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.22;
const SWIPE_OUT_DURATION = 180;
const FILTERS_STORAGE_KEY = '@pikpik/swipe_filters';
// Cap concurrent native file-info round-trips. The previous version did
// Promise.all over 500 assets which on a real device meant ~1000 concurrent
// native calls (getAssetInfoAsync + FileSystem.getInfoAsync per asset).
// That OOMed / blocked the UI thread long enough to look like a crash,
// especially for videos. Batching 10 at a time keeps peak memory low and
// lets the UI breathe between batches.
const FILE_INFO_BATCH_SIZE = 10;

/**
 * Fetches per-asset file size info in chunks of FILE_INFO_BATCH_SIZE rather
 * than firing all native calls at once. Returns assets enriched with
 * fileSize where available.
 */
async function batchFetchSizes<T extends MediaLibrary.Asset>(
  assets: T[]
): Promise<Array<T & { fileSize?: number }>> {
  const results: Array<T & { fileSize?: number }> = [];
  for (let i = 0; i < assets.length; i += FILE_INFO_BATCH_SIZE) {
    const batch = assets.slice(i, i + FILE_INFO_BATCH_SIZE);
    const batchResults = await Promise.all(
      batch.map(async (asset) => {
        try {
          const info = await MediaLibrary.getAssetInfoAsync(asset);
          const localUri = info.localUri ?? asset.uri;
          const fileInfo = await FileSystem.getInfoAsync(localUri);
          return { ...asset, fileSize: fileInfo.exists ? fileInfo.size : undefined };
        } catch {
          return { ...asset, fileSize: undefined };
        }
      })
    );
    results.push(...batchResults);
  }
  return results;
}

type PersistedFilters = {
  album: AlbumWithCover | null;
  date: DateFilter;
  size: SizeFilter;
  sort: 'newest' | 'oldest';
  mediaType: 'all' | 'photo' | 'video';
};

interface AssetWithInfo extends MediaLibrary.Asset {
  fileSize?: number;
}

interface SwipeScreenProps {
  onBack: () => void;
  swipesLeft: number;
  onSwipe: (action: 'delete' | 'keep' | 'fave', assetId?: string, creationTime?: number) => void;
  onCancelDelete: (count: number) => void;
  hapticsEnabled?: boolean;
  toDeleteIds: string[];
  setToDeleteIds: React.Dispatch<React.SetStateAction<string[]>>;
  isPro: boolean;
  onShowPaywall: () => void;
}

// Video card. Resolves the real file:// localUri via MediaLibrary's
// getAssetInfoAsync (passing the raw ph:// URI to AVFoundation triggers
// FIGSANDBOX err=-17507 — see pho), then renders the inner player.
//
// Split into two components for a specific reason: useVideoPlayer captures
// its source argument on the FIRST render only. Subsequent renders with a
// different source do NOT update the existing player; to swap the source
// later you'd have to call player.replace(). Previous version used
// useVideoPlayer(localUri ?? '', ...) so on first mount the player was
// created with '' as its source and never recovered when the URI arrived
// — every video card stayed black. Now the inner player component is only
// mounted once a real URI exists, so its useVideoPlayer call gets the real
// URI on first render.
//
// ceviche: real-suspected regression. From kimchi onward we layered the
// still-poster Image UNDERNEATH the VideoPlayerView. The intent was that
// iCloud-only videos always show a poster, even when playback fails.
// But AVPlayerLayer + a CALayer-backed Image in the same View can make
// iOS silently no-op the video render — a known AVFoundation wart. Fix:
//   • If we have a localUri, render the VideoPlayerView as the sole
//     child (tacos-style hierarchy, no Image underneath).
//   • If we DON'T have a localUri yet, show the Image poster + the
//     loading / preview-only overlay on top — this is where the iCloud
//     fallback messaging lives.
//   • If the player fails to decode (status='error' before reaching
//     'readyToPlay', OR 10s timeout without ready), drop the player and
//     fall back to Image + a "Still frame only" overlay so the user
//     knows what state they're in and can decide keep / delete from the
//     still alone.
//
// Why this won't repeat hummus's false-positive: the listener only
// treats status='error' as terminal if the player NEVER reached
// 'readyToPlay'. Transient errors after a successful load → ignored.
//
// Carries pierogi's architecture intact: single fetch, independent
// elapsed counter, independent give-up timer, always-visible retry pill.
const GIVE_UP_MS = 60_000;     // After this, switch UI to preview-only,
                               // but keep the in-flight fetch alive.
const PLAYER_READY_TIMEOUT_MS = 10_000;  // ceviche: if the player hasn't
                                          // reached readyToPlay in this
                                          // long, treat it as failed.

function VideoCard({ asset, style }: { asset: MediaLibrary.Asset; style: any }) {
  const [localUri, setLocalUri] = useState<string | null>(null);
  // `gaveUp` flips at GIVE_UP_MS regardless of fetch state. UI uses this
  // to switch from "Loading from iCloud" to "Preview only" copy.
  const [gaveUp, setGaveUp] = useState(false);
  // Wall-clock seconds since the fetch started. Drives the "12s"
  // indicator on the loading card.
  const [elapsed, setElapsed] = useState(0);
  // Bumped by the tap-to-retry handler to re-trigger the fetch effect
  // without unmounting the whole card.
  const [retryNonce, setRetryNonce] = useState(0);
  // ceviche: set when the player either errors before reaching ready, or
  // times out at PLAYER_READY_TIMEOUT_MS without reaching ready. When
  // true we unmount VideoPlayerView and fall back to the Image poster
  // + "Still frame only" overlay.
  const [playerFailed, setPlayerFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLocalUri(null);
    setGaveUp(false);
    setElapsed(0);
    setPlayerFailed(false);

    const startedAt = Date.now();

    // Elapsed-seconds ticker. Runs independently of the fetch so the UI
    // updates even while the native call is blocked on iCloud.
    const tickTimer = setInterval(() => {
      if (cancelled) return;
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    // Independent give-up timer. After GIVE_UP_MS, the UI flips to the
    // preview-only state — but the fetch promise is NOT cancelled. If
    // iOS eventually resolves with a localUri (large videos on slow
    // wifi can take 2–3 minutes), we still swap to the player.
    const giveUpTimer = setTimeout(() => {
      if (!cancelled) setGaveUp(true);
    }, GIVE_UP_MS);

    // Single fetch. shouldDownloadFromNetwork: true makes iOS pull the
    // video from iCloud if it's not already on disk. This call blocks
    // (in native land) until iCloud either delivers or fails.
    MediaLibrary.getAssetInfoAsync(asset, { shouldDownloadFromNetwork: true })
      .then((info) => {
        if (cancelled) return;
        if (info.localUri) {
          setLocalUri(info.localUri);
        }
      })
      .catch(() => {
        // Swallow — UI is already showing loading or preview-only
        // based on the timers above. Retry button covers recovery.
      });

    return () => {
      cancelled = true;
      clearInterval(tickTimer);
      clearTimeout(giveUpTimer);
    };
  }, [asset.id, retryNonce]);

  const handleRetry = useCallback(() => {
    setRetryNonce((n) => n + 1);
  }, []);

  const handlePlayerFailed = useCallback(() => {
    setPlayerFailed(true);
  }, []);

  // ceviche: when the URI is set and the player hasn't failed, render
  // VideoPlayerView as the sole child of the card — NO Image underneath.
  // This is the tacos-era view hierarchy that worked. AVPlayerLayer is
  // happier without a CALayer-backed Image sibling underneath it.
  if (localUri && !playerFailed) {
    return (
      <View style={style}>
        <VideoPlayerView
          uri={localUri}
          style={StyleSheet.absoluteFill}
          onFailed={handlePlayerFailed}
        />
      </View>
    );
  }

  // Otherwise we show the poster + an overlay describing the state.
  // Three sub-states:
  //   1. playerFailed = true → "Still frame only" (player couldn't play)
  //   2. !localUri && !gaveUp → "From iCloud · NNs" loading card
  //   3. !localUri && gaveUp  → "Preview only" — fetch still running in BG
  return (
    <View style={style}>
      <Image
        source={{ uri: asset.uri }}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        cachePolicy="memory"
      />
      {playerFailed ? (
        <TouchableOpacity
          style={videoOverlayStyles.centerOverlay}
          onPress={handleRetry}
          activeOpacity={0.85}
        >
          <View style={videoOverlayStyles.centerCard}>
            <Ionicons name="alert-circle-outline" size={28} color="#fff" />
            <Text style={videoOverlayStyles.centerTitle}>Still frame only</Text>
            <Text style={videoOverlayStyles.centerText}>
              iOS couldn't play this video here, but the still is real —
              decide keep / delete from the poster. Tap to retry.
            </Text>
            <View style={videoOverlayStyles.retryPill}>
              <Ionicons name="refresh" size={12} color="#fff" />
              <Text style={videoOverlayStyles.retryPillText}>Retry</Text>
            </View>
          </View>
        </TouchableOpacity>
      ) : !gaveUp ? (
        <View style={videoOverlayStyles.centerOverlay}>
          <View style={videoOverlayStyles.centerCard}>
            <ActivityIndicator size="small" color="#fff" />
            <View style={videoOverlayStyles.iCloudRow}>
              <Ionicons name="cloud-outline" size={14} color="#fff" />
              <Text style={videoOverlayStyles.centerText}>
                From iCloud · {elapsed}s
              </Text>
            </View>
            <Text style={videoOverlayStyles.centerSubtleText}>
              Swipe past anytime — iCloud keeps downloading in the background.
            </Text>
            <TouchableOpacity
              onPress={handleRetry}
              style={videoOverlayStyles.retryPill}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh" size={12} color="#fff" />
              <Text style={videoOverlayStyles.retryPillText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={videoOverlayStyles.centerOverlay}>
          <View style={videoOverlayStyles.centerCard}>
            <Ionicons name="cloud-outline" size={28} color="#fff" />
            <Text style={videoOverlayStyles.centerTitle}>Preview only</Text>
            <Text style={videoOverlayStyles.centerText}>
              Still pulling from iCloud — connect to wifi or tap Retry.
              We'll keep trying in the background.
            </Text>
            <TouchableOpacity
              onPress={handleRetry}
              style={videoOverlayStyles.retryPill}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh" size={12} color="#fff" />
              <Text style={videoOverlayStyles.retryPillText}>Retry</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
}

const videoOverlayStyles = StyleSheet.create({
  centerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  centerCard: {
    backgroundColor: 'rgba(0,0,0,0.7)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    alignItems: 'center',
    gap: 6,
    maxWidth: 260,
  },
  centerTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  centerText: {
    color: '#fff',
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.9,
    lineHeight: 17,
  },
  // pierogi: row with the cloud icon next to the elapsed counter.
  iCloudRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  // pierogi: smaller, dimmer hint text under the spinner so users know
  // they're not stuck — swiping past is fine.
  centerSubtleText: {
    color: '#fff',
    fontSize: 11,
    textAlign: 'center',
    opacity: 0.6,
    lineHeight: 15,
    marginTop: 2,
    maxWidth: 220,
  },
  // dosa: tap-to-retry affordance on the preview-only / player-error
  // overlay. Without this pill the card looks tappable only to people
  // who guess that touching anything on screen does something. The pill
  // makes the action obvious without dominating the card.
  retryPill: {
    marginTop: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  retryPillText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});

function VideoPlayerView({
  uri,
  style,
  onFailed,
}: {
  uri: string;
  style: any;
  onFailed: () => void;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  // ceviche: re-enable statusChange listener, but smarter than dosa.
  //
  // The dosa version fired onFailed on ANY status='error' event, which
  // false-positived because expo-video emits transient 'error' states
  // during normal loading on plenty of videos. hummus rolled it back.
  //
  // The fix: track whether the player EVER reached 'readyToPlay'. Only
  // treat 'error' as terminal if it fires BEFORE that point. A blip
  // after the video successfully loaded → harmless transient → ignore.
  // No-blip-no-ready-just-stuck → 10s backup timeout fires onFailed.
  //
  // onFailed is wrapped in a ref so we never re-subscribe on parent
  // re-renders.
  const everReadyRef = useRef(false);
  const onFailedRef = useRef(onFailed);
  onFailedRef.current = onFailed;

  useEffect(() => {
    let cancelled = false;
    everReadyRef.current = false;

    // Backup: if 10s elapses without reaching readyToPlay, assume the
    // player is hung / can't decode and bubble the failure. This catches
    // the silent-fail case where the player never even emits an error.
    const failureTimer = setTimeout(() => {
      if (!cancelled && !everReadyRef.current) {
        onFailedRef.current();
      }
    }, PLAYER_READY_TIMEOUT_MS);

    const sub = player.addListener('statusChange', (payload) => {
      if (cancelled) return;
      if (payload.status === 'readyToPlay') {
        // Player is live. Cancel the failure timer; from here on we
        // ignore status='error' as transient.
        everReadyRef.current = true;
        clearTimeout(failureTimer);
      } else if (payload.status === 'error' && !everReadyRef.current) {
        // Terminal: errored before ever loading. Bubble up.
        clearTimeout(failureTimer);
        onFailedRef.current();
      }
    });

    return () => {
      cancelled = true;
      clearTimeout(failureTimer);
      sub.remove();
    };
  }, [player]);

  return (
    <VideoView
      player={player}
      style={style}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

export function SwipeScreen({ 
  onBack, 
  swipesLeft, 
  onSwipe, 
  onCancelDelete, 
  hapticsEnabled = true,
  toDeleteIds,
  setToDeleteIds,
  isPro,
  onShowPaywall,
}: SwipeScreenProps) {
  const t = useColors();
  const insets = useSafeAreaInsets();
  
  const [assets, setAssets] = useState<AssetWithInfo[]>([]);
  const [seenIds, setSeenIds] = useState<Set<string>>(new Set());
  const [hasPermission, setHasPermission] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [totalInAlbum, setTotalInAlbum] = useState(0);
  
  const [showAlbumPicker, setShowAlbumPicker] = useState(false);
  const [showDateFilter, setShowDateFilter] = useState(false);
  const [showSizeFilter, setShowSizeFilter] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState<AlbumWithCover | null>(null);
  const [dateFilter, setDateFilter] = useState<DateFilter>({ type: 'all' });
  const [sizeFilter, setSizeFilter] = useState<SizeFilter>({ type: 'all' });
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [mediaType, setMediaType] = useState<'all' | 'photo' | 'video'>('all');
  const [filtersHydrated, setFiltersHydrated] = useState(false);

  // Pagination — MediaLibrary returns at most `first: 500` per call. We use
  // the endCursor it returns to fetch the next batch when the deck runs low,
  // so the user can review the entire filtered set, not just the first 500.
  const [endCursor, setEndCursor] = useState<string | undefined>(undefined);
  const [hasMore, setHasMore] = useState(false);
  const [isPaginating, setIsPaginating] = useState(false);
  
  // Reanimated shared values — written from the UI thread by the gesture
  // worklet, read by the animated style worklets. No JS bridge crossings
  // mid-swipe, which is what kills the previous PanResponder+Animated build.
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const swipingLock = useRef(false);
  
  const current = assets[0] ?? null;
  // The deck pre-mounts two photos ahead. `next` is the visible behind card
  // (dim, slightly smaller). `afterNext` is an invisible Image that decodes
  // assets[2] into expo-image's memory cache so when the deck slices and
  // `next` becomes `current`, the new behind slot displays an already-
  // decoded photo — no fresh decode flash, just a smooth crossfade.
  const next = assets[1] ?? null;
  const afterNext = assets[2] ?? null;
  const canSwipe = isPro || swipesLeft > 0;
  const isVideo = current?.mediaType === 'video';

  useEffect(() => { checkPermission(); }, []);

  // Hydrate persisted filter state on mount so the screen remembers what the
  // user picked across navigations.
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(FILTERS_STORAGE_KEY);
        if (raw) {
          const f = JSON.parse(raw) as Partial<PersistedFilters>;
          if (f.album !== undefined) setSelectedAlbum(f.album);
          if (f.date) setDateFilter(f.date);
          if (f.size) setSizeFilter(f.size);
          if (f.sort) setSortOrder(f.sort);
          if (f.mediaType) setMediaType(f.mediaType);
        }
      } catch {}
      setFiltersHydrated(true);
    })();
  }, []);

  // Persist filter state on change (only after hydration so the initial
  // defaults don't overwrite the saved values).
  useEffect(() => {
    if (!filtersHydrated) return;
    const payload: PersistedFilters = {
      album: selectedAlbum,
      date: dateFilter,
      size: sizeFilter,
      sort: sortOrder,
      mediaType,
    };
    AsyncStorage.setItem(FILTERS_STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [filtersHydrated, selectedAlbum, dateFilter, sizeFilter, sortOrder, mediaType]);

  // Only load photos once filters are hydrated, to avoid a wasted load with
  // default filters followed by a second load with persisted filters.
  useEffect(() => {
    if (hasPermission && filtersHydrated) loadPhotos();
  }, [hasPermission, filtersHydrated, selectedAlbum, sortOrder, dateFilter, sizeFilter, mediaType]);
  useEffect(() => {
    // Prefetch next images (not videos)
    if (assets.length > 1) {
      const nextPhotos = assets.slice(1, 5).filter(a => a.mediaType === 'photo');
      if (nextPhotos.length > 0) {
        Image.prefetch(nextPhotos.map(a => a.uri));
      }
    }
  }, [assets]);

  // Auto-pagination. When the deck has fewer than 50 unseen items but the
  // library has more batches available, silently fetch the next batch and
  // append. Threshold is 50 (not 20) so we always have a comfortable buffer
  // — videos especially benefit from this because each card is "spent"
  // slower, and chasing pagination right at the bottom can feel laggy.
  // Uses a ref to call the latest closure so the effect's deps stay short.
  const loadMoreRef = useRef<() => Promise<void>>(async () => {});
  loadMoreRef.current = async () => {
    if (isPaginating || !hasMore || !endCursor) return;
    setIsPaginating(true);
    try {
      const dateRange = getDateRange(dateFilter);

      let mediaTypeFilter: MediaLibrary.MediaTypeValue | MediaLibrary.MediaTypeValue[];
      if (mediaType === 'photo') {
        mediaTypeFilter = MediaLibrary.MediaType.photo;
      } else if (mediaType === 'video') {
        mediaTypeFilter = MediaLibrary.MediaType.video;
      } else {
        mediaTypeFilter = [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video];
      }

      const queryOptions: MediaLibrary.AssetsOptions = {
        first: 500,
        after: endCursor,
        album: selectedAlbum ?? undefined,
        mediaType: mediaTypeFilter,
        sortBy: [[MediaLibrary.SortBy.creationTime, sortOrder === 'oldest']],
      };
      if (dateRange) {
        queryOptions.createdAfter = dateRange.start;
        queryOptions.createdBefore = dateRange.end;
      }

      const result = await MediaLibrary.getAssetsAsync(queryOptions);
      setEndCursor(result.endCursor);
      setHasMore(result.hasNextPage);

      let newUnseen = result.assets.filter(
        (a) => !seenIds.has(a.id) && !toDeleteIds.includes(a.id)
      );

      // Apply size filter to the new batch if active
      if (sizeFilter.type !== 'all') {
        const assetsWithInfo = await batchFetchSizes(newUnseen);
        newUnseen = assetsWithInfo.filter((a) => {
          if (!a.fileSize) return false;
          if (sizeFilter.minBytes && a.fileSize < sizeFilter.minBytes) return false;
          if (sizeFilter.maxBytes && a.fileSize > sizeFilter.maxBytes) return false;
          return true;
        });
      }

      setAssets((prev) => [...prev, ...(newUnseen as AssetWithInfo[])]);
    } catch (e) {
      console.log('Pagination error:', e);
    } finally {
      setIsPaginating(false);
    }
  };

  useEffect(() => {
    if (
      !isLoading &&
      !isPaginating &&
      filtersHydrated &&
      hasMore &&
      assets.length < 50
    ) {
      loadMoreRef.current();
    }
  }, [assets.length, hasMore, isLoading, isPaginating, filtersHydrated]);

  // Lazy fetch of the current card's file size for the size badge. Runs only
  // when current changes to a photo we haven't sized yet. Replaces the old
  // bulk pre-fetch in loadPhotos that ran for the first 10 assets.
  useEffect(() => {
    if (!current || current.mediaType !== 'photo' || current.fileSize !== undefined) return;
    const id = current.id;
    (async () => {
      try {
        const info = await MediaLibrary.getAssetInfoAsync(current);
        const localUri = info.localUri ?? current.uri;
        const fileInfo = await FileSystem.getInfoAsync(localUri);
        if (!fileInfo.exists) return;
        setAssets((prev) => {
          // Race protection — only patch if this is still the head of the deck.
          if (prev[0]?.id !== id) return prev;
          return [{ ...prev[0], fileSize: fileInfo.size }, ...prev.slice(1)];
        });
      } catch {
        // Asset went away (deleted externally) or no localUri — silently skip.
      }
    })();
  }, [current?.id]);

  // Prefetch the next video's localUri while the user is still looking at the
  // current card. For iCloud-only videos, getAssetInfoAsync triggers the
  // download — which can take seconds — and that download starts NOW instead
  // of when the user swipes to the next card. By the time VideoCard mounts
  // for `next`, the file is already on disk and useVideoPlayer can play it
  // immediately. Fire-and-forget; we don't use the result.
  useEffect(() => {
    if (next?.mediaType !== 'video') return;
    MediaLibrary.getAssetInfoAsync(next, { shouldDownloadFromNetwork: true })
      .catch(() => {});
  }, [next?.id]);

  const checkPermission = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    setHasPermission(status === 'granted');
    if (status !== 'granted') setIsLoading(false);
  };

  const loadPhotos = async () => {
    setIsLoading(true);
    try {
      const dateRange = getDateRange(dateFilter);
      
      // Determine media type
      let mediaTypeFilter: MediaLibrary.MediaTypeValue | MediaLibrary.MediaTypeValue[];
      if (mediaType === 'photo') {
        mediaTypeFilter = MediaLibrary.MediaType.photo;
      } else if (mediaType === 'video') {
        mediaTypeFilter = MediaLibrary.MediaType.video;
      } else {
        mediaTypeFilter = [MediaLibrary.MediaType.photo, MediaLibrary.MediaType.video];
      }
      
      const queryOptions: MediaLibrary.AssetsOptions = {
        first: 500,
        album: selectedAlbum ?? undefined,
        mediaType: mediaTypeFilter,
        // MediaLibrary's second arg is `ascending`. ascending=true → oldest
        // first; ascending=false → newest first. Previously this was inverted,
        // so "Newest" showed oldest first and vice versa.
        sortBy: [[MediaLibrary.SortBy.creationTime, sortOrder === 'oldest']],
      };
      
      if (dateRange) {
        queryOptions.createdAfter = dateRange.start;
        queryOptions.createdBefore = dateRange.end;
      }
      
      const result = await MediaLibrary.getAssetsAsync(queryOptions);
      setTotalInAlbum(result.totalCount);
      // Remember the cursor + whether more batches exist, so the auto-load
      // effect below can fetch beyond the first 500 when the deck runs low.
      setEndCursor(result.endCursor);
      setHasMore(result.hasNextPage);

      // Get seen IDs from database
      let seen: Set<string>;
      if (dateRange) {
        seen = await db.getSeenPhotoIdsInRange(dateRange.start, dateRange.end, selectedAlbum?.id);
      } else {
        seen = await db.getSeenPhotoIds(selectedAlbum?.id);
      }
      setSeenIds(seen);
      
      // Filter out seen photos and photos in delete queue
      let unseen = result.assets.filter(a => 
        !seen.has(a.id) && !toDeleteIds.includes(a.id)
      );
      
      // Get file sizes for size filtering — batched to avoid blasting the
      // native bridge with 500 parallel calls on a real device.
      if (sizeFilter.type !== 'all') {
        const assetsWithInfo = await batchFetchSizes(unseen);
        unseen = assetsWithInfo.filter(a => {
          if (!a.fileSize) return false;
          if (sizeFilter.minBytes && a.fileSize < sizeFilter.minBytes) return false;
          if (sizeFilter.maxBytes && a.fileSize > sizeFilter.maxBytes) return false;
          return true;
        });
      } else {
        // sizeFilter is 'all' — do NOT bulk pre-fetch file sizes. The previous
        // version fetched info for the first 10 assets here, which added
        // hundreds of ms to every loadPhotos call. The current card's size is
        // now fetched lazily in a useEffect below when it becomes visible.
      }
      
      setAssets(unseen);
    } catch (e) { console.log('Error loading photos:', e); }
    finally { setIsLoading(false); }
  };

  const triggerHaptic = (type: 'delete' | 'keep' | 'fave') => {
    if (!hapticsEnabled) return;
    Haptics.impactAsync(
      type === 'delete' ? Haptics.ImpactFeedbackStyle.Medium :
      type === 'keep' ? Haptics.ImpactFeedbackStyle.Heavy :
      Haptics.ImpactFeedbackStyle.Light
    );
  };

  // Spring config tuned for snappy snap-back when the user releases mid-swipe.
  const SNAP_SPRING = { damping: 18, stiffness: 200, mass: 0.6 };

  const onSwipeComplete = useCallback(async (direction: 'left' | 'right' | 'up', asset: AssetWithInfo) => {
    // Reset shared values for the next card. Writes from JS marshal to the
    // UI thread; by the time React renders the next current asset, the
    // transform is back at (0, 0).
    translateX.value = 0;
    translateY.value = 0;
    swipingLock.current = false;

    const action: 'delete' | 'keep' | 'fave' =
      direction === 'left' ? 'delete' : direction === 'right' ? 'keep' : 'fave';

    triggerHaptic(action);

    await db.markPhotoSeen(asset.id, action, selectedAlbum?.id ?? null, asset.creationTime);
    setSeenIds(prev => new Set([...prev, asset.id]));

    setAssets(prev => prev.slice(1));

    // Note: toDeleteIds is appended in App.tsx's handleSwipe (via the onSwipe
    // callback below). We used to also append here, which caused every
    // left-swipe to add the asset twice to the queue.
    onSwipe(action, asset.id, asset.creationTime);
  }, [selectedAlbum, onSwipe, hapticsEnabled]);

  // Called from the button row (Delete/Keep/Fave) — fires a withTiming on the
  // shared values and bridges back to onSwipeComplete when the animation lands.
  const forceSwipe = useCallback((direction: 'left' | 'right' | 'up', asset: AssetWithInfo) => {
    if (!asset || swipingLock.current) return;
    if (!canSwipe) { onShowPaywall(); return; }
    swipingLock.current = true;

    const targetX = direction === 'right' ? SCREEN_WIDTH : direction === 'left' ? -SCREEN_WIDTH : 0;
    const targetY = direction === 'up' ? -SCREEN_HEIGHT * 0.5 : 0;

    translateX.value = withTiming(targetX, { duration: SWIPE_OUT_DURATION }, (finished) => {
      if (finished) runOnJS(onSwipeComplete)(direction, asset);
    });
    translateY.value = withTiming(targetY, { duration: SWIPE_OUT_DURATION });
  }, [canSwipe, onShowPaywall, onSwipeComplete]);

  const handleSelectAlbum = (album: AlbumWithCover | null) => {
    setSelectedAlbum(album);
    setAssets([]);
  };

  const handleSelectDateFilter = (filter: DateFilter) => {
    setDateFilter(filter);
    setAssets([]);
  };

  const handleSelectSizeFilter = (filter: SizeFilter) => {
    setSizeFilter(filter);
    setAssets([]);
  };

  const cycleMediaType = () => {
    setMediaType(prev => {
      if (prev === 'all') return 'photo';
      if (prev === 'photo') return 'video';
      return 'all';
    });
    setAssets([]);
  };

  // True if any filter is off its default. Drives the visibility of the
  // "Clear" button — we hide it when there's nothing to clear.
  const anyFilterActive =
    dateFilter.type !== 'all' ||
    sizeFilter.type !== 'all' ||
    mediaType !== 'all' ||
    sortOrder !== 'newest' ||
    selectedAlbum !== null;

  const clearAllFilters = () => {
    setDateFilter({ type: 'all' });
    setSizeFilter({ type: 'all' });
    setMediaType('all');
    setSortOrder('newest');
    setSelectedAlbum(null);
    setAssets([]);
  };

  // The whole gesture runs on the UI thread as a worklet — onUpdate writes
  // to shared values, onEnd makes the swipe-out / snap-back decision and
  // bridges back to JS only at the end. Memoized on [current, canSwipe] so
  // the worklet always closes over the latest values.
  const cardSwipeGesture = useMemo(() =>
    Gesture.Pan()
      .onUpdate((e) => {
        'worklet';
        translateX.value = e.translationX;
        translateY.value = e.translationY;
      })
      .onEnd((e) => {
        'worklet';
        if (!current) return;

        const dx = e.translationX;
        const dy = e.translationY;
        const isSwipeAttempt = (dy < -90 && Math.abs(dx) < 80) || Math.abs(dx) > SWIPE_THRESHOLD;

        if (isSwipeAttempt && !canSwipe) {
          translateX.value = withSpring(0, SNAP_SPRING);
          translateY.value = withSpring(0, SNAP_SPRING);
          runOnJS(onShowPaywall)();
          return;
        }

        // Up — favorite
        if (dy < -90 && Math.abs(dx) < 80) {
          translateY.value = withTiming(-SCREEN_HEIGHT * 0.5, { duration: SWIPE_OUT_DURATION }, (finished) => {
            if (finished) runOnJS(onSwipeComplete)('up', current);
          });
          return;
        }
        // Right — keep
        if (dx > SWIPE_THRESHOLD) {
          translateX.value = withTiming(SCREEN_WIDTH, { duration: SWIPE_OUT_DURATION }, (finished) => {
            if (finished) runOnJS(onSwipeComplete)('right', current);
          });
          return;
        }
        // Left — delete
        if (dx < -SWIPE_THRESHOLD) {
          translateX.value = withTiming(-SCREEN_WIDTH, { duration: SWIPE_OUT_DURATION }, (finished) => {
            if (finished) runOnJS(onSwipeComplete)('left', current);
          });
          return;
        }
        // Snap back
        translateX.value = withSpring(0, SNAP_SPRING);
        translateY.value = withSpring(0, SNAP_SPRING);
      }),
    [current, canSwipe, onSwipeComplete, onShowPaywall]
  );

  const handleButton = (action: 'delete' | 'keep' | 'fave') => {
    if (!current) return;
    if (!canSwipe) {
      onShowPaywall();
      return;
    }
    forceSwipe(action === 'delete' ? 'left' : action === 'keep' ? 'right' : 'up', current);
  };

  // Animated styles run as worklets on the UI thread — no bridge crossings
  // on each frame. interpolate() maps the live translateX/Y into rotation
  // and overlay opacity.
  const cardStyle = useAnimatedStyle(() => {
    const rotation = interpolate(
      translateX.value,
      [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
      [-10, 0, 10],
      Extrapolation.CLAMP
    );
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { rotate: `${rotation}deg` },
      ],
    };
  });

  const deleteBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [-SCREEN_WIDTH * 0.18, 0], [1, 0], Extrapolation.CLAMP),
  }));
  const keepBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateX.value, [0, SCREEN_WIDTH * 0.18], [0, 1], Extrapolation.CLAMP),
  }));
  const faveBadgeStyle = useAnimatedStyle(() => ({
    opacity: interpolate(translateY.value, [-120, -40], [1, 0], Extrapolation.CLAMP),
  }));

  const progress = ((CONFIG.FREE_DAILY_SWIPES - swipesLeft) / CONFIG.FREE_DAILY_SWIPES) * 100;
  const albumName = selectedAlbum?.title ?? 'All Photos';
  // When more batches exist, show an estimate of total unseen across the
  // whole filtered set (not just what's loaded into the deck). The estimate
  // is totalCount - seen.size — slightly approximate (doesn't subtract the
  // delete queue's overlap with this filter or photos failing the size
  // filter), but accurate enough as a header signal and no longer caps at
  // the batch size. When all batches are loaded, show the exact loaded count.
  const unseenCount = hasMore
    ? Math.max(0, totalInAlbum - seenIds.size)
    : assets.length;
  const dateLabel = getDateFilterLabel(dateFilter);
  const sizeLabel = getSizeFilterLabel(sizeFilter);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <TouchableOpacity style={styles.albumSelector} onPress={() => setShowAlbumPicker(true)}>
          <Text style={[styles.headerTitle, { color: t.text }]} numberOfLines={1}>{albumName}</Text>
          <Ionicons name="chevron-down" size={18} color={t.textMuted} />
        </TouchableOpacity>
        {toDeleteIds.length > 0 ? (
          <View style={[styles.trashBadge, { backgroundColor: t.error }]}>
            <Ionicons name="trash" size={14} color="#fff" />
            <Text style={styles.trashCount}>{toDeleteIds.length}</Text>
          </View>
        ) : <View style={{ width: 40 }} />}
      </View>

      {/* Filter row. Date + Size are Pro-only — tapping them when free opens
          the paywall instead of the filter modal. */}
      <View style={styles.controlsRow}>
        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: t.surface }]}
          onPress={() => (isPro ? setShowDateFilter(true) : onShowPaywall())}
        >
          <Ionicons name="calendar-outline" size={14} color={dateFilter.type !== 'all' ? t.terracotta : t.textSub} />
          <Text style={[styles.filterText, { color: dateFilter.type !== 'all' ? t.terracotta : t.textSub }]}>
            {dateLabel}
          </Text>
          {!isPro && <Ionicons name="lock-closed" size={10} color={t.textMuted} style={styles.lockIcon} />}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.filterButton, { backgroundColor: t.surface }]}
          onPress={() => (isPro ? setShowSizeFilter(true) : onShowPaywall())}
        >
          <Ionicons name="cloud-outline" size={14} color={sizeFilter.type !== 'all' ? t.terracotta : t.textSub} />
          <Text style={[styles.filterText, { color: sizeFilter.type !== 'all' ? t.terracotta : t.textSub }]}>
            {sizeLabel}
          </Text>
          {!isPro && <Ionicons name="lock-closed" size={10} color={t.textMuted} style={styles.lockIcon} />}
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.filterButton, { backgroundColor: mediaType !== 'all' ? `${t.terracotta}20` : t.surface }]} 
          onPress={cycleMediaType}
        >
          <Ionicons 
            name={mediaType === 'video' ? 'videocam' : mediaType === 'photo' ? 'image' : 'albums'} 
            size={14} 
            color={mediaType !== 'all' ? t.terracotta : t.textSub} 
          />
        </TouchableOpacity>
        
        <TouchableOpacity
          style={[styles.sortButton, { backgroundColor: t.surface }]}
          onPress={() => setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest')}
        >
          <Ionicons name={sortOrder === 'newest' ? 'arrow-down' : 'arrow-up'} size={14} color={t.textSub} />
        </TouchableOpacity>

        {/* Clear-all button. Only appears when at least one filter is off
            its default — keeps the row uncluttered otherwise. */}
        {anyFilterActive && (
          <TouchableOpacity
            style={[styles.clearButton, { backgroundColor: `${t.terracotta}15` }]}
            onPress={clearAllFilters}
          >
            <Ionicons name="close-circle" size={14} color={t.terracotta} />
            <Text style={[styles.filterText, { color: t.terracotta }]}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Stats row */}
      <View style={styles.statsRow}>
        <View style={[styles.unseenBadge, { backgroundColor: t.surface }]}>
          <Text style={[styles.unseenText, { color: t.textSub }]}>{unseenCount} to review</Text>
        </View>
        
        <View style={styles.progressContainer}>
          {isPro ? (
            <View style={[styles.proBadge, { backgroundColor: t.terracotta }]}>
              <Ionicons name="infinite" size={12} color="#fff" />
            </View>
          ) : (
            <>
              <Text style={[styles.progressValue, { color: swipesLeft <= 5 ? t.error : t.textSub }]}>
                {swipesLeft}
              </Text>
              <View style={[styles.progressBar, { backgroundColor: t.surface }]}>
                <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: swipesLeft <= 5 ? t.error : t.terracotta }]} />
              </View>
            </>
          )}
        </View>
      </View>

      <View style={styles.cardContainer}>
        {isLoading ? (
          <View style={[styles.placeholder, { backgroundColor: t.surface }]}>
            <LoadingPulse label="Pulling up your photos…" />
          </View>
        ) : !hasPermission ? (
          <View style={[styles.placeholder, { backgroundColor: t.surface }]}>
            <Ionicons name="lock-closed" size={48} color={t.textMuted} />
            <Text style={{ color: t.text, marginTop: 16, fontWeight: '600', textAlign: 'center' }}>
              Photos are locked
            </Text>
            <Text style={[styles.emptySubtext, { color: t.textMuted }]}>
              Open Settings → Pikpik → Photos and turn on All Photos so the deck has something to show.
            </Text>
          </View>
        ) : !current ? (
          (isPaginating || hasMore) ? (
            <View style={[styles.placeholder, { backgroundColor: t.surface }]}>
              <LoadingPulse label="Loading more photos…" />
            </View>
          ) : (
          <View style={[styles.placeholder, { backgroundColor: t.surface }]}>
            <Ionicons name="leaf-outline" size={48} color={t.success} />
            <Text style={{ color: t.text, marginTop: 16, fontWeight: '600' }}>
              {totalInAlbum === 0
                ? 'Nothing here yet'
                : sizeFilter.type !== 'all'
                ? 'No matches for this size'
                : 'You did it.'}
            </Text>
            <Text style={[styles.emptySubtext, { color: t.textMuted }]}>
              {totalInAlbum === 0
                ? `No ${mediaType !== 'all' ? mediaType + 's' : 'photos'} match these filters. Try a different album or date.`
                : sizeFilter.type !== 'all'
                ? `No ${mediaType !== 'all' ? mediaType + 's' : 'photos'} in this view match the size you picked. Try a different range, or download iCloud photos so we can read their size.`
                : `Every photo in this view is sorted. Pick another album or year to keep going.`}
            </Text>
            <View style={styles.emptyActions}>
              <TouchableOpacity 
                style={[styles.emptyButton, { backgroundColor: t.surface, borderWidth: 1, borderColor: t.border }]} 
                onPress={() => setShowAlbumPicker(true)}
              >
                <Ionicons name="images-outline" size={16} color={t.text} />
                <Text style={[styles.emptyButtonText, { color: t.text }]}>Album</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.emptyButton, { backgroundColor: t.surface, borderWidth: 1, borderColor: t.border }]} 
                onPress={() => setShowDateFilter(true)}
              >
                <Ionicons name="calendar-outline" size={16} color={t.text} />
                <Text style={[styles.emptyButtonText, { color: t.text }]}>Date</Text>
              </TouchableOpacity>
            </View>
          </View>
          )
        ) : (
          <View style={styles.deck}>
            <Animated.View style={[styles.badge, styles.badgeLeft, deleteBadgeStyle]}>
              <Text style={styles.badgeText}>DELETE</Text>
            </Animated.View>
            <Animated.View style={[styles.badge, styles.badgeRight, keepBadgeStyle]}>
              <Text style={styles.badgeText}>KEEP</Text>
            </Animated.View>
            <Animated.View style={[styles.badge, styles.badgeTop, faveBadgeStyle]}>
              <Text style={styles.badgeText}>FAV ⭐</Text>
            </Animated.View>

            {/* Invisible pre-decode of the next two photos. Mounted at full
                card size so expo-image decodes them at full resolution; the
                wrapper View has opacity 0 + pointerEvents none, so the user
                never sees them. Goal: by the time the user swipes the
                current card off, assets[1] is already in expo-image's
                in-memory bitmap cache and the new current renders instantly.
                We pre-decode two ahead because rapid swipes can race past
                a single pre-decode. Photos only — mounting a VideoView
                would start the player loading.
                Note: no visible "behind card" anymore. The previous version
                showed assets[1] as a dim preview behind the active card,
                which made the slice feel like a "refresh" on every swipe
                (the behind photo had to change to assets[2]). Killing the
                visible preview removes that perception entirely. */}
            {next && next.mediaType === 'photo' && (
              <View style={styles.preheatSink} pointerEvents="none">
                <Image
                  source={{ uri: next.uri }}
                  style={styles.image}
                  contentFit="cover"
                  cachePolicy="memory"
                  priority="low"
                  recyclingKey={next.id}
                />
              </View>
            )}
            {afterNext && afterNext.mediaType === 'photo' && (
              <View style={styles.preheatSink} pointerEvents="none">
                <Image
                  source={{ uri: afterNext.uri }}
                  style={styles.image}
                  contentFit="cover"
                  cachePolicy="memory"
                  priority="low"
                  recyclingKey={afterNext.id}
                />
              </View>
            )}

            <GestureDetector gesture={cardSwipeGesture}>
              <Animated.View style={[styles.card, cardStyle]}>
              {isVideo ? (
                <VideoCard key={current.id} asset={current} style={styles.video} />
              ) : (
                <Image source={{ uri: current.uri }} style={styles.image} contentFit="cover" cachePolicy="memory" />
              )}
              
              <View style={styles.photoInfo}>
                <View style={styles.photoInfoLeft}>
                  {isVideo && (
                    <View style={[styles.videoBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                      <Ionicons name="videocam" size={12} color="#fff" />
                      <Text style={styles.videoDuration}>{formatDuration(current.duration)}</Text>
                    </View>
                  )}
                  <Text style={styles.photoDate}>
                    {new Date(current.creationTime).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                  </Text>
                </View>
                {current.fileSize && (
                  <View style={[styles.sizeBadge, { backgroundColor: 'rgba(255,255,255,0.2)' }]}>
                    <Text style={styles.sizeText}>{formatFileSize(current.fileSize)}</Text>
                  </View>
                )}
              </View>
              </Animated.View>
            </GestureDetector>
          </View>
        )}
      </View>

      <View style={styles.hints}>
        <Text style={[styles.hintText, { color: t.error }]}>← Delete</Text>
        <Text style={[styles.hintText, { color: t.warning }]}>↑ Fave</Text>
        <Text style={[styles.hintText, { color: t.success }]}>Keep →</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity onPress={() => handleButton('delete')} disabled={!current} 
          style={[styles.btn, { backgroundColor: t.error, opacity: !current ? 0.5 : 1 }]}>
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleButton('fave')} disabled={!current}
          style={[styles.btn, styles.btnMid, { backgroundColor: t.warning, opacity: !current ? 0.5 : 1 }]}>
          <Ionicons name="star" size={26} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => handleButton('keep')} disabled={!current}
          style={[styles.btn, styles.btnLarge, { backgroundColor: t.success, opacity: !current ? 0.5 : 1 }]}>
          <Ionicons name="checkmark" size={32} color="#fff" />
        </TouchableOpacity>
      </View>

      <AlbumPickerModal 
        visible={showAlbumPicker} 
        onClose={() => setShowAlbumPicker(false)} 
        onSelectAlbum={handleSelectAlbum} 
        selectedAlbumId={selectedAlbum?.id ?? null} 
      />
      
      <DateFilterModal
        visible={showDateFilter}
        onClose={() => setShowDateFilter(false)}
        onSelectFilter={handleSelectDateFilter}
        currentFilter={dateFilter}
        availableYears={[]}
      />
      
      <SizeFilterModal
        visible={showSizeFilter}
        onClose={() => setShowSizeFilter(false)}
        onSelectFilter={handleSelectSizeFilter}
        currentFilter={sizeFilter}
      />

      <BackSwipeZone onBack={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingBottom: spacing.xs },
  backButton: { padding: 4 },
  albumSelector: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: spacing.md },
  headerTitle: { ...typography.titleMd, maxWidth: 200 },
  trashBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  trashCount: { color: '#fff', fontSize: 12, fontWeight: '700' },
  controlsRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.xs, gap: spacing.xs },
  filterButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md },
  filterText: { fontSize: 12, fontWeight: '600' },
  lockIcon: { marginLeft: 2 },
  sortButton: { padding: 6, borderRadius: radius.md },
  clearButton: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.md, marginLeft: 'auto' },
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.xs },
  unseenBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: radius.md },
  unseenText: { fontSize: 12, fontWeight: '600' },
  progressContainer: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  progressValue: { fontSize: 12, fontWeight: '600' },
  progressBar: { height: 3, borderRadius: 2, overflow: 'hidden', width: 60 },
  progressFill: { height: '100%', borderRadius: 2 },
  proBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
  cardContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.lg },
  placeholder: { width: CARD_WIDTH, height: CARD_HEIGHT, borderRadius: radius.xxl, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.xl },
  emptySubtext: { ...typography.bodySm, marginTop: 4, textAlign: 'center' },
  emptyActions: { flexDirection: 'row', gap: spacing.sm, marginTop: 20 },
  emptyButton: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 12 },
  emptyButtonText: { fontWeight: '600', fontSize: 14 },
  deck: { width: CARD_WIDTH, height: CARD_HEIGHT },
  card: { width: CARD_WIDTH, height: CARD_HEIGHT, borderRadius: radius.xxl, overflow: 'hidden', backgroundColor: '#000', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 16, elevation: 10 },
  preheatSink: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    opacity: 0,
  },
  image: { width: '100%', height: '100%' },
  video: { width: '100%', height: '100%' },
  photoInfo: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.md, backgroundColor: 'rgba(0,0,0,0.4)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  photoInfoLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  photoDate: { color: '#fff', fontSize: 12, fontWeight: '600' },
  videoBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  videoDuration: { color: '#fff', fontSize: 11, fontWeight: '600' },
  sizeBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 8 },
  sizeText: { color: '#fff', fontSize: 11, fontWeight: '600' },
  badge: { position: 'absolute', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 14, borderWidth: 2, borderColor: 'white', backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 20 },
  badgeText: { color: 'white', fontWeight: '900', letterSpacing: 1 },
  badgeLeft: { left: 10, top: 10 },
  badgeRight: { right: 10, top: 10 },
  badgeTop: { top: 10, alignSelf: 'center', left: CARD_WIDTH / 2 - 40 },
  hints: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: spacing.xxxl, paddingVertical: spacing.xs },
  hintText: { fontSize: 12, fontWeight: '500' },
  actions: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 28, paddingVertical: spacing.lg, paddingBottom: spacing.xxxl },
  btn: { width: 52, height: 52, borderRadius: 100, alignItems: 'center', justifyContent: 'center' },
  btnMid: { width: 56, height: 56 },
  btnLarge: { width: 64, height: 64 },
});
