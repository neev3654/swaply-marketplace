import { Platform } from 'react-native';

// Swaply Design System — Light Mode Tokens (Forest Green + Warm Amber)

export const Colors = {
  // Primary — Deep Forest Green (trust, sustainability, campus identity)
  primary: '#2D6A4F',
  primaryLight: '#40916C',
  primaryDark: '#1B4332',
  primaryFaded: '#E8F5EE',
  primaryBorder: '#B7E4C7',

  // Secondary — Warm Amber (energy, highlights, student value)
  secondary: '#E8A317',
  secondaryLight: '#FEF3C7',
  secondaryDark: '#B45309',

  // Neutrals & Surfaces
  white: '#FFFFFF',
  background: '#F7F8FA',
  surface: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  surfaceElevated: '#FFFFFF',
  border: '#E5E7EB',
  borderLight: '#F3F4F6',
  borderFocus: '#2D6A4F',
  divider: '#EEF0F3',

  // Text
  textPrimary: '#111827',
  textSecondary: '#4B5563',
  textTertiary: '#9CA3AF',
  textInverse: '#FFFFFF',
  textLink: '#2D6A4F',

  // Semantic Status
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#D97706',
  warningLight: '#FEF3C7',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  info: '#2563EB',
  infoLight: '#DBEAFE',

  // Marketplace Listing Statuses
  available: '#16A34A',
  availableBg: '#DCFCE7',
  reserved: '#D97706',
  reservedBg: '#FEF3C7',
  sold: '#DC2626',
  soldBg: '#FEE2E2',
  inactive: '#6B7280',
  inactiveBg: '#F3F4F6',

  // Enquiry Statuses
  pending: '#D97706',
  pendingBg: '#FEF3C7',
  accepted: '#16A34A',
  acceptedBg: '#DCFCE7',
  rejected: '#DC2626',
  rejectedBg: '#FEE2E2',

  // Misc
  overlay: 'rgba(17, 24, 39, 0.52)',
  shadow: 'rgba(17, 24, 39, 0.08)',
  skeleton: '#E5E7EB',
  skeletonHighlight: '#F3F4F6',
} as const;

export const Typography = {
  fonts: {
    regular: 'System',
    medium: 'System',
    semibold: 'System',
    bold: 'System',
    mono: Platform.select({
      ios: 'Menlo',
      android: 'monospace',
      default: 'monospace',
    }),
  },
  sizes: {
    xs: 11,
    sm: 13,
    md: 15,
    lg: 17,
    xl: 20,
    xxl: 24,
    xxxl: 28,
    display: 32,
  },
  weights: {
    regular: '400' as const,
    medium: '500' as const,
    semibold: '600' as const,
    bold: '700' as const,
  },
  lineHeights: {
    tight: 1.2,
    snug: 1.35,
    normal: 1.5,
    relaxed: 1.65,
  },
} as const;

export const Spacing = {
  xxs: 2,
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
  xs: 4,
  sm: 6,
  md: 8,
  lg: 12,
  xl: 16,
  full: 9999,
} as const;

export const IconSizes = {
  xs: 14,
  sm: 16,
  md: 20,
  lg: 24,
  xl: 32,
  xxl: 44,
} as const;

export const Layout = {
  screenPadding: Spacing.lg,
  cardPadding: 14,
  touchTargetMin: 48,
  tabBarHeight: 60,
  headerHeight: 56,
} as const;

export const Shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0,
    shadowRadius: 0,
    elevation: 0,
  },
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
    shadowRadius: 5,
    elevation: 2,
  },
  lg: {
    shadowColor: Colors.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 4,
  },
} as const;
