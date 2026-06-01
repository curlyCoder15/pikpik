import React, { useMemo } from 'react';
import { View, StyleSheet } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import { runOnJS } from 'react-native-reanimated';

// iOS-style edge-swipe-back. Drop one of these into any sub-screen and
// the user can swipe right from the left 24px of the screen to invoke
// `onBack`. activeOffsetX requires a horizontal pan to engage; failOffsetY
// prevents vertical-dominant gestures from triggering it, so it plays
// nicely with ScrollView content sitting next to the edge.
interface Props {
  onBack: () => void;
}

export function BackSwipeZone({ onBack }: Props) {
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetX(15)
        .failOffsetY([-20, 20])
        .onEnd((e) => {
          if (e.translationX > 60) {
            runOnJS(onBack)();
          }
        }),
    [onBack]
  );

  return (
    <GestureDetector gesture={gesture}>
      <View style={styles.zone} />
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  zone: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 50,
  },
});
