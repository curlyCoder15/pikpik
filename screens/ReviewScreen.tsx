import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, FlatList, Dimensions, Alert } from 'react-native';
import { Image } from 'expo-image';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import * as MediaLibrary from 'expo-media-library';
import { typography, spacing, radius } from '../constants/tokens';
import { useColors } from '../hooks/useColors';
import { BackSwipeZone } from '../components/BackSwipeZone';
import { LoadingPulse } from '../components/LoadingPulse';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const THUMB_SIZE = (SCREEN_WIDTH - spacing.lg * 2 - spacing.xs * 2) / 3;

interface ReviewScreenProps {
  toDeleteIds: string[];
  onBack: () => void;
  onConfirmDelete: () => void;
  onRemoveFromDelete: (id: string) => void;
  onClearAll: () => void;
}

export function ReviewScreen({ 
  toDeleteIds, 
  onBack, 
  onConfirmDelete, 
  onRemoveFromDelete,
  onClearAll,
}: ReviewScreenProps) {
  const t = useColors();
  const insets = useSafeAreaInsets();
  const [assets, setAssets] = useState<MediaLibrary.Asset[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    loadAssets();
  }, [toDeleteIds]);

  const loadAssets = async () => {
    if (toDeleteIds.length === 0) {
      setAssets([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      // Batched fetch — 10 native getAssetInfoAsync calls at a time. A queue
      // of 100+ photos in pure Promise.all was hitting peak-memory limits on
      // real devices and looking like a crash. Batching keeps the UI thread
      // responsive between chunks.
      const BATCH = 10;
      const all: MediaLibrary.AssetInfo[] = [];
      for (let i = 0; i < toDeleteIds.length; i += BATCH) {
        const chunk = toDeleteIds.slice(i, i + BATCH);
        const chunkResults = await Promise.all(
          chunk.map((id) => MediaLibrary.getAssetInfoAsync(id).catch(() => null))
        );
        for (const r of chunkResults) if (r) all.push(r);
      }
      setAssets(all);
    } catch (e) {
      console.log('Error loading assets:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleRestoreSelected = () => {
    if (selectedIds.size === 0) return;
    
    Alert.alert(
      'Restore Photos',
      `Remove ${selectedIds.size} photo${selectedIds.size > 1 ? 's' : ''} from delete queue?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Restore', 
          onPress: () => {
            selectedIds.forEach(id => onRemoveFromDelete(id));
            setSelectedIds(new Set());
          }
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Keep All Photos',
      'Remove all photos from delete queue? Nothing will be deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Keep All', onPress: onClearAll },
      ]
    );
  };

  const handleConfirmDelete = () => {
    Alert.alert(
      'Delete Photos',
      `Permanently delete ${assets.length} photo${assets.length > 1 ? 's' : ''}? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onConfirmDelete },
      ]
    );
  };

  const renderItem = ({ item }: { item: MediaLibrary.Asset }) => {
    const isSelected = selectedIds.has(item.id);
    
    return (
      <TouchableOpacity 
        style={styles.thumb}
        onPress={() => toggleSelect(item.id)}
        activeOpacity={0.8}
      >
        <Image 
          source={{ uri: item.uri }} 
          style={styles.thumbImage} 
          contentFit="cover"
        />
        <View style={[styles.thumbOverlay, isSelected && { backgroundColor: 'rgba(0,0,0,0.5)' }]}>
          {isSelected && (
            <View style={[styles.checkCircle, { backgroundColor: t.terracotta }]}>
              <Ionicons name="checkmark" size={16} color="#fff" />
            </View>
          )}
        </View>
        <View style={[styles.trashIcon, { backgroundColor: t.error }]}>
          <Ionicons name="trash" size={12} color="#fff" />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <View style={styles.headerCenter}>
          <Text style={[styles.headerTitle, { color: t.text }]}>Review Deletes</Text>
          <Text style={[styles.headerSubtitle, { color: t.textMuted }]}>
            {assets.length} photo{assets.length !== 1 ? 's' : ''} queued
          </Text>
        </View>
        {selectedIds.size > 0 ? (
          <TouchableOpacity onPress={handleRestoreSelected} style={styles.headerAction}>
            <Text style={[styles.headerActionText, { color: t.terracotta }]}>Restore</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 60 }} />
        )}
      </View>

      {/* Selection bar */}
      {selectedIds.size > 0 && (
        <View style={[styles.selectionBar, { backgroundColor: t.surface }]}>
          <Text style={[styles.selectionText, { color: t.text }]}>
            {selectedIds.size} selected
          </Text>
          <TouchableOpacity onPress={() => setSelectedIds(new Set())}>
            <Text style={[styles.clearText, { color: t.textMuted }]}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Grid */}
      {isLoading ? (
        <View style={styles.emptyState}>
          <LoadingPulse label="Loading your queue…" />
        </View>
      ) : assets.length === 0 ? (
        <View style={styles.emptyState}>
          <Ionicons name="checkmark-circle" size={64} color={t.success} />
          <Text style={[styles.emptyTitle, { color: t.text }]}>Nothing in the queue.</Text>
          <Text style={[styles.emptySubtitle, { color: t.textMuted }]}>
            Photos you swipe left land here first. Nothing is deleted until you confirm.
          </Text>
        </View>
      ) : (
        <FlatList
          data={assets}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          numColumns={3}
          contentContainerStyle={styles.grid}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Footer */}
      {assets.length > 0 && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + spacing.md }]}>
          <TouchableOpacity 
            style={[styles.keepAllButton, { backgroundColor: t.surface }]}
            onPress={handleClearAll}
          >
            <Ionicons name="arrow-undo" size={20} color={t.text} />
            <Text style={[styles.keepAllText, { color: t.text }]}>Keep All</Text>
          </TouchableOpacity>
          
          <TouchableOpacity style={styles.deleteButton} onPress={handleConfirmDelete}>
            <LinearGradient
              colors={[t.error, '#ff6b6b']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.deleteGradient}
            >
              <Ionicons name="trash" size={20} color="#fff" />
              <Text style={styles.deleteText}>Delete {assets.length}</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      )}

      <BackSwipeZone onBack={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  backButton: { padding: 4 },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { ...typography.titleMd },
  headerSubtitle: { ...typography.bodySm, marginTop: 2 },
  headerAction: { padding: 4, minWidth: 60, alignItems: 'flex-end' },
  headerActionText: { ...typography.body, fontWeight: '600' },
  selectionBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, marginHorizontal: spacing.lg, borderRadius: radius.lg, marginBottom: spacing.sm },
  selectionText: { ...typography.bodySm, fontWeight: '600' },
  clearText: { ...typography.bodySm },
  grid: { paddingHorizontal: spacing.lg, paddingBottom: 120 },
  thumb: { width: THUMB_SIZE, height: THUMB_SIZE, marginRight: spacing.xs, marginBottom: spacing.xs, borderRadius: radius.md, overflow: 'hidden' },
  thumbImage: { width: '100%', height: '100%' },
  thumbOverlay: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  checkCircle: { width: 28, height: 28, borderRadius: 14, justifyContent: 'center', alignItems: 'center' },
  trashIcon: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, justifyContent: 'center', alignItems: 'center' },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.xxxl },
  emptyTitle: { ...typography.titleLg, marginTop: spacing.md },
  emptySubtitle: { ...typography.body, textAlign: 'center', marginTop: spacing.xs },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingTop: spacing.md },
  keepAllButton: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.md, borderRadius: radius.xl },
  keepAllText: { ...typography.titleSm, fontWeight: '600' },
  deleteButton: { flex: 1, borderRadius: radius.xl, overflow: 'hidden' },
  deleteGradient: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  deleteText: { ...typography.titleSm, color: '#fff', fontWeight: '700' },
});
