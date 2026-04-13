import React, { useState, useEffect, useRef, useMemo } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Animated, PanResponder, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius } from '../constants/tokens';
import { CONFIG } from '../constants/config';
import { AlbumPickerModal, AlbumWithCover } from '../components/AlbumPickerModal';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;
const CARD_HEIGHT = CARD_WIDTH * (4 / 3);
const SWIPE_THRESHOLD = SCREEN_WIDTH * 0.22;
const SWIPE_OUT_DURATION = 180;

interface SwipeScreenProps {
  onBack: () => void;
  swipesLeft: number;
  onSwipe: (action: 'delete' | 'keep' | 'fave') => void;
  onCancelDelete: (count: number) => void;
  hapticsEnabled?: boolean;
}

export function SwipeScreen({ onBack, swipesLeft, onSwipe, onCancelDelete, hapticsEnabled = true }: SwipeScreenProps) {
  const t = colors.light;
  const insets = useSafeAreaInsets();
  
  const [assets, setAssets] = useState<MediaLibrary.Asset[]>([]);
  const [hasPermission, setHasPermission] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [toDelete, setToDelete] = useState<string[]>([]);
  
  // Album picker state
  const [showAlbumPicker, setShowAlbumPicker] = useState(false);
  const [selectedAlbum, setSelectedAlbum] = useState<AlbumWithCover | null>(null);
  
  // Sort state
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  
  const position = useRef(new Animated.ValueXY()).current;
  const swipingLock = useRef(false);
  
  const current = assets[0] ?? null;

  useEffect(() => {
    checkPermission();
  }, []);

  useEffect(() => {
    if (hasPermission) {
      loadPhotos();
    }
  }, [hasPermission, selectedAlbum, sortOrder]);

  useEffect(() => {
    if (assets.length > 1) {
      const toPreload = assets.slice(1, 5).map(a => a.uri);
      Image.prefetch(toPreload);
    }
  }, [assets]);

  const checkPermission = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    setHasPermission(status === 'granted');
    if (status !== 'granted') {
      setIsLoading(false);
    }
  };

  const loadPhotos = async () => {
    setIsLoading(true);
    try {
      const result = await MediaLibrary.getAssetsAsync({
        first: 100,
        album: selectedAlbum ?? undefined,
        mediaType: MediaLibrary.MediaType.photo,
        sortBy: [[MediaLibrary.SortBy.creationTime, sortOrder === 'newest']],
      });
      setAssets(result.assets);
    } catch (e) {
      console.log('Error loading photos:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const triggerHaptic = (type: 'delete' | 'keep' | 'fave') => {
    if (!hapticsEnabled) return;
    Haptics.impactAsync(
      type === 'delete' ? Haptics.ImpactFeedbackStyle.Medium :
      type === 'keep' ? Haptics.ImpactFeedbackStyle.Heavy :
      Haptics.ImpactFeedbackStyle.Light
    );
  };

  const resetPosition = () => {
    Animated.spring(position, {
      toValue: { x: 0, y: 0 },
      useNativeDriver: false,
      friction: 7,
    }).start();
  };

  const forceSwipe = (direction: 'left' | 'right' | 'up', asset: MediaLibrary.Asset) => {
    if (!asset || swipingLock.current) return;
    
    swipingLock.current = true;

    let toValue = { x: 0, y: 0 };
    if (direction === 'right') toValue = { x: SCREEN_WIDTH, y: 0 };
    if (direction === 'left') toValue = { x: -SCREEN_WIDTH, y: 0 };
    if (direction === 'up') toValue = { x: 0, y: -SCREEN_HEIGHT * 0.5 };

    Animated.timing(position, {
      toValue,
      duration: SWIPE_OUT_DURATION,
      useNativeDriver: false,
    }).start(() => onSwipeComplete(direction, asset));
  };

  const onSwipeComplete = async (direction: 'left' | 'right' | 'up', asset: MediaLibrary.Asset) => {
    position.setValue({ x: 0, y: 0 });
    swipingLock.current = false;

    const action: 'delete' | 'keep' | 'fave' = 
      direction === 'left' ? 'delete' : 
      direction === 'right' ? 'keep' : 'fave';

    triggerHaptic(action);
    setAssets(prev => prev.slice(1));

    if (direction === 'left') {
      setToDelete(prev => [...prev, asset.id]);
    }
    
    onSwipe(action);
  };

  const handleBack = async () => {
    if (toDelete.length > 0) {
      Alert.alert(
        'Delete Photos',
        `Delete ${toDelete.length} photo${toDelete.length > 1 ? 's' : ''} permanently?`,
        [
          {
            text: 'Keep All',
            style: 'cancel',
            onPress: () => {
              onCancelDelete(toDelete.length);
              onBack();
            },
          },
          {
            text: `Delete ${toDelete.length}`,
            style: 'destructive',
            onPress: async () => {
              try {
                await MediaLibrary.deleteAssetsAsync(toDelete);
              } catch (e) {
                console.log('Delete error:', e);
                onCancelDelete(toDelete.length);
              }
              onBack();
            },
          },
        ]
      );
    } else {
      onBack();
    }
  };

  const handleSelectAlbum = (album: AlbumWithCover | null) => {
    setSelectedAlbum(album);
    setAssets([]);
  };

  const toggleSortOrder = () => {
    setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest');
  };

  const panResponder = useMemo(() => {
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !!current && !swipingLock.current,
      onMoveShouldSetPanResponder: () => !!current && !swipingLock.current,
      onPanResponderMove: (_, g) => {
        if (!current) return;
        position.setValue({ x: g.dx, y: g.dy });
      },
      onPanResponderRelease: (_, g) => {
        if (!current || swipingLock.current) return;

        if (g.dy < -90 && Math.abs(g.dx) < 80) {
          forceSwipe('up', current);
          return;
        }

        if (g.dx > SWIPE_THRESHOLD) {
          forceSwipe('right', current);
        } else if (g.dx < -SWIPE_THRESHOLD) {
          forceSwipe('left', current);
        } else {
          resetPosition();
        }
      },
    });
  }, [current]);

  const handleButton = (action: 'delete' | 'keep' | 'fave') => {
    if (!current || swipesLeft <= 0) return;
    forceSwipe(action === 'delete' ? 'left' : action === 'keep' ? 'right' : 'up', current);
  };

  const rotation = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-10deg', '0deg', '10deg'],
    extrapolate: 'clamp',
  });

  const deleteOpacity = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH * 0.18, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  
  const keepOpacity = position.x.interpolate({
    inputRange: [0, SCREEN_WIDTH * 0.18],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  
  const faveOpacity = position.y.interpolate({
    inputRange: [-120, -40],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const progress = ((CONFIG.FREE_DAILY_SWIPES - swipesLeft) / CONFIG.FREE_DAILY_SWIPES) * 100;
  const albumName = selectedAlbum?.title ?? 'All Photos';

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <TouchableOpacity 
          style={styles.albumSelector}
          onPress={() => setShowAlbumPicker(true)}
        >
          <Text style={[styles.headerTitle, { color: t.text }]} numberOfLines={1}>
            {albumName}
          </Text>
          <Ionicons name="chevron-down" size={18} color={t.textMuted} />
        </TouchableOpacity>
        {toDelete.length > 0 ? (
          <View style={[styles.trashBadge, { backgroundColor: t.error }]}>
            <Ionicons name="trash" size={14} color="#fff" />
            <Text style={styles.trashCount}>{toDelete.length}</Text>
          </View>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Controls row */}
      <View style={styles.controlsRow}>
        <TouchableOpacity 
          style={[styles.sortButton, { backgroundColor: t.surface }]}
          onPress={toggleSortOrder}
        >
          <Ionicons 
            name={sortOrder === 'newest' ? 'arrow-down' : 'arrow-up'} 
            size={14} 
            color={t.textSub} 
          />
          <Text style={[styles.sortText, { color: t.textSub }]}>
            {sortOrder === 'newest' ? 'Newest first' : 'Oldest first'}
          </Text>
        </TouchableOpacity>
        
        <View style={styles.progressContainer}>
          <Text style={[styles.progressValue, { color: t.textSub }]}>
            {swipesLeft} swipes left
          </Text>
          <View style={[styles.progressBar, { backgroundColor: t.surface }]}>
            <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: t.terracotta }]} />
          </View>
        </View>
      </View>

      {/* Card */}
      <View style={styles.cardContainer}>
        {isLoading ? (
          <View style={[styles.placeholder, { backgroundColor: t.surface }]}>
            <Text style={{ color: t.textMuted }}>Loading...</Text>
          </View>
        ) : !hasPermission ? (
          <View style={[styles.placeholder, { backgroundColor: t.surface }]}>
            <Ionicons name="lock-closed" size={48} color={t.textMuted} />
            <Text style={{ color: t.textMuted, marginTop: 16 }}>Photo access required</Text>
          </View>
        ) : !current ? (
          <View style={[styles.placeholder, { backgroundColor: t.surface }]}>
            <Ionicons name="checkmark-circle" size={48} color={t.success} />
            <Text style={{ color: t.text, marginTop: 16, fontWeight: '600' }}>All done! 🎉</Text>
            <Text style={[styles.emptySubtext, { color: t.textMuted }]}>
              {assets.length === 0 && !isLoading 
                ? `No photos in ${albumName}`
                : `You've reviewed all photos`}
            </Text>
            {toDelete.length > 0 && (
              <TouchableOpacity 
                style={[styles.deleteAllBtn, { backgroundColor: t.error }]}
                onPress={handleBack}
              >
                <Ionicons name="trash" size={18} color="#fff" />
                <Text style={styles.deleteAllText}>Delete {toDelete.length} photos</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity 
              style={[styles.changeAlbumBtn, { backgroundColor: t.surface }]}
              onPress={() => setShowAlbumPicker(true)}
            >
              <Ionicons name="images-outline" size={18} color={t.text} />
              <Text style={[styles.changeAlbumText, { color: t.text }]}>Choose another album</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={styles.deck}>
            {/* Badges */}
            <Animated.View style={[styles.badge, styles.badgeLeft, { opacity: deleteOpacity }]}>
              <Text style={styles.badgeText}>DELETE</Text>
            </Animated.View>
            <Animated.View style={[styles.badge, styles.badgeRight, { opacity: keepOpacity }]}>
              <Text style={styles.badgeText}>KEEP</Text>
            </Animated.View>
            <Animated.View style={[styles.badge, styles.badgeTop, { opacity: faveOpacity }]}>
              <Text style={styles.badgeText}>FAV ⭐</Text>
            </Animated.View>

            {/* Card */}
            <Animated.View
              style={[
                styles.card,
                {
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                    { rotate: rotation },
                  ],
                },
              ]}
              {...panResponder.panHandlers}
            >
              <Image
                source={{ uri: current.uri }}
                style={styles.image}
                contentFit="cover"
                cachePolicy="memory-disk"
              />
              <View style={styles.photoInfo}>
                <Text style={styles.photoDate}>
                  {new Date(current.creationTime).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            </Animated.View>
          </View>
        )}
      </View>

      {/* Hints */}
      <View style={styles.hints}>
        <Text style={[styles.hintText, { color: t.error }]}>← Delete</Text>
        <Text style={[styles.hintText, { color: t.warning }]}>↑ Fave</Text>
        <Text style={[styles.hintText, { color: t.success }]}>Keep →</Text>
      </View>

      {/* Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity 
          onPress={() => handleButton('delete')} 
          disabled={!current || swipesLeft <= 0} 
          style={[styles.btn, { backgroundColor: t.error, opacity: (!current || swipesLeft <= 0) ? 0.5 : 1 }]}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => handleButton('fave')} 
          disabled={!current || swipesLeft <= 0} 
          style={[styles.btn, styles.btnMid, { backgroundColor: t.warning, opacity: (!current || swipesLeft <= 0) ? 0.5 : 1 }]}
        >
          <Ionicons name="star" size={26} color="#fff" />
        </TouchableOpacity>
        <TouchableOpacity 
          onPress={() => handleButton('keep')} 
          disabled={!current || swipesLeft <= 0} 
          style={[styles.btn, styles.btnLarge, { backgroundColor: t.success, opacity: (!current || swipesLeft <= 0) ? 0.5 : 1 }]}
        >
          <Ionicons name="checkmark" size={32} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Album Picker Modal */}
      <AlbumPickerModal
        visible={showAlbumPicker}
        onClose={() => setShowAlbumPicker(false)}
        onSelectAlbum={handleSelectAlbum}
        selectedAlbumId={selectedAlbum?.id ?? null}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    paddingHorizontal: spacing.lg, 
    paddingBottom: spacing.xs,
  },
  backButton: { padding: 4 },
  albumSelector: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: spacing.md,
  },
  headerTitle: { 
    ...typography.titleMd,
    maxWidth: 200,
  },
  trashBadge: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 4, 
    paddingHorizontal: 8, 
    paddingVertical: 4, 
    borderRadius: 12,
  },
  trashCount: { color: '#fff', fontSize: 12, fontWeight: '700' },
  
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.md,
  },
  sortText: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressContainer: {
    flex: 1,
    alignItems: 'flex-end',
    gap: 4,
  },
  progressValue: { fontSize: 12, fontWeight: '600' },
  progressBar: { height: 3, borderRadius: 2, overflow: 'hidden', width: '100%', maxWidth: 120 },
  progressFill: { height: '100%', borderRadius: 2 },
  
  cardContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.lg },
  placeholder: { 
    width: CARD_WIDTH, 
    height: CARD_HEIGHT, 
    borderRadius: radius.xxl, 
    justifyContent: 'center', 
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
  },
  emptySubtext: {
    ...typography.bodySm,
    marginTop: 4,
    textAlign: 'center',
  },
  
  deleteAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  deleteAllText: { color: '#fff', fontWeight: '700' },
  
  changeAlbumBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
  },
  changeAlbumText: { fontWeight: '600' },
  
  deck: { width: CARD_WIDTH, height: CARD_HEIGHT },
  
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    backgroundColor: '#000',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 10,
  },
  image: { width: '100%', height: '100%' },
  photoInfo: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.md, backgroundColor: 'rgba(0,0,0,0.4)' },
  photoDate: { color: '#fff', fontSize: 12, fontWeight: '600' },
  
  badge: { 
    position: 'absolute', 
    paddingHorizontal: 14, 
    paddingVertical: 10, 
    borderRadius: 14, 
    borderWidth: 2, 
    borderColor: 'white', 
    backgroundColor: 'rgba(0,0,0,0.5)',
    zIndex: 20,
  },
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
