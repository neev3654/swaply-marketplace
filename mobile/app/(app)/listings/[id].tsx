import React, { useContext, useEffect, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Image,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  BannerMessage,
  EnquiryModal,
  ErrorState,
  LoadingState,
  ProductCard,
  ScreenContainer,
  ScreenHeader,
  SectionHeader,
  StatusBadge,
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
import { AuthContext, useFavorites } from '@/contexts';
import { listingService, listingToCardItem } from '@/services';
import { formatListingPrice, parseApiError, TextStyles } from '@/utils';
import { triggerSuccessHaptic } from '@/utils/haptics';
import { localStore } from '@/utils/localStore';
import type { EnquiryType, Listing } from '@/types';

const SCREEN_WIDTH = Dimensions.get('window').width;
const GALLERY_WIDTH = SCREEN_WIDTH - Spacing.lg * 2;

async function fetchProductDetailBundle(listingId: string | undefined): Promise<{
  listing: Listing | null;
  similar: ProductCardItem[];
  error: string | null;
}> {
  if (!listingId) {
    return { listing: null, similar: [], error: 'Invalid listing ID.' };
  }

  try {
    const [listing, similarRaw] = await Promise.all([
      listingService.getListingById(listingId),
      listingService.getSimilarListings(listingId, 6).catch(() => []),
    ]);

    return {
      listing,
      similar: similarRaw.map(listingToCardItem),
      error: null,
    };
  } catch (error) {
    const parsed = parseApiError(error);
    return {
      listing: null,
      similar: [],
      error: parsed.message || 'This listing is unavailable or could not be loaded.',
    };
  }
}

export default function ListingDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const auth = useContext(AuthContext);
  const currentUserId = auth?.user?._id;
  const { isFavorite, toggleFavorite } = useFavorites();

  const [listing, setListing] = useState<Listing | null>(null);
  const [similar, setSimilar] = useState<ProductCardItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [brokenImageUrls, setBrokenImageUrls] = useState<Record<string, boolean>>({});
  const [enquiryModalType, setEnquiryModalType] = useState<EnquiryType | null>(null);
  const [enquirySuccessMsg, setEnquirySuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    void fetchProductDetailBundle(id).then((res) => {
      if (!active) return;
      setListing(res.listing);
      setSimilar(res.similar);
      setLoadError(res.error);
      setActiveImageIndex(0);
      setIsLoading(false);
      if (res.listing && res.listing.isActive) {
        void localStore.addRecentlyViewed(listingToCardItem(res.listing));
      }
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

  const handleGalleryScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const offsetX = event.nativeEvent.contentOffset.x;
    const nextIndex = Math.round(offsetX / Math.max(GALLERY_WIDTH, 1));
    setActiveImageIndex(nextIndex);
  };

  const sellerObj =
    listing && typeof listing.seller === 'object' ? listing.seller : null;
  const sellerId = sellerObj
    ? sellerObj._id
    : typeof listing?.seller === 'string'
      ? listing.seller
      : null;
  const isOwner = Boolean(currentUserId && sellerId && currentUserId === sellerId);
  const isSold = listing?.status === 'SOLD';

  return (
    <ScreenContainer
      scrollable
      header={
        <ScreenHeader
          title="Listing Details"
          subtitle={listing ? listing.category : 'Item overview'}
          showBack
          rightAction={
            listing ? (
              <View style={styles.headerRight}>
                <StatusBadge status={listing.status} />
                {!isSold && listing.isActive ? (
                  <TouchableOpacity
                    onPress={() => void toggleFavorite(listing._id, listing)}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={
                      isFavorite(listing._id)
                        ? 'Remove from saved'
                        : 'Save listing'
                    }
                    style={styles.heartBtn}
                  >
                    <Ionicons
                      name={isFavorite(listing._id) ? 'heart' : 'heart-outline'}
                      size={IconSizes.md}
                      color={
                        isFavorite(listing._id) ? Colors.error : Colors.textSecondary
                      }
                    />
                  </TouchableOpacity>
                ) : null}
              </View>
            ) : undefined
          }
        />
      }
    >
      {isLoading ? (
        <LoadingState message="Loading listing details..." />
      ) : loadError || !listing ? (
        <ErrorState
          message={loadError || 'Listing not found.'}
          onRetry={handleRetry}
        />
      ) : (
        <View style={styles.content}>
          {!listing.isActive ? (
            <BannerMessage
              variant="warning"
              message="This listing is currently deactivated and hidden from public marketplace discovery."
            />
          ) : null}

          {/* Swipeable Image Gallery */}
          <View style={styles.galleryCard}>
            {listing.images.length > 0 ? (
              <>
                <FlatList
                  horizontal
                  pagingEnabled
                  data={listing.images}
                  keyExtractor={(img, idx) => img.publicId || `${img.url}-${idx}`}
                  showsHorizontalScrollIndicator={false}
                  onMomentumScrollEnd={handleGalleryScroll}
                  renderItem={({ item }) => {
                    const isBroken = Boolean(brokenImageUrls[item.url]);
                    return (
                      <View style={styles.slide}>
                        {isBroken ? (
                          <View style={styles.brokenImageFallback}>
                            <Ionicons
                              name="image-outline"
                              size={IconSizes.xl}
                              color={Colors.textTertiary}
                            />
                            <Text style={styles.brokenImageText}>
                              Image unavailable
                            </Text>
                          </View>
                        ) : (
                          <Image
                            source={{ uri: item.url }}
                            style={styles.galleryImage}
                            resizeMode="cover"
                            onError={() =>
                              setBrokenImageUrls((prev) => ({
                                ...prev,
                                [item.url]: true,
                              }))
                            }
                          />
                        )}
                      </View>
                    );
                  }}
                />

                {listing.images.length > 1 ? (
                  <>
                    <View style={styles.counterPill}>
                      <Text style={styles.counterText}>
                        {activeImageIndex + 1} / {listing.images.length}
                      </Text>
                    </View>
                    <View style={styles.dotsRow}>
                      {listing.images.map((_, idx) => (
                        <View
                          key={idx}
                          style={[
                            styles.dot,
                            idx === activeImageIndex && styles.dotActive,
                          ]}
                        />
                      ))}
                    </View>
                  </>
                ) : null}
              </>
            ) : (
              <View style={styles.emptyGallery}>
                <Ionicons
                  name="image-outline"
                  size={IconSizes.xl}
                  color={Colors.textTertiary}
                />
                <Text style={styles.brokenImageText}>No photos attached</Text>
              </View>
            )}
          </View>

          {/* Product Details Card */}
          <View style={styles.card}>
            <View style={styles.badgeRow}>
              <StatusBadge status={listing.status} />
              <StatusBadge status={listing.category} label={listing.category} />
              <StatusBadge status={listing.condition} label={listing.condition} />
            </View>

            <Text style={[TextStyles.h2, styles.title]}>{listing.title}</Text>

            <Text style={[TextStyles.price, styles.price]}>
              {formatListingPrice(listing.price, listing.listingType)}
            </Text>

            {listing.listingType === 'EXCHANGE' && listing.exchangePreference ? (
              <View style={styles.exchangeBox}>
                <Ionicons
                  name="swap-horizontal-outline"
                  size={IconSizes.sm + 2}
                  color={Colors.primary}
                />
                <Text style={styles.exchangeText}>
                  Looking for: {listing.exchangePreference}
                </Text>
              </View>
            ) : null}

            <Text style={styles.publishedDate}>
              Published {new Date(listing.createdAt).toLocaleDateString()}
            </Text>

            <View style={styles.divider} />

            <Text style={styles.sectionHeading}>Description</Text>
            <Text style={[TextStyles.body, styles.description]}>
              {listing.description}
            </Text>
          </View>

          {/* Seller Card */}
          {sellerId ? (
            <TouchableOpacity
              style={styles.sellerCard}
              onPress={() => router.push(`/(app)/sellers/${sellerId}`)}
              activeOpacity={0.8}
              accessibilityRole="button"
              accessibilityLabel="View seller profile"
            >
              <View style={styles.sellerAvatar}>
                {sellerObj?.profilePicture ? (
                  <Image
                    source={{ uri: sellerObj.profilePicture }}
                    style={styles.sellerAvatarImg}
                  />
                ) : (
                  <Ionicons
                    name="person-outline"
                    size={IconSizes.md}
                    color={Colors.primary}
                  />
                )}
              </View>
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>
                  {sellerObj?.name || 'Campus Seller'}
                </Text>
                <Text style={styles.sellerCollege}>
                  {sellerObj?.college || 'View seller profile & active items'}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={IconSizes.md}
                color={Colors.textTertiary}
              />
            </TouchableOpacity>
          ) : (
            <BannerMessage
              variant="info"
              message="Seller profile information is currently unavailable."
            />
          )}

          {/* Owner vs Buyer Actions */}
          <View style={styles.actionsCard}>
            {enquirySuccessMsg ? (
              <BannerMessage variant="success" message={enquirySuccessMsg} />
            ) : null}

            {isOwner ? (
              <View style={styles.ownerActions}>
                {!isSold ? (
                  <AppButton
                    title="Edit Listing"
                    iconName="create-outline"
                    onPress={() =>
                      router.push(`/(app)/listings/edit/${listing._id}`)
                    }
                  />
                ) : null}
                <AppButton
                  title="Manage in My Listings"
                  variant="outline"
                  iconName="pricetags-outline"
                  onPress={() => router.push('/(app)/listings/mine')}
                />
              </View>
            ) : listing.status === 'AVAILABLE' && listing.isActive ? (
              <View style={styles.ownerActions}>
                <AppButton
                  title={
                    listing.listingType === 'FREE'
                      ? 'Request Free Item'
                      : listing.listingType === 'EXCHANGE'
                        ? 'Propose Exchange'
                        : 'Make an Offer'
                  }
                  iconName={
                    listing.listingType === 'FREE'
                      ? 'gift-outline'
                      : listing.listingType === 'EXCHANGE'
                        ? 'swap-horizontal-outline'
                        : 'cash-outline'
                  }
                  onPress={() => {
                    setEnquirySuccessMsg(null);
                    setEnquiryModalType(
                      listing.listingType === 'FREE'
                        ? 'FREE_REQUEST'
                        : listing.listingType === 'EXCHANGE'
                          ? 'EXCHANGE_PROPOSAL'
                          : 'OFFER'
                    );
                  }}
                />
                <AppButton
                  title="Ask a Question"
                  variant="outline"
                  iconName="chatbubble-ellipses-outline"
                  onPress={() => {
                    setEnquirySuccessMsg(null);
                    setEnquiryModalType('GENERAL');
                  }}
                />
              </View>
            ) : (
              <BannerMessage
                variant="info"
                message={
                  isSold
                    ? 'This item has been sold and is no longer accepting enquiries.'
                    : 'This item is currently reserved or unavailable for new enquiries.'
                }
              />
            )}
          </View>

          {/* Similar Products */}
          {similar.length > 0 ? (
            <View style={styles.similarSection}>
              <SectionHeader title="Similar Products" />
              <FlatList
                horizontal
                data={similar}
                keyExtractor={(item) => item._id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.similarList}
                renderItem={({ item }) => (
                  <ProductCard
                    item={item}
                    isSaved={isFavorite(item._id)}
                    onPress={(selected) =>
                      router.push(`/(app)/listings/${selected._id}`)
                    }
                    onToggleSave={(selected) => void toggleFavorite(selected._id)}
                    style={styles.similarCard}
                  />
                )}
              />
            </View>
          ) : null}
        </View>
      )}

      {listing && enquiryModalType ? (
        <EnquiryModal
          key={enquiryModalType}
          visible={Boolean(enquiryModalType)}
          listing={listing}
          initialType={enquiryModalType}
          onClose={() => setEnquiryModalType(null)}
          onSubmitted={() => {
            void triggerSuccessHaptic();
            setEnquirySuccessMsg(
              'Enquiry sent! Track seller replies in Enquiries & Offers.'
            );
          }}
        />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  heartBtn: {
    width: 34,
    height: 34,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    gap: Spacing.lg,
  },
  galleryCard: {
    width: GALLERY_WIDTH,
    height: 250,
    borderRadius: BorderRadius.xl,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.sm,
  },
  slide: {
    width: GALLERY_WIDTH,
    height: 250,
  },
  galleryImage: {
    width: '100%',
    height: '100%',
  },
  emptyGallery: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  brokenImageFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.xs,
    backgroundColor: Colors.surfaceMuted,
  },
  brokenImageText: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
  },
  counterPill: {
    position: 'absolute',
    top: Spacing.md,
    right: Spacing.md,
    backgroundColor: 'rgba(15, 23, 42, 0.7)',
    paddingHorizontal: Spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: BorderRadius.full,
  },
  counterText: {
    color: Colors.textInverse,
    fontSize: Typography.sizes.xs,
    fontWeight: Typography.weights.semibold,
  },
  dotsRow: {
    position: 'absolute',
    bottom: Spacing.md,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: BorderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  dotActive: {
    width: 18,
    backgroundColor: Colors.white,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: BorderRadius.xl,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.sm,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  title: {
    marginTop: 2,
  },
  price: {
    color: Colors.primary,
  },
  exchangeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.primaryFaded,
    borderRadius: BorderRadius.md,
    padding: Spacing.sm + 2,
  },
  exchangeText: {
    flex: 1,
    fontSize: Typography.sizes.sm,
    color: Colors.primaryDark,
    fontWeight: Typography.weights.medium,
  },
  publishedDate: {
    fontSize: Typography.sizes.xs,
    color: Colors.textTertiary,
  },
  divider: {
    height: 1,
    backgroundColor: Colors.borderLight,
    marginVertical: Spacing.xs,
  },
  sectionHeading: {
    fontSize: Typography.sizes.sm,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  description: {
    lineHeight: 22,
  },
  sellerCard: {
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
  sellerAvatar: {
    width: 48,
    height: 48,
    borderRadius: BorderRadius.full,
    backgroundColor: Colors.primaryFaded,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sellerAvatarImg: {
    width: '100%',
    height: '100%',
  },
  sellerInfo: {
    flex: 1,
    gap: 2,
  },
  sellerName: {
    fontSize: Typography.sizes.md,
    fontWeight: Typography.weights.semibold,
    color: Colors.textPrimary,
  },
  sellerCollege: {
    fontSize: Typography.sizes.xs + 1,
    color: Colors.textSecondary,
  },
  actionsCard: {
    gap: Spacing.sm,
  },
  ownerActions: {
    gap: Spacing.sm,
  },
  similarSection: {
    gap: Spacing.sm,
  },
  similarList: {
    gap: Spacing.md,
    paddingRight: Spacing.sm,
  },
  similarCard: {
    width: 170,
  },
});
