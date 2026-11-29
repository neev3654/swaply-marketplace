import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AuthContext } from './AuthContext';
import { favoriteService } from '@/services';
import { parseApiError } from '@/utils';
import { triggerLightHaptic } from '@/utils/haptics';
import type { FavoriteItem, Listing } from '@/types';

export interface FavoritesContextValue {
  favorites: FavoriteItem[];
  savedIdSet: Set<string>;
  isLoading: boolean;
  error: string | null;
  isFavorite: (listingId: string) => boolean;
  toggleFavorite: (listingId: string, previewListing?: Listing) => Promise<void>;
  removeFavorite: (listingId: string) => Promise<void>;
  refreshFavorites: () => Promise<void>;
}

export const FavoritesContext = createContext<FavoritesContextValue | undefined>(
  undefined
);

function buildOptimisticFavorite(listingId: string, listing?: Listing): FavoriteItem {
  const cover = listing?.images.find((i) => i.isPrimary) ?? listing?.images[0];
  return {
    _id: `optimistic-${listingId}`,
    listingId,
    isAvailable: listing ? listing.status !== 'SOLD' && listing.isActive : true,
    availabilityState: listing?.status ?? 'AVAILABLE',
    unavailableReason: null,
    listing: listing ?? null,
    snapshot: {
      title: listing?.title ?? 'Saved Listing',
      category: listing?.category ?? 'Other',
      listingType: listing?.listingType ?? 'SALE',
      price: listing?.price ?? null,
      thumbnailUrl: cover?.url ?? '',
    },
    savedAt: new Date().toISOString(),
  };
}

export function FavoritesProvider({ children }: { children: React.ReactNode }) {
  const auth = useContext(AuthContext);
  const currentUserId = auth?.user?._id;

  const [rawFavorites, setRawFavorites] = useState<FavoriteItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const favorites = useMemo(
    () => (currentUserId ? rawFavorites : []),
    [currentUserId, rawFavorites]
  );

  const pendingIdsRef = useRef<Set<string>>(new Set());
  const favoritesRef = useRef<FavoriteItem[]>([]);

  useEffect(() => {
    favoritesRef.current = favorites;
  }, [favorites]);

  useEffect(() => {
    if (!currentUserId) {
      pendingIdsRef.current.clear();
      return;
    }

    let active = true;
    favoriteService
      .getFavorites(1, 50)
      .then((res) => {
        if (!active) return;
        setRawFavorites(res.favorites);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        const parsed = parseApiError(err);
        setError(parsed.message || 'Could not load saved listings.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [currentUserId]);

  const savedIdSet = useMemo(
    () => new Set(favorites.map((item) => item.listingId)),
    [favorites]
  );

  const isFavorite = useCallback(
    (listingId: string) => savedIdSet.has(listingId),
    [savedIdSet]
  );

  const refreshFavorites = useCallback(async () => {
    if (!currentUserId) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await favoriteService.getFavorites(1, 50);
      setRawFavorites(res.favorites);
    } catch (err) {
      const parsed = parseApiError(err);
      setError(parsed.message || 'Could not refresh saved listings.');
    } finally {
      setIsLoading(false);
    }
  }, [currentUserId]);

  const toggleFavorite = useCallback(
    async (listingId: string, previewListing?: Listing) => {
      if (!currentUserId || pendingIdsRef.current.has(listingId)) {
        return;
      }

      pendingIdsRef.current.add(listingId);
      setError(null);
      void triggerLightHaptic();

      const previous = favoritesRef.current;
      const alreadySaved = previous.some((f) => f.listingId === listingId);

      if (alreadySaved) {
        setRawFavorites((prev) => prev.filter((f) => f.listingId !== listingId));
      } else {
        setRawFavorites((prev) => [
          buildOptimisticFavorite(listingId, previewListing),
          ...prev,
        ]);
      }

      try {
        if (alreadySaved) {
          await favoriteService.removeFavorite(listingId);
        } else {
          const saved = await favoriteService.saveFavorite(listingId);
          setRawFavorites((prev) =>
            prev.map((item) => (item.listingId === listingId ? saved : item))
          );
        }
      } catch (err) {
        // Roll back optimistic change on failure
        setRawFavorites(previous);
        const parsed = parseApiError(err);
        setError(parsed.message || 'Could not update saved listing.');
      } finally {
        pendingIdsRef.current.delete(listingId);
      }
    },
    [currentUserId]
  );

  const removeFavorite = useCallback(
    async (listingId: string) => {
      if (!currentUserId || pendingIdsRef.current.has(listingId)) {
        return;
      }

      pendingIdsRef.current.add(listingId);
      setError(null);
      void triggerLightHaptic();
      const previous = favoritesRef.current;
      setRawFavorites((prev) => prev.filter((f) => f.listingId !== listingId));

      try {
        await favoriteService.removeFavorite(listingId);
      } catch (err) {
        setRawFavorites(previous);
        const parsed = parseApiError(err);
        setError(parsed.message || 'Could not remove saved listing.');
      } finally {
        pendingIdsRef.current.delete(listingId);
      }
    },
    [currentUserId]
  );

  const value = useMemo<FavoritesContextValue>(
    () => ({
      favorites,
      savedIdSet,
      isLoading,
      error,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      refreshFavorites,
    }),
    [
      favorites,
      savedIdSet,
      isLoading,
      error,
      isFavorite,
      toggleFavorite,
      removeFavorite,
      refreshFavorites,
    ]
  );

  return (
    <FavoritesContext.Provider value={value}>
      {children}
    </FavoritesContext.Provider>
  );
}

export function useFavorites(): FavoritesContextValue {
  const ctx = useContext(FavoritesContext);
  if (!ctx) {
    throw new Error('useFavorites must be used inside a FavoritesProvider');
  }
  return ctx;
}
