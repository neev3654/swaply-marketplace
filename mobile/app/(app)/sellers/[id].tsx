import React, { useEffect, useState } from 'react';
import { Image, Linking, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  BannerMessage,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  LoadingState,
  ProductCard,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
  type ProductCardItem,
} from '@/components';
import {
  BorderRadius,
  Colors,
  IconSizes,
  Shadows,
  Spacing,
  Typography,
} from '@/constants';
import { useFavorites } from '@/contexts';
import { listingToCardItem, userService } from '@/services';
import { parseApiError, TextStyles } from '@/utils';
import type { ListingSellerSummary, SellerProfileStats } from '@/types';

type PendingContactAction =
  | { type: 'email'; target: string }
  | { type: 'phone'; target: string }
  | null;

async function fetchSellerBundle(sellerId: string | undefined): Promise<{
  seller: ListingSellerSummary | null;
  stats: SellerProfileStats | null;
  listings: ProductCardItem[];
  error: string | null;
}> {
  if (!sellerId) {
    return {
      seller: null,
      stats: null,
      listings: [],
      error: 'Invalid seller ID.',
    };
  }

  try {
    const [profileRes, listingsRes] = await Promise.all([
      userService.getSellerProfile(sellerId),
      userService.getSellerListings(sellerId, 1, 20),
    ]);

    return {
      seller: profileRes.seller,
      stats: profileRes.stats,
      listings: listingsRes.listings.map(listingToCardItem),
      error: null,
    };
  } catch (error) {
    const parsed = parseApiError(error);
    return {
      seller: null,
      stats: null,
      listings: [],
      error: parsed.message || 'Seller profile could not be loaded.',
    };
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function SellerProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isFavorite, toggleFavorite } = useFavorites();

  const [seller, setSeller] = useState<ListingSellerSummary | null>(null);
  const [stats, setStats] = useState<SellerProfileStats | null>(null);
  const [listings, setListings] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [pendingContact, setPendingContact] = useState<PendingContactAction>(null);
  const [contactError, setContactError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void fetchSellerBundle(id).then((res) => {
      if (!active) return;
      setSeller(res.seller);
      setStats(res.stats);
      setListings(res.listings);
      setLoadError(res.error);
      setIsLoading(false);
      setIsRefreshing(false);
    });

    return () => {
      active = false;
    };
  }, [id, reloadNonce]);

  const handleRefresh = () => {
    setIsRefreshing(true);
    setReloadNonce((n) => n + 1);
  };

  const handleRetry = () => {
    setIsLoading(true);
    setLoadError(null);
    setReloadNonce((n) => n + 1);
  };

  const handleConfirmContact = async () => {
    if (!pendingContact) return;
    setContactError(null);

    const url =
      pendingContact.type === 'email'
        ? `mailto:${pendingContact.target}`
        : `tel:${pendingContact.target}`;

    setPendingContact(null);

    try {
      const supported = await Linking.canOpenURL(url);
      if (!supported) {
        setContactError(
          pendingContact.type === 'email'
            ? 'No email app is configured on this device.'
            : 'Phone calls are not supported on this device.'
        );
        return;
      }
      await Linking.openURL(url);
    } catch {
      setContactError('Unable to open external contact app.');
    }
  };

  const canShowEmail = Boolean(seller?.contactPreferences?.showEmail && seller?.email);
  const canShowPhone = Boolean(seller?.contactPreferences?.showPhone && seller?.phone);

  return (
    <ScreenContainer
      scrollable
      refreshing={isRefreshing}
      onRefresh={handleRefresh}
      header={
        <ScreenHeader
          title="Seller Profile"
          subtitle={seller ? seller.college : 'Campus member'}
          showBack
        />
      }
    >
      {isLoading ? (
        <LoadingState message="Loading seller profile..." />
      ) : loadError || !seller ? (
        <ErrorState
          message={loadError || 'Seller not found.'}
          onRetry={handleRetry}
        />
      ) : (
        <View style={styles.content}>
          {/* Profile Summary Card */}
          <View style={styles.profileCard}>
            <View style={styles.topRow}>
              <View style={styles.avatar}>
                {seller.profilePicture ? (
                  <Image
                    source={{ uri: seller.profilePicture }}
                    style={styles.avatarImg}
                  />
                ) : (
                  <Text style={styles.avatarText}>{getInitials(seller.name)}</Text>
                )}
              </View>
              <View style={styles.identity}>
                <Text style={TextStyles.h3}>{seller.name}</Text>
                <View style={styles.metaRow}>
                  <Ionicons
                    name="school-outline"
                    size={IconSizes.xs + 2}
                    color={Colors.primary}
                  />
                  <Text style={styles.collegeText}>{seller.college}</Text>
                </View>
                {seller.createdAt ? (
                  <Text style={styles.memberSince}>
                    Member since{' '}
                    {new Date(seller.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      year: 'numeric',
                    })}
                  </Text>
                ) : null}
              </View>
            </View>

            {seller.bio ? <Text style={styles.bio}>{seller.bio}</Text> : null}

            {/* Public Stats */}
            <View style={styles.statsRow}>
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{stats?.activeListings ?? 0}</Text>
                <Text style={styles.statLabel}>Active Listings</Text>
              </View>
              <View style={styles.statDivider} />
              <View style={styles.statBox}>
                <Text style={styles.statNumber}>{stats?.soldListings ?? 0}</Text>
                <Text style={styles.statLabel}>Items Sold</Text>
              </View>
            </View>

            {contactError ? (
              <BannerMessage variant="error" message={contactError} />
            ) : null}

            {/* Contact Actions (Strictly Respecting Preferences) */}
            {canShowEmail || canShowPhone ? (
              <View style={styles.contactButtons}>
                {canShowEmail && seller.email ? (
                  <AppButton
                    title="Email Seller"
                    variant="outline"
                    size="sm"
                    iconName="mail-outline"
                    onPress={() =>
                      setPendingContact({ type: 'email', target: seller.email! })
                    }
                    style={styles.contactBtn}
                  />
                ) : null}
                {canShowPhone && seller.phone ? (
                  <AppButton
                    title="Call Seller"
                    variant="outline"
                    size="sm"
                    iconName="call-outline"
                    onPress={() =>
                      setPendingContact({ type: 'phone', target: seller.phone! })
                    }
                    style={styles.contactBtn}
                  />
                ) : null}
              </View>
            ) : (
              <BannerMessage
                variant="info"
                message="This seller prefers in-app enquiries and keeps personal email/phone private."
              />
            )}
          </View>

          {/* Active Listings */}
          <SectionHeader title={`Active Listings (${listings.length})`} />

          {listings.length === 0 ? (
            <EmptyState
              icon="pricetags-outline"
              title="No active listings"
              description="This seller does not have any active items available right now."
            />
          ) : (
            <View style={styles.grid}>
              {listings.map((item) => (
                <ProductCard
                  key={item._id}
                  item={item}
                  isSaved={isFavorite(item._id)}
                  onPress={(selected) =>
                    router.push(`/(app)/listings/${selected._id}`)
                  }
                  onToggleSave={(selected) => void toggleFavorite(selected._id)}
                  style={styles.gridItem}
                />
              ))}
            </View>
          )}
        </View>
      )}

      <ConfirmDialog
        visible={Boolean(pendingContact)}
        title={
          pendingContact?.type === 'email'
            ? 'Open Email App?'
            : 'Call Seller?'
        }
        message={
          pendingContact
            ? `You are about to contact ${seller?.name || 'this seller'} via ${pendingContact.target}.`
            : ''
        }
        confirmLabel="Continue"
        cancelLabel="Cancel"
        onCancel={() => setPendingContact(null)}
        onConfirm={() => void handleConfirmContact()}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.lg,
  },
  profileCard: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.md,
    ...Shadows.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  avatarText: {
    fontSize: Typography.sizes.xl,
    fontWeight: Typography.weights.bold,
    color: Colors.primaryDark,
  },
  identity: {
    flex: 1,
    gap: 3,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  collegeText: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
  },
  memberSince: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
  },
  bio: {
    fontSize: Typography.sizes.sm,
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: BorderRadius.lg,
    paddingVertical: Spacing.md,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: Colors.border,
  },
  statNumber: {
    fontSize: Typography.sizes.lg,
    fontWeight: Typography.weights.bold,
    color: Colors.primary,
  },
  statLabel: {
    fontSize: Typography.sizes.xs,
    color: Colors.textSecondary,
    fontWeight: Typography.weights.medium,
  },
  contactButtons: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  contactBtn: {
    flex: 1,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.md,
  },
  gridItem: {
    width: '48%',
  },
});
