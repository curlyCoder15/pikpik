import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography, spacing, radius } from '../constants/tokens';
import { useColors } from '../hooks/useColors';

export interface SizeFilter {
  type: 'all' | 'huge' | 'large' | 'medium' | 'small';
  minBytes?: number;
  maxBytes?: number;
}

interface SizeFilterModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectFilter: (filter: SizeFilter) => void;
  currentFilter: SizeFilter;
}

const SIZE_OPTIONS: Array<{
  filter: SizeFilter;
  label: string;
  description: string;
  icon: string;
}> = [
  {
    filter: { type: 'all' },
    label: 'All Sizes',
    description: 'Show everything',
    icon: 'apps',
  },
  {
    filter: { type: 'huge', minBytes: 100 * 1024 * 1024 },
    label: 'Huge',
    description: 'Over 100 MB — videos & RAW photos',
    icon: 'videocam',
  },
  {
    filter: { type: 'large', minBytes: 10 * 1024 * 1024, maxBytes: 100 * 1024 * 1024 },
    label: 'Large',
    description: '10 - 100 MB — best for freeing space',
    icon: 'cloud-upload',
  },
  {
    filter: { type: 'medium', minBytes: 5 * 1024 * 1024, maxBytes: 10 * 1024 * 1024 },
    label: 'Medium',
    description: '5 - 10 MB',
    icon: 'cloud',
  },
  {
    filter: { type: 'small', maxBytes: 5 * 1024 * 1024 },
    label: 'Small',
    description: 'Under 5 MB',
    icon: 'cloud-outline',
  },
];

export function SizeFilterModal({
  visible,
  onClose,
  onSelectFilter,
  currentFilter,
}: SizeFilterModalProps) {
  const t = useColors();
  const insets = useSafeAreaInsets();

  const handleSelect = (filter: SizeFilter) => {
    onSelectFilter(filter);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: t.border }]}>
          <View style={{ width: 32 }} />
          <Text style={[styles.title, { color: t.text }]}>Filter by Size</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={t.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {SIZE_OPTIONS.map((option) => {
            const isSelected = currentFilter.type === option.filter.type;
            return (
              <TouchableOpacity
                key={option.filter.type}
                style={[
                  styles.optionRow,
                  { backgroundColor: isSelected ? `${t.terracotta}15` : t.surface },
                ]}
                onPress={() => handleSelect(option.filter)}
              >
                <View style={[
                  styles.optionIcon, 
                  { backgroundColor: isSelected ? t.terracotta : t.surface, borderWidth: isSelected ? 0 : 1, borderColor: t.border }
                ]}>
                  <Ionicons name={option.icon as any} size={20} color={isSelected ? '#fff' : t.textMuted} />
                </View>
                <View style={styles.optionInfo}>
                  <Text style={[styles.optionLabel, { color: t.text }]}>{option.label}</Text>
                  <Text style={[styles.optionDescription, { color: t.textMuted }]}>{option.description}</Text>
                </View>
                {isSelected && (
                  <Ionicons name="checkmark-circle" size={24} color={t.terracotta} />
                )}
              </TouchableOpacity>
            );
          })}
          
          <View style={[styles.tipCard, { backgroundColor: `${t.warning}15` }]}>
            <Ionicons name="bulb" size={20} color={t.warning} />
            <Text style={[styles.tipText, { color: t.textSub }]}>
              Tip: Filter by "Large" to quickly free up storage by reviewing your biggest files first.
            </Text>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

export function getSizeFilterLabel(filter: SizeFilter): string {
  switch (filter.type) {
    case 'huge': return '>100MB';
    case 'large': return '10-100MB';
    case 'medium': return '5-10MB';
    case 'small': return '<5MB';
    default: return 'All';
  }
}

// Re-exported from utils/format for backwards compat with existing imports.
export { formatFileSize } from '../utils/format';

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: spacing.lg, 
    paddingVertical: spacing.md, 
    borderBottomWidth: 1 
  },
  title: { ...typography.titleLg },
  closeButton: { padding: 4 },
  scrollView: { flex: 1 },
  scrollContent: { padding: spacing.lg, gap: spacing.sm },
  optionRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: spacing.md, 
    borderRadius: radius.xl,
    gap: spacing.md,
  },
  optionIcon: { 
    width: 44, 
    height: 44, 
    borderRadius: 14, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  optionInfo: { flex: 1 },
  optionLabel: { ...typography.titleSm },
  optionDescription: { ...typography.bodySm, marginTop: 2 },
  tipCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.xl,
    marginTop: spacing.md,
  },
  tipText: { flex: 1, ...typography.bodySm },
});
