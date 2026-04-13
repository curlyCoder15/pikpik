import React from 'react';
import { View, Image, StyleSheet, Dimensions } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  runOnJS,
  interpolate,
  Extrapolation,
} from 'react-native-reanimated';
import { colors, radius, shadows, typography, spacing, animation } from '../constants/tokens';
import { Photo, SwipeDirection } from '../types';
import { CONFIG } from '../constants/config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;
const SWIPE_THRESHOLD = CONFIG.SWIPE_THRESHOLD;

interface SwipeCardProps {
  photo: Photo;
  nextPhoto?: Photo | null;
  onSwipe: (direction: SwipeDirection) => void;
  darkMode?: boolean;
}

export function SwipeCard({ photo, nextPhoto, onSwipe, darkMode = false }: SwipeCardProps) {
  const t = darkMode ? colors.dark : colors.light;
  
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(0);
  
  const handleSwipeComplete = (direction: SwipeDirection) => {
    onSwipe(direction);
    // Reset position for next card
    translateX.value = 0;
    translateY.value = 0;
    rotation.value = 0;
  };
  
  const panGesture = Gesture.Pan()
    .onUpdate((event) => {
      translateX.value = event.translationX;
      translateY.value = event.translationY;
      rotation.value = interpolate(
        event.translationX,
        [-SCREEN_WIDTH / 2, 0, SCREEN_WIDTH / 2],
        [-15, 0, 15],
        Extrapolation.CLAMP
      );
    })
    .onEnd((event) => {
      const velocityX = event.velocityX;
      const velocityY = event.velocityY;
      
      // Check for swipe up (favourite)
      if (translateY.value < -SWIPE_THRESHOLD || velocityY < -CONFIG.SWIPE_VELOCITY_THRESHOLD) {
        translateY.value = withSpring(-500, animation.spring);
        runOnJS(handleSwipeComplete)('up');
        return;
      }
      
      // Check for swipe left (delete)
      if (translateX.value < -SWIPE_THRESHOLD || velocityX < -CONFIG.SWIPE_VELOCITY_THRESHOLD) {
        translateX.value = withSpring(-SCREEN_WIDTH * 1.5, animation.spring);
        rotation.value = withSpring(-30, animation.spring);
        runOnJS(handleSwipeComplete)('left');
        return;
      }
      
      // Check for swipe right (keep)
      if (translateX.value > SWIPE_THRESHOLD || velocityX > CONFIG.SWIPE_VELOCITY_THRESHOLD) {
        translateX.value = withSpring(SCREEN_WIDTH * 1.5, animation.spring);
        rotation.value = withSpring(30, animation.spring);
        runOnJS(handleSwipeComplete)('right');
        return;
      }
      
      // Snap back
      translateX.value = withSpring(0, animation.spring);
      translateY.value = withSpring(0, animation.spring);
      rotation.value = withSpring(0, animation.spring);
    });
  
  const cardStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));
  
  // Overlay styles based on swipe direction
  const deleteOverlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));
  
  const keepOverlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateX.value,
      [0, SWIPE_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP
    ),
  }));
  
  const faveOverlayStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      translateY.value,
      [-SWIPE_THRESHOLD, 0],
      [1, 0],
      Extrapolation.CLAMP
    ),
  }));
  
  return (
    <View style={styles.container}>
      {/* Next card (behind) */}
      {nextPhoto && (
        <View style={[styles.cardBehind, { backgroundColor: t.surface }]}>
          <Image source={{ uri: nextPhoto.uri }} style={styles.image} />
        </View>
      )}
      
      {/* Current card */}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={[styles.card, cardStyle, shadows.card]}>
          <Image source={{ uri: photo.uri }} style={styles.image} />
          
          {/* Photo info overlay */}
          <View style={styles.infoOverlay}>
            <View style={styles.infoContent}>
              <Animated.Text style={[styles.dateText, { color: '#fff' }]}>
                {new Date(photo.creationTime).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </Animated.Text>
              <Animated.Text style={[styles.sizeText, { color: 'rgba(255,255,255,0.7)' }]}>
                {(photo.width && photo.height) ? `${photo.width}×${photo.height}` : ''}
              </Animated.Text>
            </View>
          </View>
          
          {/* Delete overlay */}
          <Animated.View style={[styles.actionOverlay, styles.deleteOverlay, deleteOverlayStyle]}>
            <View style={[styles.actionBadge, { backgroundColor: t.error }]}>
              <Animated.Text style={styles.actionText}>DELETE</Animated.Text>
            </View>
          </Animated.View>
          
          {/* Keep overlay */}
          <Animated.View style={[styles.actionOverlay, styles.keepOverlay, keepOverlayStyle]}>
            <View style={[styles.actionBadge, { backgroundColor: t.success }]}>
              <Animated.Text style={styles.actionText}>KEEP</Animated.Text>
            </View>
          </Animated.View>
          
          {/* Fave overlay */}
          <Animated.View style={[styles.actionOverlay, styles.faveOverlay, faveOverlayStyle]}>
            <View style={[styles.actionBadge, { backgroundColor: t.warning }]}>
              <Animated.Text style={styles.actionText}>FAVE ⭐</Animated.Text>
            </View>
          </Animated.View>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    width: CARD_WIDTH,
    aspectRatio: 3 / 4,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    backgroundColor: '#000',
  },
  cardBehind: {
    position: 'absolute',
    width: CARD_WIDTH * 0.94,
    aspectRatio: 3 / 4,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    transform: [{ translateY: 12 }],
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  infoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingTop: 60,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    background: 'linear-gradient(transparent, rgba(0,0,0,0.6))',
  },
  infoContent: {
    gap: 2,
  },
  dateText: {
    ...typography.caption,
    fontWeight: '600',
  },
  sizeText: {
    ...typography.micro,
  },
  actionOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.xxl,
  },
  deleteOverlay: {
    backgroundColor: 'rgba(204, 68, 34, 0.15)',
  },
  keepOverlay: {
    backgroundColor: 'rgba(61, 139, 90, 0.15)',
  },
  faveOverlay: {
    backgroundColor: 'rgba(232, 160, 48, 0.15)',
  },
  actionBadge: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.xl,
  },
  actionText: {
    color: '#fff',
    ...typography.titleMd,
    fontWeight: '700',
    letterSpacing: 2,
  },
});
