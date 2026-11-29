import React, { useEffect, useMemo, useState } from 'react';
import {
  Image,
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
import { StatusBadge } from '../ui/StatusBadge';
import { ImageUploader } from './ImageUploader';
import {
  BorderRadius,
  CATEGORIES,
  Colors,
  CONDITIONS,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { TextStyles } from '@/utils';
import type {
  ListingCategory,
  ListingCondition,
  ListingType,
  SelectedUploadImage,
} from '@/types';

export interface ListingFormValues {
  title: string;
  description: string;
  category: ListingCategory;
  condition: ListingCondition;
  listingType: ListingType;
  pricePaise: number | null;
  exchangePreference: string;
  images: SelectedUploadImage[];
  removedImagePublicIds: string[];
}

export interface ListingFormInitialValues {
  title?: string;
  description?: string;
  category?: ListingCategory;
  condition?: ListingCondition;
  listingType?: ListingType;
  pricePaise?: number | null;
  exchangePreference?: string;
  images?: SelectedUploadImage[];
}

interface ListingFormProps {
  mode: 'create' | 'edit';
  initialValues?: ListingFormInitialValues;
  isSubmitting: boolean;
  submitError?: string | null;
  onSubmit: (values: ListingFormValues) => Promise<void> | void;
  onDirtyChange?: (isDirty: boolean) => void;
  onDraftChange?: (draft: {
    title: string;
    description: string;
    category: ListingCategory;
    condition: ListingCondition;
    listingType: ListingType;
    pricePaise: number | null;
    exchangePreference: string;
  }) => void;
}

const LISTING_TYPE_OPTIONS: { value: ListingType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { value: 'SALE', label: 'For Sale', icon: 'cash-outline' },
  { value: 'FREE', label: 'Free', icon: 'gift-outline' },
  { value: 'EXCHANGE', label: 'Exchange', icon: 'swap-horizontal-outline' },
];

function formatPaiseToInput(pricePaise?: number | null): string {
  if (typeof pricePaise !== 'number' || pricePaise <= 0) return '';
  const rupees = pricePaise / 100;
  return Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2);
}

export function ListingForm({
  mode,
  initialValues,
  isSubmitting,
  submitError = null,
  onSubmit,
  onDirtyChange,
  onDraftChange,
}: ListingFormProps) {
  const [title, setTitle] = useState(initialValues?.title ?? '');
  const [description, setDescription] = useState(initialValues?.description ?? '');
  const [category, setCategory] = useState<ListingCategory>(
    initialValues?.category ?? 'Books'
  );
  const [condition, setCondition] = useState<ListingCondition>(
    initialValues?.condition ?? 'Good'
  );
  const [listingType, setListingType] = useState<ListingType>(
    initialValues?.listingType ?? 'SALE'
  );
  const [priceText, setPriceText] = useState(
    formatPaiseToInput(initialValues?.pricePaise)
  );
  const [exchangePreference, setExchangePreference] = useState(
    initialValues?.exchangePreference ?? ''
  );
  const [images, setImages] = useState<SelectedUploadImage[]>(
    initialValues?.images ?? []
  );

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [previewVisible, setPreviewVisible] = useState(false);

  const initialSnapshot = useMemo(
    () =>
      JSON.stringify({
        title: initialValues?.title ?? '',
        description: initialValues?.description ?? '',
        category: initialValues?.category ?? 'Books',
        condition: initialValues?.condition ?? 'Good',
        listingType: initialValues?.listingType ?? 'SALE',
        priceText: formatPaiseToInput(initialValues?.pricePaise),
        exchangePreference: initialValues?.exchangePreference ?? '',
        imageIds: (initialValues?.images ?? []).map((i) => `${i.id}:${i.isPrimary}`),
      }),
    [initialValues]
  );

  const isDirty = useMemo(() => {
    const currentSnapshot = JSON.stringify({
      title,
      description,
      category,
      condition,
      listingType,
      priceText,
      exchangePreference,
      imageIds: images.map((i) => `${i.id}:${i.isPrimary}`),
    });
    return currentSnapshot !== initialSnapshot;
  }, [
    title,
    description,
    category,
    condition,
    listingType,
    priceText,
    exchangePreference,
    images,
    initialSnapshot,
  ]);

  useEffect(() => {
    onDirtyChange?.(isDirty);
  }, [isDirty, onDirtyChange]);

  useEffect(() => {
    if (!onDraftChange || !isDirty) return;
    const timer = setTimeout(() => {
      const numeric = Number(priceText.trim());
      const pricePaise =
        listingType === 'SALE' && !Number.isNaN(numeric) && numeric > 0
          ? Math.round(numeric * 100)
          : listingType === 'FREE'
            ? 0
            : null;

      onDraftChange({
        title,
        description,
        category,
        condition,
        listingType,
        pricePaise,
        exchangePreference,
      });
    }, 450);

    return () => clearTimeout(timer);
  }, [
    onDraftChange,
    isDirty,
    title,
    description,
    category,
    condition,
    listingType,
    priceText,
    exchangePreference,
  ]);

  const removedImagePublicIds = useMemo(() => {
    const initialExisting = initialValues?.images ?? [];
    const currentPublicIds = new Set(
      images.map((img) => img.publicId).filter(Boolean)
    );
    return initialExisting
      .map((img) => img.publicId)
      .filter((pubId): pubId is string => Boolean(pubId && !currentPublicIds.has(pubId)));
  }, [initialValues?.images, images]);

  const validate = (): { valid: boolean; pricePaise: number | null } => {
    const errors: Record<string, string> = {};
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();

    if (trimmedTitle.length < 3 || trimmedTitle.length > 120) {
      errors.title = 'Title must be between 3 and 120 characters.';
    }

    if (trimmedDesc.length < 10 || trimmedDesc.length > 2000) {
      errors.description = 'Description must be between 10 and 2000 characters.';
    }

    let parsedPricePaise: number | null = listingType === 'FREE' ? 0 : null;

    if (listingType === 'SALE') {
      const normalized = priceText.trim();
      const numeric = Number(normalized);
      if (!normalized || Number.isNaN(numeric) || numeric <= 0) {
        errors.price = 'Enter a valid price greater than 0.';
      } else {
        const paise = Math.round(numeric * 100);
        if (paise < 100) {
          errors.price = 'Minimum price is ₹1.';
        } else if (paise > 100_000_000) {
          errors.price = 'Price cannot exceed ₹10,00,000.';
        } else {
          parsedPricePaise = paise;
        }
      }
    }

    if (listingType === 'EXCHANGE') {
      const trimmedPref = exchangePreference.trim();
      if (trimmedPref.length < 3) {
        errors.exchangePreference =
          'Describe what you want in exchange (at least 3 characters).';
      }
    }

    setFieldErrors(errors);
    return {
      valid: Object.keys(errors).length === 0,
      pricePaise: parsedPricePaise,
    };
  };

  const handlePublish = () => {
    if (isSubmitting) return;
    const { valid, pricePaise } = validate();
    if (!valid) return;

    void onSubmit({
      title: title.trim(),
      description: description.trim(),
      category,
      condition,
      listingType,
      pricePaise,
      exchangePreference:
        listingType === 'EXCHANGE' ? exchangePreference.trim() : '',
      images,
      removedImagePublicIds,
    });
  };

  const coverImage = images.find((img) => img.isPrimary) ?? images[0];

  return (
    <View style={styles.container}>
      {submitError ? (
        <BannerMessage variant="error" message={submitError} />
      ) : null}

      <ImageUploader
        images={images}
        onChange={setImages}
        maxImages={5}
        isUploading={isSubmitting}
        disabled={isSubmitting}
      />

      <AppInput
        label="Product Title"
        value={title}
        onChangeText={(text) => {
          setTitle(text);
          if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: '' }));
        }}
        placeholder="e.g., Casio fx-991EX Scientific Calculator"
        maxLength={120}
        editable={!isSubmitting}
        error={fieldErrors.title}
      />

      <AppInput
        label="Description"
        value={description}
        onChangeText={(text) => {
          setDescription(text);
          if (fieldErrors.description) {
            setFieldErrors((p) => ({ ...p, description: '' }));
          }
        }}
        placeholder="Include age, defects, accessories, or meetup details..."
        multiline
        numberOfLines={4}
        maxLength={2000}
        editable={!isSubmitting}
        error={fieldErrors.description}
        style={styles.multilineInput}
      />

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Listing Type</Text>
        <View style={styles.typeRow}>
          {LISTING_TYPE_OPTIONS.map((opt) => {
            const active = listingType === opt.value;
            return (
              <Pressable
                key={opt.value}
                onPress={() => !isSubmitting && setListingType(opt.value)}
                style={[styles.typeCard, active && styles.typeCardActive]}
                accessibilityRole="button"
              >
                <Ionicons
                  name={opt.icon}
                  size={IconSizes.sm + 2}
                  color={active ? Colors.primary : Colors.textSecondary}
                />
                <Text style={[styles.typeLabel, active && styles.typeLabelActive]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {listingType === 'SALE' ? (
        <AppInput
          label="Price (₹)"
          value={priceText}
          onChangeText={(text) => {
            setPriceText(text);
            if (fieldErrors.price) setFieldErrors((p) => ({ ...p, price: '' }));
          }}
          placeholder="e.g., 450"
          keyboardType="decimal-pad"
          editable={!isSubmitting}
          error={fieldErrors.price}
        />
      ) : null}

      {listingType === 'EXCHANGE' ? (
        <AppInput
          label="Desired Exchange Item"
          value={exchangePreference}
          onChangeText={(text) => {
            setExchangePreference(text);
            if (fieldErrors.exchangePreference) {
              setFieldErrors((p) => ({ ...p, exchangePreference: '' }));
            }
          }}
          placeholder="e.g., Engineering Physics textbook or USB-C hub"
          maxLength={300}
          editable={!isSubmitting}
          error={fieldErrors.exchangePreference}
        />
      ) : null}

      {listingType === 'FREE' ? (
        <BannerMessage
          variant="info"
          message="This item will be listed as Free (₹0) for fellow students."
        />
      ) : null}

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Category</Text>
        <View style={styles.chipWrap}>
          {CATEGORIES.map((item) => {
            const active = category === item;
            return (
              <Pressable
                key={item}
                onPress={() => !isSubmitting && setCategory(item)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionLabel}>Condition</Text>
        <View style={styles.chipWrap}>
          {CONDITIONS.map((item) => {
            const active = condition === item;
            return (
              <Pressable
                key={item}
                onPress={() => !isSubmitting && setCondition(item)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {item}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.actionRow}>
        <AppButton
          title="Preview"
          variant="outline"
          iconName="eye-outline"
          disabled={isSubmitting}
          onPress={() => setPreviewVisible(true)}
          style={styles.previewBtn}
        />
        <AppButton
          title={
            isSubmitting
              ? mode === 'create'
                ? 'Publishing...'
                : 'Saving...'
              : mode === 'create'
                ? 'Publish Listing'
                : 'Save Changes'
          }
          iconName={mode === 'create' ? 'checkmark-circle-outline' : 'save-outline'}
          loading={isSubmitting}
          disabled={isSubmitting}
          onPress={handlePublish}
          style={styles.submitBtn}
        />
      </View>

      <Modal
        visible={previewVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setPreviewVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={TextStyles.h3}>Listing Preview</Text>
              <Pressable onPress={() => setPreviewVisible(false)} hitSlop={8}>
                <Ionicons name="close" size={IconSizes.md} color={Colors.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {coverImage ? (
                <Image
                  source={{ uri: coverImage.uri }}
                  style={styles.previewHero}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.previewPlaceholder}>
                  <Ionicons name="image-outline" size={IconSizes.xl} color={Colors.textTertiary} />
                  <Text style={styles.previewPlaceholderText}>No cover photo selected</Text>
                </View>
              )}

              <View style={styles.previewBadges}>
                <StatusBadge status="AVAILABLE" label="Available" />
                <StatusBadge status={category} label={category} />
                <StatusBadge status={condition} label={condition} />
              </View>

              <Text style={[TextStyles.h3, styles.previewTitle]}>
                {title.trim() || 'Untitled Listing'}
              </Text>

              <Text style={styles.previewPrice}>
                {listingType === 'FREE'
                  ? 'Free'
                  : listingType === 'EXCHANGE'
                    ? `Exchange: ${exchangePreference.trim() || 'Open to offers'}`
                    : priceText.trim()
                      ? `₹${priceText.trim()}`
                      : '₹—'}
              </Text>

              <Text style={styles.previewDesc}>
                {description.trim() || 'No description provided yet.'}
              </Text>
            </ScrollView>

            <AppButton
              title="Close Preview"
              variant="outline"
              onPress={() => setPreviewVisible(false)}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.lg,
  },
  multilineInput: {
    minHeight: 92,
    textAlignVertical: 'top',
    paddingTop: Spacing.sm,
  },
  section: {
    gap: Spacing.sm,
  },
  sectionLabel: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  typeRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  typeCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: Spacing.md,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  typeCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  typeLabel: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  typeLabelActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.weights.semibold,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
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
  actionRow: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  previewBtn: {
    flex: 1,
  },
  submitBtn: {
    flex: 2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: BorderRadius.xl,
    borderTopRightRadius: BorderRadius.xl,
    padding: Spacing.xl,
    maxHeight: '85%',
    gap: Spacing.md,
    ...Shadows.md,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewHero: {
    width: '100%',
    height: 200,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surfaceMuted,
    marginBottom: Spacing.md,
  },
  previewPlaceholder: {
    width: '100%',
    height: 160,
    borderRadius: BorderRadius.lg,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    marginBottom: Spacing.md,
  },
  previewPlaceholderText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
  },
  previewBadges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
    marginBottom: Spacing.sm,
  },
  previewTitle: {
    marginBottom: Spacing.xs,
  },
  previewPrice: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
    marginBottom: Spacing.md,
  },
  previewDesc: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
});
