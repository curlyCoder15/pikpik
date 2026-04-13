import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions, Animated, PanResponder } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius } from '../constants/tokens';
import { CONFIG } from '../constants/config';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;
const SWIPE_THRESHOLD = 100;

interface PhotoWithUri extends MediaLibrary.Asset {
  localUri?: string;
}

interface SwipeScreenProps {
  onBack: () => void;
  swipesLeft: number;
  onSwipe: () => void;
}

export function SwipeScreen({ onBack, swipesLeft, onSwipe }: SwipeScreenProps) {
  const t = colors.light;
  const insets = useSafeAreaInsets();
  const [photos, setPhotos] = useState<PhotoWithUri[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [hasPermission, setHasPermission] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isAnimating, setIsAnimating] = useState(false);

  const position = useRef(new Animated.ValueXY()).current;
  const currentIndexRef = useRef(currentIndex);
  
  // Keep ref in sync
  useEffect(() => {
    currentIndexRef.current = currentIndex;
  }, [currentIndex]);

  const rotation = position.x.interpolate({
    inputRange: [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
    outputRange: ['-12deg', '0deg', '12deg'],
    extrapolate: 'clamp',
  });

  const deleteOpacity = position.x.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });
  
  const keepOpacity = position.x.interpolate({
    inputRange: [0, SWIPE_THRESHOLD],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  
  const faveOpacity = position.y.interpolate({
    inputRange: [-SWIPE_THRESHOLD, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const nextCardScale = Animated.add(
    0.92,
    Animated.multiply(
      Animated.add(
        position.x.interpolate({
          inputRange: [-SWIPE_THRESHOLD, 0, SWIPE_THRESHOLD],
          outputRange: [0.08, 0, 0.08],
          extrapolate: 'clamp',
        }),
        position.y.interpolate({
          inputRange: [-SWIPE_THRESHOLD, 0],
          outputRange: [0.08, 0],
          extrapolate: 'clamp',
        })
      ),
      1
    )
  );

  const handleSwipeComplete = async (action: 'delete' | 'keep' | 'fave') => {
    const photo = photos[currentIndexRef.current];
    if (!photo) return;

    if (action === 'delete') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      try {
        await MediaLibrary.deleteAssetsAsync([photo.id]);
      } catch (e) {
        console.log('Delete error:', e);
      }
    } else if (action === 'keep') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    setCurrentIndex(prev => prev + 1);
    position.setValue({ x: 0, y: 0 });
    setIsAnimating(false);
    onSwipe();
  };

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => !isAnimating,
      onMoveShouldSetPanResponder: (_, gesture) => {
        return !isAnimating && (Math.abs(gesture.dx) > 5 || Math.abs(gesture.dy) > 5);
      },
      onPanResponderGrant: () => {
        position.setOffset({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event(
        [null, { dx: position.x, dy: position.y }],
        { useNativeDriver: false }
      ),
      onPanResponderRelease: (_, gesture) => {
        position.flattenOffset();
        
        // Swipe up - Fave
        if (gesture.dy < -SWIPE_THRESHOLD && Math.abs(gesture.dy) > Math.abs(gesture.dx)) {
          setIsAnimating(true);
          Animated.timing(position, {
            toValue: { x: 0, y: -SCREEN_HEIGHT },
            duration: 250,
            useNativeDriver: false,
          }).start(() => handleSwipeComplete('fave'));
          return;
        }
        
        // Swipe left - Delete
        if (gesture.dx < -SWIPE_THRESHOLD) {
          setIsAnimating(true);
          Animated.timing(position, {
            toValue: { x: -SCREEN_WIDTH * 1.5, y: gesture.dy },
            duration: 250,
            useNativeDriver: false,
          }).start(() => handleSwipeComplete('delete'));
          return;
        }
        
        // Swipe right - Keep
        if (gesture.dx > SWIPE_THRESHOLD) {
          setIsAnimating(true);
          Animated.timing(position, {
            toValue: { x: SCREEN_WIDTH * 1.5, y: gesture.dy },
            duration: 250,
            useNativeDriver: false,
          }).start(() => handleSwipeComplete('keep'));
          return;
        }
        
        // Snap back
        Animated.spring(position, {
          toValue: { x: 0, y: 0 },
          friction: 6,
          tension: 80,
          useNativeDriver: false,
        }).start();
      },
    })
  ).current;

  useEffect(() => {
    loadPhotos();
  }, []);

  const loadPhotos = async () => {
    const { status } = await MediaLibrary.requestPermissionsAsync();
    setHasPermission(status === 'granted');

    if (status === 'granted') {
      const result = await MediaLibrary.getAssetsAsync({
        mediaType: MediaLibrary.MediaType.photo,
        first: 50,
        sortBy: [[MediaLibrary.SortBy.creationTime, false]],
      });
      
      const photosWithUri = await Promise.all(
        result.assets.map(async (asset) => {
          const assetInfo = await MediaLibrary.getAssetInfoAsync(asset.id);
          return {
            ...asset,
            localUri: assetInfo.localUri,
          };
        })
      );
      
      setPhotos(photosWithUri);
    }
    setIsLoading(false);
  };

  const currentPhoto = photos[currentIndex];
  const nextPhoto = photos[currentIndex + 1];

  const handleButtonPress = (action: 'delete' | 'keep' | 'fave') => {
    if (!currentPhoto || swipesLeft <= 0 || isAnimating) return;

    setIsAnimating(true);
    
    const toValue = 
      action === 'delete' ? { x: -SCREEN_WIDTH * 1.5, y: 0 } :
      action === 'keep' ? { x: SCREEN_WIDTH * 1.5, y: 0 } :
      { x: 0, y: -SCREEN_HEIGHT };

    Animated.timing(position, {
      toValue,
      duration: 250,
      useNativeDriver: false,
    }).start(() => handleSwipeComplete(action));
  };

  const progress = ((CONFIG.FREE_DAILY_SWIPES - swipesLeft) / CONFIG.FREE_DAILY_SWIPES) * 100;

  const getPhotoUri = (photo: PhotoWithUri | undefined) => {
    if (!photo) return undefined;
    return photo.localUri || photo.uri;
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: t.text }]}>Camera Roll</Text>
        <View style={styles.headerRight} />
      </View>

      {/* Progress */}
      <View style={styles.progressContainer}>
        <View style={styles.progressHeader}>
          <Text style={[styles.progressLabel, { color: t.textMuted }]}>Today's session</Text>
          <Text style={[styles.progressValue, { color: t.textSub }]}>{swipesLeft} swipes left</Text>
        </View>
        <View style={[styles.progressBar, { backgroundColor: t.surface }]}>
          <View style={[styles.progressFill, { width: `${progress}%`, backgroundColor: t.terracotta }]} />
        </View>
      </View>

      {/* Photo Card */}
      <View style={styles.cardContainer}>
        {isLoading ? (
          <View style={[styles.card, { backgroundColor: t.surface }]}>
            <Text style={{ color: t.textMuted }}>Loading photos...</Text>
          </View>
        ) : !hasPermission ? (
          <View style={[styles.card, { backgroundColor: t.surface }]}>
            <Ionicons name="lock-closed" size={48} color={t.textMuted} />
            <Text style={{ color: t.textMuted, marginTop: 16 }}>Photo access required</Text>
          </View>
        ) : !currentPhoto ? (
          <View style={[styles.card, { backgroundColor: t.surface }]}>
            <Ionicons name="checkmark-circle" size={48} color={t.success} />
            <Text style={{ color: t.text, marginTop: 16, fontWeight: '600' }}>All done!</Text>
          </View>
        ) : (
          <View style={styles.cardStack}>
            {/* Next card behind */}
            {nextPhoto && (
              <Animated.View style={[
                styles.cardBehind, 
                { backgroundColor: t.surface, transform: [{ scale: nextCardScale }] }
              ]}>
                <Image source={{ uri: getPhotoUri(nextPhoto) }} style={styles.image} />
              </Animated.View>
            )}
            
            {/* Current draggable card */}
            <Animated.View 
              style={[
                styles.card, 
                { 
                  backgroundColor: '#000',
                  transform: [
                    { translateX: position.x },
                    { translateY: position.y },
                    { rotate: rotation },
                  ],
                }
              ]}
              {...panResponder.panHandlers}
            >
              <Image source={{ uri: getPhotoUri(currentPhoto) }} style={styles.image} />
              
              {/* Photo info */}
              <View style={styles.photoInfo}>
                <Text style={styles.photoDate}>
                  {new Date(currentPhoto.creationTime).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>

              {/* Delete overlay */}
              <Animated.View style={[styles.overlay, { backgroundColor: 'rgba(204, 68, 34, 0.3)', opacity: deleteOpacity }]}>
                <View style={[styles.badge, { backgroundColor: t.error }]}>
                  <Text style={styles.badgeText}>DELETE</Text>
                </View>
              </Animated.View>

              {/* Keep overlay */}
              <Animated.View style={[styles.overlay, { backgroundColor: 'rgba(61, 139, 90, 0.3)', opacity: keepOpacity }]}>
                <View style={[styles.badge, { backgroundColor: t.success }]}>
                  <Text style={styles.badgeText}>KEEP</Text>
                </View>
              </Animated.View>

              {/* Fave overlay */}
              <Animated.View style={[styles.overlay, { backgroundColor: 'rgba(232, 160, 48, 0.3)', opacity: faveOpacity }]}>
                <View style={[styles.badge, { backgroundColor: t.warning }]}>
                  <Text style={styles.badgeText}>FAVE ⭐</Text>
                </View>
              </Animated.View>
            </Animated.View>
          </View>
        )}
      </View>

      {/* Swipe hints */}
      <View style={styles.hints}>
        <Text style={[styles.hintText, { color: t.error }]}>← Delete</Text>
        <Text style={[styles.hintText, { color: t.warning }]}>↑ Fave</Text>
        <Text style={[styles.hintText, { color: t.success }]}>Keep →</Text>
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => handleButtonPress('delete')}
          disabled={!currentPhoto || swipesLeft <= 0 || isAnimating}
          style={[styles.actionButton, styles.deleteButton, { backgroundColor: t.error }]}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleButtonPress('fave')}
          disabled={!currentPhoto || swipesLeft <= 0 || isAnimating}
          style={[styles.actionButton, styles.faveButton, { backgroundColor: t.warning }]}
        >
          <Ionicons name="star" size={26} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleButtonPress('keep')}
          disabled={!currentPhoto || swipesLeft <= 0 || isAnimating}
          style={[styles.actionButton, styles.keepButton, { backgroundColor: t.success }]}
        >
          <Ionicons name="checkmark" size={32} color="#fff" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.xs,
  },
  backButton: {
    padding: 4,
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    ...typography.titleMd,
  },
  headerRight: {
    width: 32,
  },
  progressContainer: {
    paddingHorizontal: spacing.lg,
    marginBottom: spacing.md,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  progressLabel: {
    fontSize: 12,
  },
  progressValue: {
    fontSize: 12,
    fontWeight: '600',
  },
  progressBar: {
    height: 3,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 2,
  },
  cardContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardStack: {
    width: CARD_WIDTH,
    aspectRatio: 3 / 4,
    alignItems: 'center',
  },
  card: {
    position: 'absolute',
    width: CARD_WIDTH,
    aspectRatio: 3 / 4,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  cardBehind: {
    position: 'absolute',
    width: CARD_WIDTH,
    aspectRatio: 3 / 4,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    top: 0,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  photoInfo: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    padding: spacing.md,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  photoDate: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: radius.xxl,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xl,
    borderRadius: radius.lg,
  },
  badgeText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 18,
    letterSpacing: 2,
  },
  hints: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xxxl,
    paddingVertical: spacing.xs,
  },
  hintText: {
    fontSize: 12,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 28,
    paddingVertical: spacing.lg,
    paddingBottom: spacing.xxxl,
  },
  actionButton: {
    borderRadius: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    width: 52,
    height: 52,
  },
  faveButton: {
    width: 56,
    height: 56,
  },
  keepButton: {
    width: 64,
    height: 64,
  },
});