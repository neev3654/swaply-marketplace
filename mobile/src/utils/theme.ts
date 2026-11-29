import { StyleSheet } from 'react-native';
import { Colors, Typography } from '@/constants';

export const TextStyles = StyleSheet.create({
  h1: {
    fontSize: Typography.sizes.xxxl,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  h2: {
    fontSize: Typography.sizes.xxl,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
    lineHeight: 30,
    letterSpacing: -0.3,
  },
  h3: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.textPrimary,
    lineHeight: 26,
  },
  title: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
    lineHeight: 23,
  },
  subtitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
    lineHeight: 21,
  },
  body: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.regular,
    color: Colors.textPrimary,
    lineHeight: 22,
  },
  bodySmall: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.regular,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  label: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
    lineHeight: 18,
  },
  caption: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.medium,
    color: Colors.textTertiary,
    lineHeight: 15,
  },
  price: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.primaryDark,
    lineHeight: 22,
  },
});

export type BadgeStatusKey =
  | 'Available'
  | 'Reserved'
  | 'Sold'
  | 'Inactive'
  | 'Pending'
  | 'Accepted'
  | 'Rejected'
  | 'For Sale'
  | 'Free'
  | 'Exchange'
  | 'Placeholder';

export interface StatusTheme {
  label: string;
  textColor: string;
  backgroundColor: string;
  borderColor: string;
}

const STATUS_THEME_MAP: Record<BadgeStatusKey, StatusTheme> = {
  Available: {
    label: 'Available',
    textColor: Colors.available,
    backgroundColor: Colors.availableBg,
    borderColor: '#BBF7D0',
  },
  Reserved: {
    label: 'Reserved',
    textColor: Colors.reserved,
    backgroundColor: Colors.reservedBg,
    borderColor: '#FDE68A',
  },
  Sold: {
    label: 'Sold',
    textColor: Colors.sold,
    backgroundColor: Colors.soldBg,
    borderColor: '#FECACA',
  },
  Inactive: {
    label: 'Inactive',
    textColor: Colors.inactive,
    backgroundColor: Colors.inactiveBg,
    borderColor: Colors.border,
  },
  Pending: {
    label: 'Pending',
    textColor: Colors.pending,
    backgroundColor: Colors.pendingBg,
    borderColor: '#FDE68A',
  },
  Accepted: {
    label: 'Accepted',
    textColor: Colors.accepted,
    backgroundColor: Colors.acceptedBg,
    borderColor: '#BBF7D0',
  },
  Rejected: {
    label: 'Rejected',
    textColor: Colors.rejected,
    backgroundColor: Colors.rejectedBg,
    borderColor: '#FECACA',
  },
  'For Sale': {
    label: 'For Sale',
    textColor: Colors.primaryDark,
    backgroundColor: Colors.primaryFaded,
    borderColor: Colors.primaryBorder,
  },
  Free: {
    label: 'Free',
    textColor: Colors.success,
    backgroundColor: Colors.successLight,
    borderColor: '#BBF7D0',
  },
  Exchange: {
    label: 'Exchange',
    textColor: Colors.info,
    backgroundColor: Colors.infoLight,
    borderColor: '#BFDBFE',
  },
  Placeholder: {
    label: 'Development Preview',
    textColor: Colors.secondaryDark,
    backgroundColor: Colors.secondaryLight,
    borderColor: '#FDE68A',
  },
};

const UPPERCASE_STATUS_ALIASES: Record<string, BadgeStatusKey> = {
  AVAILABLE: 'Available',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  INACTIVE: 'Inactive',
  DELETED: 'Rejected',
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  REJECTED: 'Rejected',
  CANCELLED: 'Inactive',
  SALE: 'For Sale',
  FREE: 'Free',
  EXCHANGE: 'Exchange',
};

export function getStatusTheme(status: BadgeStatusKey | string): StatusTheme {
  if (status in STATUS_THEME_MAP) {
    return STATUS_THEME_MAP[status as BadgeStatusKey];
  }

  const mapped = UPPERCASE_STATUS_ALIASES[status];
  if (mapped) {
    return STATUS_THEME_MAP[mapped];
  }

  return {
    label: status,
    textColor: Colors.textSecondary,
    backgroundColor: Colors.surfaceMuted,
    borderColor: Colors.border,
  };
}

export function formatListingPrice(price: number | null, listingType?: string): string {
  if (listingType === 'FREE' || listingType === 'Free' || price === 0) {
    return 'Free';
  }
  if (listingType === 'EXCHANGE' || listingType === 'Exchange') {
    return 'Exchange';
  }
  if (typeof price !== 'number' || Number.isNaN(price)) {
    return '—';
  }
  // Backend stores prices in integer paise (1 INR = 100 paise)
  const rupees = price / 100;
  return `₹${rupees.toLocaleString('en-IN', {
    maximumFractionDigits: Number.isInteger(rupees) ? 0 : 2,
  })}`;
}
