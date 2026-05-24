/**
 * Pikpik Design Tokens
 * "Pick. Keep. Breathe."
 */

// ─── SPACING (8px base) ───────────────────────────────────────────────────────

export const spacing = {
  xxs: 4,
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 24,
  xxl: 32,
  xxxl: 40,
  huge: 48,
  massive: 64,
} as const;

// ─── TYPOGRAPHY ───────────────────────────────────────────────────────────────

export const typography = {
  displayLg: {
    fontSize: 32,
    fontWeight: '700' as const,
    fontFamily: 'Georgia',
    lineHeight: 38,
  },
  displayMd: {
    fontSize: 26,
    fontWeight: '700' as const,
    fontFamily: 'Georgia',
    lineHeight: 31,
  },
  displaySm: {
    fontSize: 22,
    fontWeight: '700' as const,
    fontFamily: 'Georgia',
    lineHeight: 28,
  },
  titleLg: {
    fontSize: 18,
    fontWeight: '700' as const,
    lineHeight: 25,
  },
  titleMd: {
    fontSize: 16,
    fontWeight: '600' as const,
    lineHeight: 22,
  },
  titleSm: {
    fontSize: 14,
    fontWeight: '600' as const,
    lineHeight: 20,
  },
  body: {
    fontSize: 15,
    fontWeight: '400' as const,
    lineHeight: 24,
  },
  bodySm: {
    fontSize: 14,
    fontWeight: '500' as const,
    lineHeight: 21,
  },
  caption: {
    fontSize: 12,
    fontWeight: '500' as const,
    lineHeight: 17,
  },
  micro: {
    fontSize: 10,
    fontWeight: '500' as const,
    lineHeight: 14,
  },
} as const;

// ─── BORDER RADIUS ────────────────────────────────────────────────────────────

export const radius = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  pill: 100,
} as const;

// ─── COLORS ───────────────────────────────────────────────────────────────────

export const colors = {
  light: {
    // Backgrounds
    bg: '#FAF5EF',
    surface: '#EDE4D8',
    surfaceHigh: '#F5EEE6',
    
    // Borders
    border: 'rgba(212,82,42,0.12)',
    borderStrong: 'rgba(212,82,42,0.25)',
    
    // Text
    text: '#1A1310',
    textSub: '#7A6A5A',
    textMuted: '#B0A090',
    textInverse: '#FFFFFF',
    
    // Brand
    terracotta: '#D4522A',
    terracottaLight: '#E8734A',
    peach: '#E8956B',
    
    // Semantic
    success: '#3D8B5A',
    successBg: 'rgba(61,139,90,0.12)',
    error: '#CC4422',
    errorBg: 'rgba(204,68,34,0.12)',
    warning: '#E8A030',
    warningBg: 'rgba(232,160,48,0.12)',
    
    // Overlays
    overlay: 'rgba(250,245,239,0.85)',
    overlayDark: 'rgba(26,19,16,0.6)',
    
    // Skeleton
    skeleton: '#E8E0D4',
    skeletonShimmer: '#F5EEE6',
  },
  dark: {
    // Backgrounds
    bg: '#1A1310',
    surface: '#2C2219',
    surfaceHigh: '#3A2E22',
    
    // Borders
    border: 'rgba(232,149,107,0.12)',
    borderStrong: 'rgba(232,149,107,0.25)',
    
    // Text
    text: '#F5EEE6',
    textSub: '#B0956E',
    textMuted: '#6A5A48',
    textInverse: '#1A1310',
    
    // Brand
    terracotta: '#D4522A',
    terracottaLight: '#E8734A',
    peach: '#E8956B',
    
    // Semantic
    success: '#4AAD6E',
    successBg: 'rgba(74,173,110,0.15)',
    error: '#E85544',
    errorBg: 'rgba(232,85,68,0.15)',
    warning: '#F0B040',
    warningBg: 'rgba(240,176,64,0.15)',
    
    // Overlays
    overlay: 'rgba(26,19,16,0.85)',
    overlayDark: 'rgba(0,0,0,0.7)',
    
    // Skeleton
    skeleton: '#3A2E22',
    skeletonShimmer: '#4A3E30',
  },
} as const;

export type ThemeColors = typeof colors.light;

// ─── SHADOWS (for iOS) ────────────────────────────────────────────────────────

export const shadows = {
  sm: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 4,
  },
  lg: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.16,
    shadowRadius: 32,
    elevation: 8,
  },
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 40,
    elevation: 10,
  },
  button: {
    shadowColor: '#D4522A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 6,
  },
} as const;

// ─── ANIMATIONS ───────────────────────────────────────────────────────────────

export const animation = {
  fast: 150,
  normal: 250,
  slow: 400,
  spring: {
    damping: 15,
    stiffness: 150,
    mass: 1,
  },
} as const;
