import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  FlatList,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as MediaLibrary from 'expo-media-library';
import { colors, typography, spacing, radius } from '../constants/tokens';

export interface AlbumWithCover extends MediaLibrary.Album {
  coverUri?: string;
}

interface AlbumPickerModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectAlbum: (album: AlbumWithCover | null) => void;
  selectedAlbumId: string | null;
}

export function AlbumPickerModal({ 
  visible, 
  onClose, 
  onSelectAlbum,
  selectedAlbumId,
}: AlbumPickerModalProps) {
  const t = colors.light;
  const insets = useSafeAreaInsets();
  const [albums, setAlbums] = useState<AlbumWithCover[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [allPhotosCount, setAllPhotosCount] = useState(0);

  useEffect(() => {
    if (visible) {
      loadAlbums();
    }
  }, [visible]);

  const loadAlbums = async () => {
    setIsLoading(true);
    try {
      const albumList = await MediaLibrary.getAlbumsAsync({ 
        includeSmartAlbums: true 
      });

      const allPhotos = await MediaLibrary.getAssetsAsync({
        first: 1,
        mediaType: MediaLibrary.MediaType.photo,
      });
      setAllPhotosCount(allPhotos.totalCount);

      const albumsWithCovers = await Promise.all(
        albumList
          .filter(album => album.assetCount > 0)
          .sort((a, b) => b.assetCount - a.assetCount)
          .map(async (album) => {
            try {
              const assets = await MediaLibrary.getAssetsAsync({
                first: 1,
                album: album,
                mediaType: MediaLibrary.MediaType.photo,
                sortBy: [[MediaLibrary.SortBy.creationTime, false]],
              });
              return {
                ...album,
                coverUri: assets.assets[0]?.uri,
              };
            } catch {
              return { ...album, coverUri: undefined };
            }
          })
      );

      setAlbums(albumsWithCovers);
    } catch (e) {
      console.log('Error loading albums:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const renderAlbumItem = ({ item }: { item: AlbumWithCover }) => {
    const isSelected = item.id === selectedAlbumId;
    
    return (
      <TouchableOpacity
        style={[
          styles.albumRow,
          { backgroundColor: isSelected ? `${t.terracotta}15` : 'transparent' },
        ]}
        onPress={() => {
          onSelectAlbum(item);
          onClose();
        }}
      >
        <View style={[styles.albumCover, { backgroundColor: t.surface }]}>
          {item.coverUri ? (
            <Image
              source={{ uri: item.coverUri }}
              style={styles.coverImage}
              contentFit="cover"
            />
          ) : (
            <Ionicons name="images-outline" size={24} color={t.textMuted} />
          )}
        </View>
        <View style={styles.albumInfo}>
          <Text style={[styles.albumTitle, { color: t.text }]} numberOfLines={1}>
            {item.title}
          </Text>
          <Text style={[styles.albumCount, { color: t.textMuted }]}>
            {item.assetCount.toLocaleString()} photos
          </Text>
        </View>
        {isSelected && (
          <Ionicons name="checkmark-circle" size={24} color={t.terracotta} />
        )}
      </TouchableOpacity>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: t.text }]}>Choose Album</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={t.text} />
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={t.terracotta} />
            <Text style={[styles.loadingText, { color: t.textMuted }]}>
              Loading albums...
            </Text>
          </View>
        ) : (
          <FlatList
            data={albums}
            keyExtractor={(item) => item.id}
            renderItem={renderAlbumItem}
            contentContainerStyle={styles.listContent}
            ListHeaderComponent={
              <TouchableOpacity
                style={[
                  styles.albumRow,
                  styles.allPhotosRow,
                  { backgroundColor: selectedAlbumId === null ? `${t.terracotta}15` : 'transparent' },
                ]}
                onPress={() => {
                  onSelectAlbum(null);
                  onClose();
                }}
              >
                <View style={[styles.albumCover, styles.allPhotosCover, { backgroundColor: t.terracotta }]}>
                  <Ionicons name="images" size={24} color="#fff" />
                </View>
                <View style={styles.albumInfo}>
                  <Text style={[styles.albumTitle, { color: t.text }]}>
                    All Photos
                  </Text>
                  <Text style={[styles.albumCount, { color: t.textMuted }]}>
                    {allPhotosCount.toLocaleString()} photos
                  </Text>
                </View>
                {selectedAlbumId === null && (
                  <Ionicons name="checkmark-circle" size={24} color={t.terracotta} />
                )}
              </TouchableOpacity>
            }
            ItemSeparatorComponent={() => (
              <View style={[styles.separator, { backgroundColor: t.border }]} />
            )}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  title: {
    ...typography.titleLg,
  },
  closeButton: {
    padding: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  loadingText: {
    ...typography.body,
  },
  listContent: {
    paddingVertical: spacing.sm,
  },
  albumRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    gap: spacing.md,
  },
  allPhotosRow: {
    marginBottom: spacing.xs,
  },
  albumCover: {
    width: 56,
    height: 56,
    borderRadius: radius.md,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  allPhotosCover: {},
  coverImage: {
    width: '100%',
    height: '100%',
  },
  albumInfo: {
    flex: 1,
    gap: 2,
  },
  albumTitle: {
    ...typography.titleSm,
  },
  albumCount: {
    ...typography.bodySm,
  },
  separator: {
    height: 1,
    marginLeft: 56 + spacing.lg + spacing.md,
  },
});
