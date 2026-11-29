import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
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
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { enquiryService } from '@/services';
import { formatListingPrice, parseApiError, TextStyles } from '@/utils';
import type { EnquiryRecord, EnquiryType, Listing } from '@/types';

interface EnquiryModalProps {
  visible: boolean;
  listing: Listing;
  initialType: EnquiryType;
  onClose: () => void;
  onSubmitted: (enquiry: EnquiryRecord) => void;
}

function getTransactionalTypeForListing(listing: Listing): EnquiryType {
  if (listing.listingType === 'FREE') return 'FREE_REQUEST';
  if (listing.listingType === 'EXCHANGE') return 'EXCHANGE_PROPOSAL';
  return 'OFFER';
}

function getTypeLabel(type: EnquiryType): string {
  switch (type) {
    case 'OFFER':
      return 'Make an Offer';
    case 'FREE_REQUEST':
      return 'Request Free Item';
    case 'EXCHANGE_PROPOSAL':
      return 'Propose Exchange';
    case 'GENERAL':
    default:
      return 'Ask a Question';
  }
}

export function EnquiryModal({
  visible,
  listing,
  initialType,
  onClose,
  onSubmitted,
}: EnquiryModalProps) {
  const transactionalType = getTransactionalTypeForListing(listing);

  const [enquiryType, setEnquiryType] = useState<EnquiryType>(initialType);
  const [message, setMessage] = useState('');
  const [offerRupeesText, setOfferRupeesText] = useState(
    listing.listingType === 'SALE' && typeof listing.price === 'number'
      ? String(Math.round(listing.price / 100))
      : ''
  );
  const [exchangeProposal, setExchangeProposal] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async () => {
    if (isSubmitting) return;
    setErrorMessage(null);

    const trimmedMsg = message.trim();
    if (trimmedMsg.length < 5) {
      setErrorMessage('Please write a message of at least 5 characters.');
      return;
    }

    let offerPricePaise: number | null = null;
    if (enquiryType === 'OFFER') {
      const numeric = Number(offerRupeesText.trim());
      if (!offerRupeesText.trim() || Number.isNaN(numeric) || numeric <= 0) {
        setErrorMessage('Please enter a valid offer amount greater than ₹0.');
        return;
      }
      offerPricePaise = Math.round(numeric * 100);
      if (offerPricePaise < 100) {
        setErrorMessage('Minimum offer amount is ₹1.');
        return;
      }
    }

    if (enquiryType === 'EXCHANGE_PROPOSAL' && exchangeProposal.trim().length < 3) {
      setErrorMessage('Please describe what item you are offering to exchange.');
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await enquiryService.createEnquiry({
        listingId: listing._id,
        enquiryType,
        message: trimmedMsg,
        offerPrice: enquiryType === 'OFFER' ? offerPricePaise : undefined,
        exchangeProposal:
          enquiryType === 'EXCHANGE_PROPOSAL'
            ? exchangeProposal.trim()
            : undefined,
      });
      onSubmitted(created);
      onClose();
    } catch (error) {
      const parsed = parseApiError(error);
      setErrorMessage(parsed.message || 'Could not submit enquiry. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={isSubmitting ? undefined : onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.backdrop}
      >
        <View style={styles.sheet}>
          <View style={styles.header}>
            <Text style={TextStyles.h3}>{getTypeLabel(enquiryType)}</Text>
            <Pressable
              onPress={isSubmitting ? undefined : onClose}
              hitSlop={8}
              accessibilityLabel="Close enquiry form"
            >
              <Ionicons name="close" size={IconSizes.md} color={Colors.textPrimary} />
            </Pressable>
          </View>

          <View style={styles.listingSummary}>
            <Text style={styles.listingTitle} numberOfLines={1}>
              {listing.title}
            </Text>
            <Text style={styles.listingPrice}>
              Listed as: {formatListingPrice(listing.price, listing.listingType)}
              {listing.listingType === 'EXCHANGE' && listing.exchangePreference
                ? ` · Wants: ${listing.exchangePreference}`
                : ''}
            </Text>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.formBody}
          >
            {errorMessage ? (
              <BannerMessage variant="error" message={errorMessage} />
            ) : null}

            <View style={styles.typeToggleRow}>
              {[transactionalType, 'GENERAL' as EnquiryType].map((type) => {
                const active = enquiryType === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => {
                      if (!isSubmitting) {
                        setEnquiryType(type);
                        setErrorMessage(null);
                      }
                    }}
                    style={[styles.typeChip, active && styles.typeChipActive]}
                  >
                    <Text
                      style={[
                        styles.typeChipText,
                        active && styles.typeChipTextActive,
                      ]}
                    >
                      {getTypeLabel(type)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {enquiryType === 'OFFER' ? (
              <AppInput
                label="Your Offer (₹)"
                value={offerRupeesText}
                onChangeText={setOfferRupeesText}
                placeholder="Enter offer amount in ₹"
                keyboardType="decimal-pad"
                editable={!isSubmitting}
              />
            ) : null}

            {enquiryType === 'EXCHANGE_PROPOSAL' ? (
              <AppInput
                label="Item You Offer to Exchange"
                value={exchangeProposal}
                onChangeText={setExchangeProposal}
                placeholder="e.g., Casio fx-991EX calculator in like-new condition"
                maxLength={300}
                editable={!isSubmitting}
              />
            ) : null}

            <AppInput
              label="Message to Seller"
              value={message}
              onChangeText={setMessage}
              placeholder={
                enquiryType === 'GENERAL'
                  ? 'Ask about condition, pickup spot, or details...'
                  : 'Add meetup availability or a quick note for the seller...'
              }
              multiline
              numberOfLines={4}
              maxLength={1000}
              editable={!isSubmitting}
              style={styles.multiline}
            />
          </ScrollView>

          <View style={styles.footer}>
            <AppButton
              title="Cancel"
              variant="outline"
              disabled={isSubmitting}
              onPress={onClose}
              style={styles.cancelBtn}
            />
            <AppButton
              title={isSubmitting ? 'Sending...' : 'Send'}
              iconName="send-outline"
              loading={isSubmitting}
              disabled={isSubmitting}
              onPress={() => void handleSubmit()}
              style={styles.sendBtn}
            />
          </View>
        </View>
      </KeyboardAvoidingView>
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
    padding: Spacing.xl,
    maxHeight: '88%',
    gap: Spacing.md,
    ...Shadows.md,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  listingSummary: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: 2,
  },
  listingTitle: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  listingPrice: {
    fontSize: Typography.sizes.xs,
    color: Colors.primary,
    fontWeight: Typography.weights.medium,
  },
  formBody: {
    gap: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  typeToggleRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  typeChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    borderRadius: BorderRadius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  typeChipActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  typeChipText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  typeChipTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.weights.semibold,
  },
  multiline: {
    minHeight: 88,
    textAlignVertical: 'top',
    paddingTop: Spacing.sm,
  },
  footer: {
    flexDirection: 'row',
    gap: Spacing.md,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.md,
  },
  cancelBtn: {
    flex: 1,
  },
  sendBtn: {
    flex: 2,
  },
});
