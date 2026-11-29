import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  BannerMessage,
  ConfirmDialog,
  EmptyState,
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
import { enquiryService } from '@/services';
import { formatListingPrice, parseApiError } from '@/utils';
import type { EnquiryRecord, EnquiryStatus, EnquiryType } from '@/types';

type BoxTab = 'received' | 'sent';
type StatusFilter = 'ALL' | EnquiryStatus;

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'ACCEPTED', label: 'Accepted' },
  { key: 'REJECTED', label: 'Rejected' },
  { key: 'CANCELLED', label: 'Cancelled' },
];

type PendingDialog =
  | { type: 'ACCEPT'; enquiry: EnquiryRecord }
  | { type: 'REJECT'; enquiry: EnquiryRecord }
  | { type: 'CANCEL'; enquiry: EnquiryRecord }
  | null;

function formatEnquiryTypeLabel(type: EnquiryType): string {
  switch (type) {
    case 'OFFER':
      return 'Offer';
    case 'FREE_REQUEST':
      return 'Free Request';
    case 'EXCHANGE_PROPOSAL':
      return 'Exchange';
    case 'GENERAL':
    default:
      return 'Question';
  }
}

function isTransactionalType(type: EnquiryType): boolean {
  return type === 'OFFER' || type === 'FREE_REQUEST' || type === 'EXCHANGE_PROPOSAL';
}

export default function EnquiriesScreen() {
  const router = useRouter();
  const [boxTab, setBoxTab] = useState<BoxTab>('received');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [enquiries, setEnquiries] = useState<EnquiryRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDialog, setPendingDialog] = useState<PendingDialog>(null);

  const loadEnquiries = useCallback(
    async (tab: BoxTab, status: StatusFilter, silent = false) => {
      if (!silent) setIsLoading(true);
      setLoadError(null);

      try {
        const query = {
          limit: 50,
          status: status === 'ALL' ? undefined : status,
        };
        const res =
          tab === 'received'
            ? await enquiryService.getReceivedEnquiries(query)
            : await enquiryService.getSentEnquiries(query);
        setEnquiries(res.enquiries);
      } catch (error) {
        const parsed = parseApiError(error);
        setLoadError(parsed.message || 'Could not load enquiries.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useFocusEffect(
    useCallback(() => {
      let active = true;
      (async () => {
        if (active) {
          await loadEnquiries(boxTab, statusFilter);
        }
      })();
      return () => {
        active = false;
      };
    }, [boxTab, statusFilter, loadEnquiries])
  );

  const handleRefresh = () => {
    setIsRefreshing(true);
    void loadEnquiries(boxTab, statusFilter, true);
  };

  const handleConfirmAction = async () => {
    if (!pendingDialog) return;
    const { type, enquiry } = pendingDialog;
    setBusyId(enquiry._id);
    setActionError(null);

    try {
      if (type === 'CANCEL') {
        await enquiryService.cancelEnquiry(enquiry._id);
      } else {
        await enquiryService.respondToEnquiry(enquiry._id, {
          action: type,
        });
      }
      setPendingDialog(null);
      await loadEnquiries(boxTab, statusFilter, true);
    } catch (error) {
      setPendingDialog(null);
      const parsed = parseApiError(error);
      setActionError(
        parsed.message || 'Action failed. Refreshing current enquiry state.'
      );
      await loadEnquiries(boxTab, statusFilter, true);
    } finally {
      setBusyId(null);
    }
  };

  const renderEnquiryCard = ({ item }: { item: EnquiryRecord }) => {
    const counterparty = boxTab === 'received' ? item.buyer : item.seller;
    const counterpartyName =
      typeof counterparty === 'object' && counterparty
        ? counterparty.name
        : 'Campus User';
    const title = item.listing?.title || item.listingSnapshot.title;
    const thumb = item.listingSnapshot.thumbnailUrl;
    const isBusy = busyId === item._id;

    const canCancel =
      boxTab === 'sent' &&
      (item.status === 'PENDING' ||
        (item.status === 'ACCEPTED' &&
          isTransactionalType(item.enquiryType) &&
          item.listing?.status !== 'SOLD'));

    return (
      <Pressable
        style={styles.card}
        onPress={() => router.push(`/(app)/enquiries/${item._id}`)}
      >
        <View style={styles.cardTop}>
          {thumb ? (
            <Image source={{ uri: thumb }} style={styles.thumb} resizeMode="cover" />
          ) : (
            <View style={styles.thumbPlaceholder}>
              <Ionicons
                name="cube-outline"
                size={IconSizes.md}
                color={Colors.textTertiary}
              />
            </View>
          )}

          <View style={styles.infoCol}>
            <View style={styles.badgeRow}>
              <StatusBadge status={item.status} />
              <StatusBadge
                status={item.enquiryType}
                label={formatEnquiryTypeLabel(item.enquiryType)}
              />
            </View>

            <Text style={styles.listingTitle} numberOfLines={1}>
              {title}
            </Text>

            <Text style={styles.metaText}>
              {boxTab === 'received' ? 'From: ' : 'To: '}
              {counterpartyName} · {new Date(item.createdAt).toLocaleDateString()}
            </Text>

            {item.enquiryType === 'OFFER' && typeof item.offerPrice === 'number' ? (
              <Text style={styles.offerText}>
                Offer: {formatListingPrice(item.offerPrice, 'SALE')}
              </Text>
            ) : null}

            {item.enquiryType === 'EXCHANGE_PROPOSAL' && item.exchangeProposal ? (
              <Text style={styles.offerText} numberOfLines={1}>
                Exchange: {item.exchangeProposal}
              </Text>
            ) : null}
          </View>
        </View>

        <Text style={styles.messageText} numberOfLines={2}>
          {item.message}
        </Text>

        {item.sellerResponse ? (
          <View style={styles.replyBox}>
            <Text style={styles.replyLabel}>Seller response:</Text>
            <Text style={styles.replyText} numberOfLines={2}>
              {item.sellerResponse}
            </Text>
          </View>
        ) : null}

        {boxTab === 'received' && item.status === 'PENDING' ? (
          <View style={styles.actionsRow}>
            <AppButton
              title="Accept"
              size="sm"
              loading={isBusy}
              disabled={isBusy}
              onPress={() => setPendingDialog({ type: 'ACCEPT', enquiry: item })}
              style={styles.actionBtn}
            />
            <AppButton
              title="Decline"
              variant="outline"
              size="sm"
              disabled={isBusy}
              onPress={() => setPendingDialog({ type: 'REJECT', enquiry: item })}
              style={styles.actionBtn}
            />
          </View>
        ) : null}

        {canCancel ? (
          <View style={styles.actionsRow}>
            <AppButton
              title={
                item.status === 'ACCEPTED'
                  ? 'Cancel & Release Reservation'
                  : 'Cancel Enquiry'
              }
              variant="danger"
              size="sm"
              loading={isBusy}
              disabled={isBusy}
              onPress={() => setPendingDialog({ type: 'CANCEL', enquiry: item })}
              style={styles.actionBtn}
            />
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <ScreenContainer
      padded={false}
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="Enquiries & Offers"
          subtitle="Structured buyer-seller requests"
          showBack
        />
      }
    >
      {/* Received / Sent Switcher */}
      <View style={styles.boxSwitcher}>
        {(['received', 'sent'] as BoxTab[]).map((tab) => {
          const active = boxTab === tab;
          return (
            <Pressable
              key={tab}
              onPress={() => setBoxTab(tab)}
              style={[styles.boxTab, active && styles.boxTabActive]}
            >
              <Text style={[styles.boxTabText, active && styles.boxTabTextActive]}>
                {tab === 'received' ? 'Received' : 'Sent'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Status Filter Pills */}
      <View style={styles.filtersBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContent}
        >
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setStatusFilter(f.key)}
                style={[styles.filterPill, active && styles.filterPillActive]}
              >
                <Text
                  style={[
                    styles.filterText,
                    active && styles.filterTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {actionError ? (
        <View style={styles.errorPad}>
          <BannerMessage variant="error" message={actionError} />
        </View>
      ) : null}

      {isLoading ? (
        <LoadingState message="Loading enquiries..." />
      ) : loadError ? (
        <ErrorState
          message={loadError}
          onRetry={() => void loadEnquiries(boxTab, statusFilter)}
        />
      ) : (
        <FlatList
          data={enquiries}
          keyExtractor={(item) => item._id}
          renderItem={renderEnquiryCard}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              colors={[Colors.primary]}
              tintColor={Colors.primary}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title={
                boxTab === 'received'
                  ? 'No received enquiries'
                  : 'No sent enquiries'
              }
              description={
                boxTab === 'received'
                  ? 'Buyer questions, offers, and exchange proposals on your listings will appear here.'
                  : 'Browse campus listings to ask questions or submit offers.'
              }
              actionLabel={boxTab === 'sent' ? 'Explore Marketplace' : undefined}
              onActionPress={
                boxTab === 'sent'
                  ? () => router.push('/(app)/(tabs)/explore')
                  : undefined
              }
            />
          }
        />
      )}

      <ConfirmDialog
        visible={Boolean(pendingDialog)}
        title={
          pendingDialog?.type === 'ACCEPT'
            ? isTransactionalType(pendingDialog.enquiry.enquiryType)
              ? 'Accept & Reserve Listing?'
              : 'Accept Question?'
            : pendingDialog?.type === 'REJECT'
              ? 'Decline Enquiry?'
              : 'Cancel Enquiry?'
        }
        message={
          pendingDialog?.type === 'ACCEPT'
            ? isTransactionalType(pendingDialog.enquiry.enquiryType)
              ? `Accepting this ${formatEnquiryTypeLabel(pendingDialog.enquiry.enquiryType).toLowerCase()} will automatically mark "${pendingDialog.enquiry.listingSnapshot.title}" as Reserved for this buyer.`
              : 'Mark this question as answered/accepted? This will not reserve the listing.'
            : pendingDialog?.type === 'REJECT'
              ? 'Are you sure you want to decline this enquiry?'
              : pendingDialog?.enquiry.status === 'ACCEPTED'
                ? 'Cancelling this accepted offer will release your reservation so the item becomes Available again.'
                : 'Are you sure you want to cancel this pending enquiry?'
        }
        confirmLabel={
          pendingDialog?.type === 'ACCEPT'
            ? 'Accept'
            : pendingDialog?.type === 'REJECT'
              ? 'Decline'
              : 'Cancel Enquiry'
        }
        variant={pendingDialog?.type === 'ACCEPT' ? 'default' : 'danger'}
        loading={Boolean(busyId)}
        onCancel={() => setPendingDialog(null)}
        onConfirm={() => void handleConfirmAction()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  boxSwitcher: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    gap: Spacing.sm,
  },
  boxTab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.sm + 2,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  boxTabActive: {
    borderBottomColor: Colors.primary,
  },
  boxTabText: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.medium,
    color: Colors.textSecondary,
  },
  boxTabTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.weights.semibold,
  },
  filtersBar: {
    backgroundColor: Colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  filtersContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  filterPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs + 2,
    borderRadius: BorderRadius.full,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  filterPillActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primaryFaded,
  },
  filterText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  filterTextActive: {
    color: Colors.primaryDark,
    fontWeight: Typography.weights.semibold,
  },
  errorPad: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
  },
  listContent: {
    padding: Spacing.lg,
    gap: Spacing.md,
    flexGrow: 1,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.md,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  cardTop: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  thumb: {
    width: 68,
    height: 68,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  thumbPlaceholder: {
    width: 68,
    height: 68,
    borderRadius: BorderRadius.md,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoCol: {
    flex: 1,
    gap: 3,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  listingTitle: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  metaText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
  },
  offerText: {
    fontSize: Typography.sizes.xs + 1,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  messageText: {
    fontSize: Typography.sizes.sm,
    color: Colors.textPrimary,
    lineHeight: 19,
  },
  replyBox: {
    backgroundColor: Colors.surfaceMuted,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm,
    gap: 2,
  },
  replyLabel: {
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
    color: Colors.textSecondary,
  },
  replyText: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textPrimary,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    borderTopWidth: 1,
    borderTopColor: Colors.borderLight,
    paddingTop: Spacing.sm,
  },
  actionBtn: {
    flex: 1,
  },
});
