import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { typography, spacing, radius } from '../constants/tokens';
import { useColors } from '../hooks/useColors';
import { BackSwipeZone } from '../components/BackSwipeZone';

interface HelpScreenProps {
  onBack: () => void;
}

interface HelpSection {
  title: string;
  items: Array<{
    icon: string;
    iconColor?: string;
    title: string;
    description: string;
  }>;
}

const HELP_SECTIONS: HelpSection[] = [
  {
    title: 'SWIPE GESTURES',
    items: [
      {
        icon: 'arrow-back',
        iconColor: '#EF4444',
        title: 'Swipe Left → Delete',
        description: 'Photo goes to your delete queue. Review before permanently deleting.',
      },
      {
        icon: 'arrow-forward',
        iconColor: '#22C55E',
        title: 'Swipe Right → Keep',
        description: 'Photo stays in your library. Move on to the next one.',
      },
      {
        icon: 'arrow-up',
        iconColor: '#EAB308',
        title: 'Swipe Up → Favorite',
        description: 'Mark as a favorite. Photo stays and gets a special tag.',
      },
    ],
  },
  {
    title: 'FILTERS',
    items: [
      {
        icon: 'calendar-outline',
        title: 'Date Filter',
        description: 'Focus on a specific year or month. Great for cleaning up old photos.',
      },
      {
        icon: 'cloud-outline',
        title: 'Size Filter',
        description: 'Find large files (>10MB) to free up storage quickly.',
      },
      {
        icon: 'albums-outline',
        title: 'Media Type',
        description: 'Switch between all media, photos only, or videos only.',
      },
      {
        icon: 'folder-outline',
        title: 'Albums',
        description: 'Pick a specific album to focus your cleanup session.',
      },
    ],
  },
  {
    title: 'REVIEW & DELETE',
    items: [
      {
        icon: 'trash-outline',
        title: 'Pending Deletes',
        description: 'Photos you swipe left go to a queue. Nothing is deleted immediately.',
      },
      {
        icon: 'checkmark-done-outline',
        title: 'Review Screen',
        description: 'See all pending deletes in a grid. Restore any you change your mind about.',
      },
      {
        icon: 'warning-outline',
        title: 'Confirm Delete',
        description: 'Only when you tap "Delete All" are photos permanently removed.',
      },
    ],
  },
  {
    title: 'VIDEOS & iCLOUD',
    items: [
      {
        icon: 'cloud-outline',
        iconColor: '#4A90E2',
        title: 'Why some videos say "Preview only"',
        description: 'iOS evicts older videos to iCloud to free up space on your phone — only a thumbnail stays local. The thumbnail shows on the card so you can still decide keep/delete, but playback needs the full file.',
      },
      {
        icon: 'wifi-outline',
        title: 'How to make them play',
        description: 'Connect to wifi and give Pikpik a few seconds on each card — iOS downloads the video in the background. The next video starts downloading as soon as you reach the current one, so a steady pace works best.',
      },
      {
        icon: 'phone-portrait-outline',
        title: 'Or change iOS Photos settings',
        description: 'Settings → Photos → switch from "Optimize iPhone Storage" to "Download and Keep Originals". Uses more storage, but every video plays instantly.',
      },
    ],
  },
  {
    title: 'TIPS',
    items: [
      {
        icon: 'bulb-outline',
        iconColor: '#EAB308',
        title: 'Start with Large Files',
        description: 'Use the size filter to find big videos and photos first — maximum storage savings.',
      },
      {
        icon: 'time-outline',
        title: 'Work in Sessions',
        description: 'You have 50 free swipes per day. Short daily sessions add up fast.',
      },
      {
        icon: 'refresh-outline',
        title: 'Already Reviewed',
        description: 'Photos you\'ve swiped won\'t show again. Reset in Settings if you want a fresh start.',
      },
    ],
  },
];

export function HelpScreen({ onBack }: HelpScreenProps) {
  const t = useColors();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { backgroundColor: t.bg, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <TouchableOpacity onPress={onBack} style={styles.backButton}>
          <Ionicons name="chevron-back" size={24} color={t.text} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: t.text }]}>How to Use</Text>
        <View style={{ width: 32 }} />
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Quick visual guide */}
        <View style={[styles.quickGuide, { backgroundColor: t.surface }]}>
          <View style={styles.quickGuideRow}>
            <View style={styles.quickGuideItem}>
              <View style={[styles.quickGuideIcon, { backgroundColor: '#EF444420' }]}>
                <Ionicons name="arrow-back" size={24} color="#EF4444" />
              </View>
              <Text style={[styles.quickGuideLabel, { color: t.text }]}>Delete</Text>
            </View>
            <View style={styles.quickGuideItem}>
              <View style={[styles.quickGuideIcon, { backgroundColor: '#EAB30820' }]}>
                <Ionicons name="arrow-up" size={24} color="#EAB308" />
              </View>
              <Text style={[styles.quickGuideLabel, { color: t.text }]}>Fave</Text>
            </View>
            <View style={styles.quickGuideItem}>
              <View style={[styles.quickGuideIcon, { backgroundColor: '#22C55E20' }]}>
                <Ionicons name="arrow-forward" size={24} color="#22C55E" />
              </View>
              <Text style={[styles.quickGuideLabel, { color: t.text }]}>Keep</Text>
            </View>
          </View>
        </View>

        {/* Help sections */}
        {HELP_SECTIONS.map((section, sectionIndex) => (
          <View key={section.title} style={styles.section}>
            <Text style={[styles.sectionTitle, { color: t.textMuted }]}>{section.title}</Text>
            <View style={[styles.sectionCard, { backgroundColor: t.surface }]}>
              {section.items.map((item, itemIndex) => (
                <View key={item.title}>
                  <View style={styles.helpItem}>
                    <View style={[styles.helpIcon, { backgroundColor: `${item.iconColor || t.terracotta}15` }]}>
                      <Ionicons 
                        name={item.icon as any} 
                        size={20} 
                        color={item.iconColor || t.terracotta} 
                      />
                    </View>
                    <View style={styles.helpContent}>
                      <Text style={[styles.helpTitle, { color: t.text }]}>{item.title}</Text>
                      <Text style={[styles.helpDescription, { color: t.textMuted }]}>{item.description}</Text>
                    </View>
                  </View>
                  {itemIndex < section.items.length - 1 && (
                    <View style={[styles.divider, { backgroundColor: t.border }]} />
                  )}
                </View>
              ))}
            </View>
          </View>
        ))}

        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: t.textMuted }]}>
            Questions? Tap "Send Feedback" in Settings
          </Text>
        </View>
      </ScrollView>

      <BackSwipeZone onBack={onBack} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  backButton: { padding: 4 },
  headerTitle: { flex: 1, textAlign: 'center', ...typography.titleMd },
  scrollView: { flex: 1 },
  scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: 100 },
  quickGuide: { borderRadius: radius.xxl, padding: spacing.lg, marginBottom: spacing.lg },
  quickGuideRow: { flexDirection: 'row', justifyContent: 'space-around' },
  quickGuideItem: { alignItems: 'center', gap: spacing.xs },
  quickGuideIcon: { width: 56, height: 56, borderRadius: 16, justifyContent: 'center', alignItems: 'center' },
  quickGuideLabel: { ...typography.bodySm, fontWeight: '600' },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: 12, fontWeight: '600', letterSpacing: 0.5, marginBottom: spacing.sm, marginLeft: spacing.xs },
  sectionCard: { borderRadius: radius.xl, overflow: 'hidden' },
  helpItem: { flexDirection: 'row', padding: spacing.md, gap: spacing.md },
  helpIcon: { width: 40, height: 40, borderRadius: 12, justifyContent: 'center', alignItems: 'center' },
  helpContent: { flex: 1 },
  helpTitle: { ...typography.titleSm, marginBottom: 2 },
  helpDescription: { ...typography.bodySm, lineHeight: 18 },
  divider: { height: 1, marginLeft: 56 + spacing.md },
  footer: { alignItems: 'center', paddingVertical: spacing.xl },
  footerText: { ...typography.bodySm },
});
