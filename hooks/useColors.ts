import { colors } from '../constants/tokens';
import { useTheme } from '../context/ThemeContext';

export function useColors() {
  const { isDark } = useTheme();
  return isDark ? colors.dark : colors.light;
}
