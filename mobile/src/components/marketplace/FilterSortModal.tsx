import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../ui/AppButton';
import { AppInput } from '../ui/AppInput';
import { BannerMessage } from '../ui/BannerMessage';
import {
  BorderRadius,
  CATEGORIES,
  Colors,
  CONDITIONS,
  IconSizes,
  Shadows,
  SORT_OPTIONS,
  Spacing,
  Typography,
} from '@/constants';
import { TextStyles } from '@/utils';
import type {
  ListingCategory,
  ListingCondition,
  ListingType,
  SortOption,
} from '@/types';

export interface MarketplaceFilters {
  category?: ListingCategory;
  condition?: ListingCondition;
  listingType?: ListingType;
  minPricePaise?: number;
  maxPricePaise?: number;
  sort: SortOption;
}

export const DEFAULT_MARKETPLACE_FILTERS: MarketplaceFilters = {
  sort: 'newest',
};

export function countActiveFilters(filters: MarketplaceFilters): number {
  let count = 0;
  if (filters.category) count += 1;
  if (filters.condition) count += 1;
  if (filters.listingType) count += 1;
  if (filters.minPricePaise !== undefined) count += 1;
  if (filters.maxPricePaise !== undefined) count += 1;
  if (filters.sort !== 'newest') count += 1;
  return count;
}

interface FilterSortModalProps {
  visible: boolean;
  filters: MarketplaceFilters;
  onClose: () => void;
  onApply: (next: MarketplaceFilters) => void;
}

const LISTING_TYPE_LABELS: { value: ListingType; label: string }[] = [
  { value: 'SALE', label: 'For Sale' },
  { value: 'FREE', label: 'Free' },
  { value: 'EXCHANGE', label: 'Exchange' },
];

function paiseToRupeesString(paise?: number): string {
  if (paise === undefined) return '';
  const rupees = paise / 100;
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}

export function FilterSortModal({
  visible,
  filters,
  onClose,
  onApply,
}: FilterSortModalProps) {
  const [draftCategory, setDraftCategory] = useState<ListingCategory | undefined>(
    filters.category
  );
  const [draftCondition, setDraftCondition] = useState<ListingCondition | undefined>(
    filters.condition
  );
  const [draftType, setDraftType] = useState<ListingType | undefined>(
    filters.listingType
  );
  const [minPriceText, setMinPriceText] = useState(
    paiseToRupeesString(filters.minPricePaise)
  );
  const [maxPriceText, setMaxPriceText] = useState(
    paiseToRupeesString(filters.maxPricePaise)
  );
  const [draftSort, setDraftSort] = useState<SortOption>(filters.sort);
  const [priceError, setPriceError] = useState<string | null>(null);

  const handleReset = () => {
    setDraftCategory(undefined);
    setDraftCondition(undefined);
    setDraftType(undefined);
    setMinPriceText('');
    setMaxPriceText('');
    setDraftSort('newest');
    setPriceError(null);
    onApply(DEFAULT_MARKETPLACE_FILTERS);
    onClose();
  };

  const handleApply = () => {
    setPriceError(null);

    let minPaise: number | undefined;
    let maxPaise: number | undefined;

    if (minPriceText.trim()) {
      const val = Number(minPriceText.trim());
      if (Number.isNaN(val) || val < 0) {
        setPriceError('Minimum price must be 0 or greater.');
        return;
      }
      minPaise = Math.round(val * 100);
    }

    if (maxPriceText.trim()) {
      const val = Number(maxPriceText.trim());
      if (Number.isNaN(val) || val < 0) {
        setPriceError('Maximum price must be 0 or greater.');
        return;
      }
      maxPaise = Math.round(val * 100);
    }

    if (
      minPaise !== undefined &&
      maxPaise !== undefined &&
      minPaise > maxPaise
    ) {
      setPriceError('Minimum price cannot exceed maximum price.');
      return;
    }

    onApply({
      category: draftCategory,
      condition: draftCondition,
      listingType: draftType,
      minPricePaise: minPaise,
      maxPricePaise: maxPaise,
      sort: draftSort,
    });
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={TextStyles.h3}>Filter & Sort</Text>
            <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Close filters">
              <Ionicons name="close" size={IconSizes.md} color={Colors.textPrimary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.scrollBody}
          >
            {priceError ? (
              <BannerMessage variant="error" message={priceError} />
            ) : null}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Sort By</Text>
              <View style={styles.chipWrap}>
                {SORT_OPTIONS.map((opt) => {
                  const active = draftSort === opt.value;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setDraftSort(opt.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Category</Text>
              <View style={styles.chipWrap}>
                <Pressable
                  onPress={() => setDraftCategory(undefined)}
                  style={[styles.chip, !draftCategory && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      !draftCategory && styles.chipTextActive,
                    ]}
                  >
                    All
                  </Text>
                </Pressable>
                {CATEGORIES.map((cat) => {
                  const active = draftCategory === cat;
                  return (
                    <Pressable
                      key={cat}
                      onPress={() => setDraftCategory(cat)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Listing Type</Text>
              <View style={styles.chipWrap}>
                <Pressable
                  onPress={() => setDraftType(undefined)}
                  style={[styles.chip, !draftType && styles.chipActive]}
                >
                  <Text
                    style={[styles.chipText, !draftType && styles.chipTextActive]}
                  >
                    All
                  </Text>
                </Pressable>
                {LISTING_TYPE_LABELS.map((item) => {
                  const active = draftType === item.value;
                  return (
                    <Pressable
                      key={item.value}
                      onPress={() => setDraftType(item.value)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Condition</Text>
              <View style={styles.chipWrap}>
                <Pressable
                  onPress={() => setDraftCondition(undefined)}
                  style={[styles.chip, !draftCondition && styles.chipActive]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      !draftCondition && styles.chipTextActive,
                    ]}
                  >
                    All
                  </Text>
                </Pressable>
                {CONDITIONS.map((cond) => {
                  const active = draftCondition === cond;
                  return (
                    <Pressable
                      key={cond}
                      onPress={() => setDraftCondition(cond)}
                      style={[styles.chip, active && styles.chipActive]}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>
                        {cond}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Price Range (₹)</Text>
              <View style={styles.priceRow}>
                <View style={styles.priceInputWrap}>
                  <AppInput
                    label="Min (₹)"
                    value={minPriceText}
                    onChangeText={setMinPriceText}
                    placeholder="0"
                    keyboardType="decimal-pad"
                  />
                </View>
                <View style={styles.priceInputWrap}>
                  <AppInput
                    label="Max (₹)"
                    value={maxPriceText}
                    onChangeText={setMaxPriceText}
                    placeholder="Any"
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <AppButton
              title="Reset"
              variant="outline"
              onPress={handleReset}
              style={styles.resetBtn}
            />
            <AppButton
              title="Apply Filters"
              onPress={handleApply}
              style={styles.applyBtn}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    maxHeight: '88%',
    padding: Spacing.xl,
    gap: Spacing.md,
    ...Shadows.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scrollBody: {
    gap: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 3,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  chipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  chipText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  chipTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.weights.semibold,
  },
  priceRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  priceInputWrap: {
    flex: 1,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.md,
  },
  resetBtn: {
    flex: 1,
  },
  applyBtn: {
    flex: 2,
  },
});
