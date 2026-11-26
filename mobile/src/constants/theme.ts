// Swaply Design System - Color Palette & Theme Constants

export const Colors = {
  // Primary - Deep Forest Green (trust, sustainability, campus feel)
  primary: '#2D6A4F',
  primaryLight: '#40916C',
  primaryDark: '#1B4332',
  primaryFaded: '#D8F3DC',

  // Secondary - Warm Gold (energy, value, student life)
  secondary: '#E8A317',
  secondaryLight: '#F2C94C',
  secondaryDark: '#C68A0A',

  // Neutrals
  white: '#FFFFFF',
  background: '#F8F9FA',
  surface: '#FFFFFF',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  divider: '#EDF2F7',

  // Text
  textPrimary: '#1A202C',
  textSecondary: '#4A5568',
  textTertiary: '#A0AEC0',
  textInverse: '#FFFFFF',
  textLink: '#2D6A4F',

  // Status
  success: '#38A169',
  successLight: '#C6F6D5',
  warning: '#DD6B20',
  warningLight: '#FEFCBF',
  error: '#E53E3E',
  errorLight: '#FED7D7',
  info: '#3182CE',
  infoLight: '#BEE3F8',

  // Listing statuses
  available: '#38A169',
  reserved: '#DD6B20',
  sold: '#E53E3E',

  // Misc
  overlay: 'rgba(0, 0, 0, 0.5)',
  shadow: 'rgba(0, 0, 0, 0.08)',
  skeleton: '#E2E8F0',
} as const;

export const Typography = {
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 30,
    display: 36,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeights: {
    tight: 1.2,
    normal: 1.5,
    relaxed: 1.75,
  },
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  section: 40,
} as const;

export const BorderRadius = {
  sm: 6,
  md: 10,
  lg: 14,
  xl: 20,
  full: 9999,
} as const;

export const Shadows = {
  sm: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
    elevation: 1,
  },
  md: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 4,
    elevation: 3,
  },
  lg: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 5,
  },
} as const;
