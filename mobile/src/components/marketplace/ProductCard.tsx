import React, { memo } from 'react';
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { BorderRadius, Colors, IconSizes, Shadows, Spacing, Typography } from '@/constants';
import { formatListingPrice } from '@/utils';
import { StatusBadge } from '../ui/StatusBadge';

export interface ProductCardItem {
  _id: string;
  title: string;
  price: number;
  category: string;
  condition: string;
  listingType: string;
  status: string;
  imageUrl?: string;
  college?: string;
}

interface ProductCardProps {
  item: ProductCardItem;
  layout?: 'grid' | 'list';
  isSaved?: boolean;
  onPress: (item: ProductCardItem) => void;
  onToggleSave?: (item: ProductCardItem) => void;
  style?: ViewStyle;
}

const PLACEHOLDER_ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  Books: 'book-outline',
  Electronics: 'laptop-outline',
  Furniture: 'bed-outline',
  Stationery: 'pencil-outline',
  Other: 'cube-outline',
};

function ProductCardComponent({
  item,
  layout = 'grid',
  isSaved = false,
  onPress,
  onToggleSave,
  style,
}: ProductCardProps) {
  const placeholderIcon = PLACEHOLDER_ICON_MAP[item.category] || 'cube-outline';
  const formattedPrice = formatListingPrice(item.price, item.listingType);
  const showStatusBadge =
    item.status !== 'Available' && item.status !== 'AVAILABLE';

  if (layout === 'list') {
    return (
      <TouchableOpacity
        style={[styles.listCard, style]}
        onPress={() => onPress(item)}
        activeOpacity={0.82}
        accessibilityRole="button"
        accessibilityLabel={`${item.title}, ${formattedPrice}`}
      >
        <View style={styles.listThumb}>
          {item.imageUrl ? (
            <Image source={{ uri: item.imageUrl }} style={styles.image} />
          ) : (
            <Ionicons name={placeholderIcon} size={IconSizes.xl} color={Colors.primary} />
          )}
        </View>

        <View style={styles.listBody}>
          <View style={styles.listTopRow}>
            <StatusBadge status={showStatusBadge ? item.status : item.listingType} />
            {onToggleSave ? (
              <TouchableOpacity
                onPress={() => onToggleSave(item)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                accessibilityRole="button"
                accessibilityLabel={isSaved ? 'Remove from saved' : 'Save listing'}
              >
                <Ionicons
                  name={isSaved ? 'heart' : 'heart-outline'}
                  size={IconSizes.md}
                  color={isSaved ? Colors.error : Colors.textTertiary}
                />
              </TouchableOpacity>
            ) : null}
          </View>

          <Text style={styles.title} numberOfLines={2}>
            {item.title}
          </Text>

          <Text style={styles.price}>{formattedPrice}</Text>

          <Text style={styles.meta} numberOfLines={1}>
            {item.condition}
            {item.college ? ` · ${item.college}` : ''}
          </Text>
        </View>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={[styles.gridCard, style]}
      onPress={() => onPress(item)}
      activeOpacity={0.82}
      accessibilityRole="button"
      accessibilityLabel={`${item.title}, ${formattedPrice}`}
    >
      <View style={styles.gridMedia}>
        {item.imageUrl ? (
          <Image source={{ uri: item.imageUrl }} style={styles.image} />
        ) : (
          <View style={styles.placeholderBox}>
            <Ionicons name={placeholderIcon} size={IconSizes.xl + 4} color={Colors.primary} />
            <Text style={styles.placeholderLabel}>{item.category}</Text>
          </View>
        )}

        <View style={styles.topOverlay}>
          <StatusBadge status={showStatusBadge ? item.status : item.listingType} />
          {onToggleSave ? (
            <TouchableOpacity
              style={styles.savePill}
              onPress={() => onToggleSave(item)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="button"
              accessibilityLabel={isSaved ? 'Remove from saved' : 'Save listing'}
            >
              <Ionicons
                name={isSaved ? 'heart' : 'heart-outline'}
                size={IconSizes.sm + 1}
                color={isSaved ? Colors.error : Colors.textSecondary}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <View style={styles.gridBody}>
        <Text style={styles.title} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.price}>{formattedPrice}</Text>
        <Text style={styles.meta} numberOfLines={1}>
          {item.condition}
          {item.college ? ` · ${item.college}` : ''}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

export const ProductCard = memo(ProductCardComponent);

const styles = StyleSheet.create({
  gridCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    overflow: 'hidden',
    ...Shadows.sm,
  },
  gridMedia: {
    height: 128,
    backgroundColor: Colors.primaryFaded,
    position: 'relative',
  },
  placeholderBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  placeholderLabel: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.primaryDark,
  },
  image: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  topOverlay: {
    position: 'absolute',
    top: Spacing.sm,
    left: Spacing.sm,
    right: Spacing.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  savePill: {
    width: 30,
    height: 30,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },
  gridBody: {
    padding: Spacing.md,
    gap: Spacing.xs,
  },
  listCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.md,
    ...Shadows.sm,
  },
  listThumb: {
    width: 92,
    height: 92,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  listBody: {
    flex: 1,
    justifyContent: 'space-between',
    gap: Spacing.xs,
  },
  listTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: Typography.sizes.sm + 1,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
    lineHeight: 19,
  },
  price: {
    fontSize: Typography.sizes.md + 1,
    fontWeight: Typography.weights.bold,
    color: Colors.primaryDark,
  },
  meta: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
});
