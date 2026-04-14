import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography, spacing, radius } from '../constants/tokens';
import { useColors } from '../hooks/useColors';

export interface DateFilter {
  type: 'all' | 'year' | 'month';
  year?: number;
  month?: number; // 0-11
}

interface DateFilterModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectFilter: (filter: DateFilter) => void;
  currentFilter: DateFilter;
  availableYears: number[];
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export function DateFilterModal({
  visible,
  onClose,
  onSelectFilter,
  currentFilter,
  availableYears,
}: DateFilterModalProps) {
  const t = useColors();
  const insets = useSafeAreaInsets();
  const [selectedYear, setSelectedYear] = useState<number | null>(currentFilter.year ?? null);
  const [view, setView] = useState<'years' | 'months'>('years');

  useEffect(() => {
    if (visible) {
      setSelectedYear(currentFilter.year ?? null);
      setView(currentFilter.type === 'month' ? 'months' : 'years');
    }
  }, [visible, currentFilter]);

  const handleSelectYear = (year: number) => {
    setSelectedYear(year);
    setView('months');
  };

  const handleSelectMonth = (month: number) => {
    if (selectedYear) {
      onSelectFilter({ type: 'month', year: selectedYear, month });
      onClose();
    }
  };

  const handleSelectYearOnly = () => {
    if (selectedYear) {
      onSelectFilter({ type: 'year', year: selectedYear });
      onClose();
    }
  };

  const handleSelectAll = () => {
    onSelectFilter({ type: 'all' });
    onClose();
  };

  const currentYear = new Date().getFullYear();
  const years = availableYears.length > 0 
    ? availableYears 
    : Array.from({ length: 10 }, (_, i) => currentYear - i);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: t.border }]}>
          {view === 'months' ? (
            <TouchableOpacity onPress={() => setView('years')} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color={t.text} />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 32 }} />
          )}
          <Text style={[styles.title, { color: t.text }]}>
            {view === 'years' ? 'Filter by Date' : `${selectedYear}`}
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={t.text} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {view === 'years' ? (
            <>
              {/* All Photos option */}
              <TouchableOpacity
                style={[
                  styles.optionRow,
                  { backgroundColor: currentFilter.type === 'all' ? `${t.terracotta}15` : t.surface },
                ]}
                onPress={handleSelectAll}
              >
                <View style={[styles.optionIcon, { backgroundColor: t.terracotta }]}>
                  <Ionicons name="images" size={20} color="#fff" />
                </View>
                <Text style={[styles.optionText, { color: t.text }]}>All Time</Text>
                {currentFilter.type === 'all' && (
                  <Ionicons name="checkmark-circle" size={24} color={t.terracotta} />
                )}
              </TouchableOpacity>

              <Text style={[styles.sectionTitle, { color: t.textMuted }]}>BY YEAR</Text>

              {years.map(year => {
                const isSelected = currentFilter.type === 'year' && currentFilter.year === year;
                return (
                  <TouchableOpacity
                    key={year}
                    style={[
                      styles.optionRow,
                      { backgroundColor: isSelected ? `${t.terracotta}15` : t.surface },
                    ]}
                    onPress={() => handleSelectYear(year)}
                  >
                    <View style={[styles.optionIcon, { backgroundColor: t.surface, borderWidth: 1, borderColor: t.border }]}>
                      <Text style={[styles.yearIcon, { color: t.text }]}>{String(year).slice(-2)}</Text>
                    </View>
                    <Text style={[styles.optionText, { color: t.text }]}>{year}</Text>
                    <Ionicons name="chevron-forward" size={20} color={t.textMuted} />
                  </TouchableOpacity>
                );
              })}
            </>
          ) : (
            <>
              {/* Year only option */}
              <TouchableOpacity
                style={[
                  styles.optionRow,
                  { backgroundColor: currentFilter.type === 'year' && currentFilter.year === selectedYear ? `${t.terracotta}15` : t.surface },
                ]}
                onPress={handleSelectYearOnly}
              >
                <View style={[styles.optionIcon, { backgroundColor: t.terracotta }]}>
                  <Ionicons name="calendar" size={20} color="#fff" />
                </View>
                <Text style={[styles.optionText, { color: t.text }]}>All of {selectedYear}</Text>
                {currentFilter.type === 'year' && currentFilter.year === selectedYear && (
                  <Ionicons name="checkmark-circle" size={24} color={t.terracotta} />
                )}
              </TouchableOpacity>

              <Text style={[styles.sectionTitle, { color: t.textMuted }]}>BY MONTH</Text>

              {MONTHS.map((month, index) => {
                const isSelected = 
                  currentFilter.type === 'month' && 
                  currentFilter.year === selectedYear && 
                  currentFilter.month === index;
                
                // Don't show future months for current year
                const isFuture = selectedYear === currentYear && index > new Date().getMonth();
                if (isFuture) return null;

                return (
                  <TouchableOpacity
                    key={month}
                    style={[
                      styles.optionRow,
                      { backgroundColor: isSelected ? `${t.terracotta}15` : t.surface },
                    ]}
                    onPress={() => handleSelectMonth(index)}
                  >
                    <View style={[styles.optionIcon, { backgroundColor: t.surface, borderWidth: 1, borderColor: t.border }]}>
                      <Text style={[styles.monthIcon, { color: t.textSub }]}>{month.slice(0, 3)}</Text>
                    </View>
                    <Text style={[styles.optionText, { color: t.text }]}>{month}</Text>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={24} color={t.terracotta} />
                    )}
                  </TouchableOpacity>
                );
              })}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}

export function getDateFilterLabel(filter: DateFilter): string {
  if (filter.type === 'all') return 'All Time';
  if (filter.type === 'year') return String(filter.year);
  if (filter.type === 'month' && filter.year && filter.month !== undefined) {
    return `${MONTHS[filter.month].slice(0, 3)} ${filter.year}`;
  }
  return 'All Time';
}

export function getDateRange(filter: DateFilter): { start: number; end: number } | null {
  if (filter.type === 'all') return null;
  
  if (filter.type === 'year' && filter.year) {
    const start = new Date(filter.year, 0, 1).getTime();
    const end = new Date(filter.year + 1, 0, 1).getTime() - 1;
    return { start, end };
  }
  
  if (filter.type === 'month' && filter.year && filter.month !== undefined) {
    const start = new Date(filter.year, filter.month, 1).getTime();
    const end = new Date(filter.year, filter.month + 1, 1).getTime() - 1;
    return { start, end };
  }
  
  return null;
}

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
  backButton: { padding: 4 },
  title: { ...typography.titleLg },
  closeButton: { padding: 4 },
  scrollView: { flex: 1 },
  scrollContent: { padding: spacing.lg, gap: spacing.sm },
  sectionTitle: { 
    fontSize: 12, 
    fontWeight: '600', 
    letterSpacing: 0.5, 
    marginTop: spacing.md, 
    marginBottom: spacing.xs,
    marginLeft: spacing.xs,
  },
  optionRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    padding: spacing.md, 
    borderRadius: radius.xl,
    gap: spacing.md,
  },
  optionIcon: { 
    width: 40, 
    height: 40, 
    borderRadius: 12, 
    justifyContent: 'center', 
    alignItems: 'center' 
  },
  yearIcon: { fontSize: 14, fontWeight: '700' },
  monthIcon: { fontSize: 11, fontWeight: '600' },
  optionText: { flex: 1, ...typography.body, fontWeight: '500' },
});
