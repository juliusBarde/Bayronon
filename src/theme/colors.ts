export const colors = {

  light: {
    background: '#FFFFFF',
    card: '#F4F4F5',
    elevated: '#E4E4E7',
    text: '#111418',
    textSecondary: '#52525B',
    textTertiary: '#71717A',
    textMuted: '#A1A1AA',
    border: '#E4E4E7',
    cardBorder: '#E4E4E7',
    incomeColor: '#16A34A',
    accent: '#4F46E5',
  },
    dark: {
    background: '#111418',
    card: '#1A1F24',
    elevated: '#2B333C',
    text: '#FFFFFF',
    textSecondary: '#B6BDC7',
    textTertiary: '#9AA4B2',
    textMuted: '#C2C9D1',
    border: '#2B333C',
    cardBorder: '#252B31',
    incomeColor: '#4ADE80',
    accent: '#22C55E',
  },
} as const;

export type Colors = typeof colors;
export type ThemeColors = (typeof colors)['dark'];
