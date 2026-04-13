import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Image, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import * as Haptics from 'expo-haptics';
import { colors, typography, spacing, radius } from '../constants/tokens';
import { CONFIG } from '../constants/config';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const CARD_WIDTH = SCREEN_WIDTH - 48;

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
      
      // Get local URIs for each photo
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

  const handleAction = async (action: 'delete' | 'keep' | 'fave') => {
    if (!currentPhoto || swipesLeft <= 0) return;

    if (action === 'delete') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      try {
        await MediaLibrary.deleteAssetsAsync([currentPhoto.id]);
      } catch (e) {
        console.log('Delete error:', e);
      }
    } else if (action === 'keep') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    } else {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }

    setCurrentIndex(prev => prev + 1);
    onSwipe();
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
            {nextPhoto && (
              <View style={[styles.cardBehind, { backgroundColor: t.surface }]}>
                <Image source={{ uri: getPhotoUri(nextPhoto) }} style={styles.image} />
              </View>
            )}
            <View style={[styles.card, { backgroundColor: '#000' }]}>
              <Image source={{ uri: getPhotoUri(currentPhoto) }} style={styles.image} />
              <View style={styles.photoInfo}>
                <Text style={styles.photoDate}>
                  {new Date(currentPhoto.creationTime).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </Text>
              </View>
            </View>
          </View>
        )}
      </View>

      {/* Action Buttons */}
      <View style={styles.actions}>
        <TouchableOpacity
          onPress={() => handleAction('delete')}
          disabled={!currentPhoto || swipesLeft <= 0}
          style={[styles.actionButton, styles.deleteButton, { backgroundColor: t.error }]}
        >
          <Ionicons name="close" size={24} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleAction('fave')}
          disabled={!currentPhoto || swipesLeft <= 0}
          style={[styles.actionButton, styles.faveButton, { backgroundColor: t.warning }]}
        >
          <Ionicons name="star" size={26} color="#fff" />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => handleAction('keep')}
          disabled={!currentPhoto || swipesLeft <= 0}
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
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardStack: {
    width: CARD_WIDTH,
    aspectRatio: 3 / 4,
  },
  card: {
    width: CARD_WIDTH,
    aspectRatio: 3 / 4,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardBehind: {
    position: 'absolute',
    width: CARD_WIDTH * 0.94,
    aspectRatio: 3 / 4,
    borderRadius: radius.xxl,
    overflow: 'hidden',
    alignSelf: 'center',
    top: 12,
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
  actions: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 28,
    paddingVertical: spacing.xl,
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
