import React, { useContext, useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppInput,
  BannerMessage,
  ConfirmDialog,
  ErrorState,
  LoadingState,
  ScreenContainer,
  ScreenHeader,
  StatusBadge,
} from '@/components';
import {
  BorderRadius,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { AuthContext } from '@/contexts';
import { enquiryService } from '@/services';
import { formatListingPrice, parseApiError, TextStyles } from '@/utils';
import type { EnquiryRecord, EnquiryType } from '@/types';

type PendingAction = 'ACCEPT' | 'REJECT' | 'CANCEL' | null;

function isTransactionalType(type: EnquiryType): boolean {
  return type === 'OFFER' || type === 'FREE_REQUEST' || type === 'EXCHANGE_PROPOSAL';
}

async function fetchEnquiryDetail(id: string | undefined): Promise<{
  enquiry: EnquiryRecord | null;
  error: string | null;
}> {
  if (!id) {
    return { enquiry: null, error: 'Invalid enquiry ID.' };
  }

  try {
    const enquiry = await enquiryService.getEnquiryById(id);
    return { enquiry, error: null };
  } catch (error) {
    const parsed = parseApiError(error);
    return {
      enquiry: null,
      error: parsed.message || 'Could not load enquiry details.',
    };
  }
}

export default function EnquiryDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const auth = useContext(AuthContext);
  const currentUserId = auth?.user?._id;

  const [enquiry, setEnquiry] = useState<EnquiryRecord | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [sellerResponseText, setSellerResponseText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction>(null);

  useEffect(() => {
    let active = true;
    void fetchEnquiryDetail(id).then((res) => {
      if (!active) return;
      setEnquiry(res.enquiry);
      setLoadError(res.error);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, [id, reloadNonce]);

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  };

  const buyerObj =
    enquiry && typeof enquiry.buyer === 'object' ? enquiry.buyer : null;
  const sellerObj =
    enquiry && typeof enquiry.seller === 'object' ? enquiry.seller : null;
  const buyerId = buyerObj ? buyerObj._id : (enquiry?.buyer as string | undefined);
  const sellerId = sellerObj
    ? sellerObj._id
    : (enquiry?.seller as string | undefined);

  const isBuyer = Boolean(currentUserId && buyerId && currentUserId === buyerId);
  const isSeller = Boolean(currentUserId && sellerId && currentUserId === sellerId);

  const canSellerRespond = Boolean(isSeller && enquiry?.status === 'PENDING');
  const canBuyerCancel = Boolean(
    isBuyer &&
      enquiry &&
      (enquiry.status === 'PENDING' ||
        (enquiry.status === 'ACCEPTED' &&
          isTransactionalType(enquiry.enquiryType) &&
          enquiry.listing?.status !== 'SOLD'))
  );

  const handleConfirmAction = async () => {
    if (!enquiry || !pendingAction || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);

    try {
      const updated =
        pendingAction === 'CANCEL'
          ? await enquiryService.cancelEnquiry(enquiry._id)
          : await enquiryService.respondToEnquiry(enquiry._id, {
              action: pendingAction,
              sellerResponse: sellerResponseText.trim(),
            });
      setEnquiry(updated);
      setPendingAction(null);
    } catch (error) {
      setPendingAction(null);
      const parsed = parseApiError(error);
      setActionError(
        parsed.message || 'Unable to complete action. Refreshing latest status.'
      );
      setReloadNonce((n) => n + 1);
    } finally {
      setIsSubmitting(false);
    }
  };

  const counterparty = isSeller ? buyerObj : sellerObj;
  const counterpartyId = isSeller ? buyerId : sellerId;

  return (
    <ScreenContainer
      scrollable
      keyboardAvoiding
      header={
        <ScreenHeader
          title="Enquiry Details"
          subtitle={enquiry ? enquiry.enquiryType.replace('_', ' ') : 'Request overview'}
          showBack
          rightAction={
            enquiry ? <StatusBadge status={enquiry.status} /> : undefined
          }
        />
      }
    >
      {isLoading ? (
        <LoadingState message="Loading enquiry details..." />
      ) : loadError || !enquiry ? (
        <ErrorState
          message={loadError || 'Enquiry not found.'}
          onRetry={handleRetry}
        />
      ) : (
        <View style={styles.content}>
          {actionError ? (
            <BannerMessage variant="error" message={actionError} />
          ) : null}

          {/* Listing Summary / Snapshot */}
          <Pressable
            style={styles.card}
            disabled={!enquiry.listing}
            onPress={() => {
              if (enquiry.listing) {
                router.push(`/(app)/listings/${enquiry.listing._id}`);
              }
            }}
          >
            <View style={styles.listingRow}>
              {enquiry.listingSnapshot.thumbnailUrl ? (
                <Image
                  source={{ uri: enquiry.listingSnapshot.thumbnailUrl }}
                  style={styles.thumb}
                  resizeMode="cover"
                />
              ) : (
                <View style={styles.thumbPlaceholder}>
                  <Ionicons
                    name="cube-outline"
                    size={IconSizes.md}
                    color={Colors.textTertiary}
                  />
                </View>
              )}

              <View style={styles.listingInfo}>
                <Text style={TextStyles.h3} numberOfLines={2}>
                  {enquiry.listing?.title || enquiry.listingSnapshot.title}
                </Text>
                <Text style={styles.priceText}>
                  {formatListingPrice(
                    enquiry.listing?.price ?? enquiry.listingSnapshot.price,
                    enquiry.listing?.listingType ?? enquiry.listingSnapshot.listingType
                  )}
                </Text>
                {enquiry.listing ? (
                  <StatusBadge status={enquiry.listing.status} />
                ) : (
                  <Text style={styles.unavailableNote}>
                    Listing no longer active (historical snapshot)
                  </Text>
                )}
              </View>
            </View>
          </Pressable>

          {/* Counterparty Card */}
          {counterpartyId ? (
            <Pressable
              style={styles.userCard}
              onPress={() => router.push(`/(app)/sellers/${counterpartyId}`)}
            >
              <View style={styles.avatar}>
                <Ionicons
                  name="person-outline"
                  size={IconSizes.md}
                  color={Colors.primary}
                />
              </View>
              <View style={styles.userInfo}>
                <Text style={styles.userRole}>
                  {isSeller ? 'Buyer' : 'Seller'}
                </Text>
                <Text style={styles.userName}>
                  {counterparty?.name || 'Campus Member'}
                </Text>
                <Text style={styles.userCollege}>
                  {counterparty?.college || 'View profile'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={IconSizes.md}
                color={Colors.textTertiary}
              />
            </Pressable>
          ) : null}

          {/* Enquiry Message & Timeline */}
          <View style={styles.card}>
            <View style={styles.badgeRow}>
              <StatusBadge status={enquiry.status} />
              <StatusBadge
                status={enquiry.enquiryType}
                label={enquiry.enquiryType.replace('_', ' ')}
              />
            </View>

            {enquiry.enquiryType === 'OFFER' && typeof enquiry.offerPrice === 'number' ? (
              <Text style={styles.highlightText}>
                Offered Price: {formatListingPrice(enquiry.offerPrice, 'SALE')}
              </Text>
            ) : null}

            {enquiry.enquiryType === 'EXCHANGE_PROPOSAL' && enquiry.exchangeProposal ? (
              <Text style={styles.highlightText}>
                Exchange Proposal: {enquiry.exchangeProposal}
              </Text>
            ) : null}

            <Text style={styles.sectionLabel}>Message</Text>
            <Text style={styles.bodyText}>{enquiry.message}</Text>

            {enquiry.sellerResponse ? (
              <View style={styles.replyBox}>
                <Text style={styles.sectionLabel}>Seller Response</Text>
                <Text style={styles.bodyText}>{enquiry.sellerResponse}</Text>
              </View>
            ) : null}

            <View style={styles.timeline}>
              <Text style={styles.timeText}>
                Submitted: {new Date(enquiry.createdAt).toLocaleString()}
              </Text>
              {enquiry.respondedAt ? (
                <Text style={styles.timeText}>
                  Responded: {new Date(enquiry.respondedAt).toLocaleString()}
                </Text>
              ) : null}
              {enquiry.cancelledAt ? (
                <Text style={styles.timeText}>
                  Cancelled: {new Date(enquiry.cancelledAt).toLocaleString()}
                </Text>
              ) : null}
            </View>
          </View>

          {/* Role-Specific Actions */}
          {canSellerRespond ? (
            <View style={styles.card}>
              <AppInput
                label="Optional Response Note"
                value={sellerResponseText}
                onChangeText={setSellerResponseText}
                placeholder="Share pickup time, location, or reason..."
                multiline
                maxLength={500}
                editable={!isSubmitting}
              />
              <View style={styles.actionsRow}>
                <AppButton
                  title="Accept"
                  loading={isSubmitting}
                  disabled={isSubmitting}
                  onPress={() => setPendingAction('ACCEPT')}
                  style={styles.actionBtn}
                />
                <AppButton
                  title="Decline"
                  variant="outline"
                  disabled={isSubmitting}
                  onPress={() => setPendingAction('REJECT')}
                  style={styles.actionBtn}
                />
              </View>
            </View>
          ) : null}

          {canBuyerCancel ? (
            <AppButton
              title={
                enquiry.status === 'ACCEPTED'
                  ? 'Cancel & Release Reservation'
                  : 'Cancel Enquiry'
              }
              variant="danger"
              loading={isSubmitting}
              disabled={isSubmitting}
              onPress={() => setPendingAction('CANCEL')}
            />
          ) : null}
        </View>
      )}

      <ConfirmDialog
        visible={Boolean(pendingAction)}
        title={
          pendingAction === 'ACCEPT'
            ? enquiry && isTransactionalType(enquiry.enquiryType)
              ? 'Accept & Reserve Listing?'
              : 'Accept Question?'
            : pendingAction === 'REJECT'
              ? 'Decline Enquiry?'
              : 'Cancel Enquiry?'
        }
        message={
          pendingAction === 'ACCEPT'
            ? enquiry && isTransactionalType(enquiry.enquiryType)
              ? 'Accepting will automatically mark this listing as Reserved for this buyer.'
              : 'Confirm sending this reply and marking the question accepted?'
            : pendingAction === 'REJECT'
              ? 'Are you sure you want to decline this enquiry?'
              : enquiry?.status === 'ACCEPTED'
                ? 'Cancelling this accepted offer will release the reservation and make the item Available again.'
                : 'Are you sure you want to cancel this pending enquiry?'
        }
        confirmLabel={
          pendingAction === 'ACCEPT'
            ? 'Accept'
            : pendingAction === 'REJECT'
              ? 'Decline'
              : 'Cancel Enquiry'
        }
        variant={pendingAction === 'ACCEPT' ? 'default' : 'danger'}
        loading={isSubmitting}
        onCancel={() => setPendingAction(null)}
        onConfirm={() => void handleConfirmAction()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.lg,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.sm,
  },
  listingRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  thumb: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  thumbPlaceholder: {
    width: 72,
    height: 72,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listingInfo: {
    flex: 1,
    gap: 4,
  },
  priceText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  unavailableNote: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
    fontStyle: 'italic',
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    ...Shadows.sm,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
  },
  userInfo: {
    flex: 1,
    gap: 2,
  },
  userRole: {
    fontSize: 11,
    color: Colors.textTertiary,
    fontWeight: Typography.weights.semibold,
    textTransform: 'uppercase',
  },
  userName: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  userCollege: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: Spacing.xs,
  },
  highlightText: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  sectionLabel: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.textSecondary,
  },
  bodyText: {
    fontSize: Typography.sizes.sm,
    color: Colors.textPrimary,
    lineHeight: 20,
  },
  replyBox: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: BorderRadius.md,
    padding: Spacing.md,
    gap: 4,
  },
  timeline: {
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.sm,
    gap: 2,
  },
  timeText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});
