import React, { useEffect } from 'react';
import { View, Modal, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { spacing } from '../constants/tokens';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

interface ImageViewerModalProps {
  visible: boolean;
  uri: string | null;
  onClose: () => void;
}

/**
 * pizza: full-screen image viewer for the swipe deck. The deck cards
 * render images with contentFit="cover" so they fill nicely, but that
 * crops wide / tall photos. Tap the expand button on a photo card to
 * open this modal, which shows the entire image with contentFit=
 * "contain" plus pinch-to-zoom and pan-when-zoomed.
 *
 * Pinch + pan run on the UI thread via Reanimated worklets, so the
 * gesture is smooth even when JS is busy doing other things (loading
 * the next card, fetching sizes, etc.).
 */
export function ImageViewerModal({ visible, uri, onClose }: ImageViewerModalProps) {
  const insets = useSafeAreaInsets();

  // Pinch state.
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  // Pan state (active only when zoomed in).
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTx = useSharedValue(0);
  const savedTy = useSharedValue(0);

  // Reset gesture state every time the modal closes so the next open
  // starts at scale=1 instead of remembering the previous photo's zoom.
  useEffect(() => {
    if (!visible) {
      scale.value = 1;
      savedScale.value = 1;
      translateX.value = 0;
      translateY.value = 0;
      savedTx.value = 0;
      savedTy.value = 0;
    }
  }, [visible]);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      'worklet';
      // Clamp at 1 (no pinch out below natural size) and 6 (any larger
      // and you're just looking at pixel mush).
      const next = savedScale.value * e.scale;
      scale.value = Math.min(Math.max(1, next), 6);
    })
    .onEnd(() => {
      'worklet';
      // If user nearly returned to 1×, snap back fully and reset pan too.
      if (scale.value < 1.05) {
        scale.value = withTiming(1);
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedScale.value = 1;
        savedTx.value = 0;
        savedTy.value = 0;
      } else {
        savedScale.value = scale.value;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      'worklet';
      // Pan only matters while zoomed. Otherwise let the tap to dismiss
      // catch it via the close button.
      if (scale.value > 1) {
        translateX.value = savedTx.value + e.translationX;
        translateY.value = savedTy.value + e.translationY;
      }
    })
    .onEnd(() => {
      'worklet';
      savedTx.value = translateX.value;
      savedTy.value = translateY.value;
    });

  // Simultaneous: both pinch and pan can be active in the same gesture
  // (two-finger pinch usually involves some translation too).
  const composed = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.backdrop}>
        <GestureDetector gesture={composed}>
          <Animated.View style={[styles.imageContainer, animatedStyle]}>
            {uri && (
              <Image
                source={{ uri }}
                style={styles.image}
                contentFit="contain"
                cachePolicy="memory"
              />
            )}
          </Animated.View>
        </GestureDetector>

        <TouchableOpacity
          style={[styles.closeButton, { top: insets.top + spacing.md }]}
          onPress={onClose}
          activeOpacity={0.7}
        >
          <Ionicons name="close" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.95)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  imageContainer: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  closeButton: {
    position: 'absolute',
    right: spacing.md,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
