import React from 'react';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';
import { colors } from '../constants/tokens';

interface PickHeartLogoProps {
  size?: number;
  showGradient?: boolean;
  darkMode?: boolean;
}

export function PickHeartLogo({ 
  size = 56, 
  showGradient = true, 
  darkMode = false 
}: PickHeartLogoProps) {
  const t = darkMode ? colors.dark : colors.light;
  const gradientId = 'pickHeartGradient';
  
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 56 56"
      accessibilityLabel="Pikpik logo"
    >
      <Defs>
        <LinearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={t.terracotta} />
          <Stop offset="100%" stopColor={t.peach} />
        </LinearGradient>
      </Defs>
      
      {/* Heart shape */}
      <Path
        d="M28 48 L12 32 C6 26 6 16 14 12 C20 8 26 12 28 18 C30 12 36 8 42 12 C50 16 50 26 44 32 Z"
        fill={showGradient ? `url(#${gradientId})` : t.terracotta}
      />
      
      {/* Checkmark */}
      <Path
        d="M20 28 L26 34 L38 22"
        stroke="white"
        strokeWidth={4}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </Svg>
  );
}
