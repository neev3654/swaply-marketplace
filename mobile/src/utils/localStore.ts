import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ProductCardItem } from '@/components';
import type {
  ListingCategory,
  ListingCondition,
  ListingType,
} from '@/types';

const RECENTLY_VIEWED_KEY = 'swaply_recently_viewed_v1';
const RECENT_SEARCHES_KEY = 'swaply_recent_searches_v1';
const LISTING_DRAFT_KEY = 'swaply_listing_draft_v1';

const MAX_RECENTLY_VIEWED = 10;
const MAX_RECENT_SEARCHES = 6;

export interface ListingDraftData {
  title: string;
  description: string;
  category: ListingCategory;
  condition: ListingCondition;
  listingType: ListingType;
  pricePaise: number | null;
  exchangePreference: string;
  savedAt: string;
}

export const localStore = {
  async getRecentlyViewed(): Promise<ProductCardItem[]> {
    try {
      const raw = await AsyncStorage.getItem(RECENTLY_VIEWED_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  async addRecentlyViewed(item: ProductCardItem): Promise<void> {
    try {
      const current = await this.getRecentlyViewed();
      const filtered = current.filter((existing) => existing._id !== item._id);
      const next = [item, ...filtered].slice(0, MAX_RECENTLY_VIEWED);
      await AsyncStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors gracefully
    }
  },

  async clearRecentlyViewed(): Promise<void> {
    try {
      await AsyncStorage.removeItem(RECENTLY_VIEWED_KEY);
    } catch {
      // Ignore storage errors
    }
  },

  async getRecentSearches(): Promise<string[]> {
    try {
      const raw = await AsyncStorage.getItem(RECENT_SEARCHES_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  },

  async addRecentSearch(term: string): Promise<string[]> {
    const trimmed = term.trim();
    if (trimmed.length < 2) return this.getRecentSearches();

    try {
      const current = await this.getRecentSearches();
      const lower = trimmed.toLowerCase();
      const filtered = current.filter((t) => t.toLowerCase() !== lower);
      const next = [trimmed, ...filtered].slice(0, MAX_RECENT_SEARCHES);
      await AsyncStorage.setItem(RECENT_SEARCHES_KEY, JSON.stringify(next));
      return next;
    } catch {
      return [];
    }
  },

  async clearRecentSearches(): Promise<void> {
    try {
      await AsyncStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage errors
    }
  },

  async getListingDraft(): Promise<ListingDraftData | null> {
    try {
      const raw = await AsyncStorage.getItem(LISTING_DRAFT_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ListingDraftData;
    } catch {
      return null;
    }
  },

  async saveListingDraft(draft: Omit<ListingDraftData, 'savedAt'>): Promise<void> {
    const hasContent =
      draft.title.trim().length > 0 ||
      draft.description.trim().length > 0 ||
      draft.exchangePreference.trim().length > 0 ||
      (typeof draft.pricePaise === 'number' && draft.pricePaise > 0);

    if (!hasContent) return;

    try {
      const payload: ListingDraftData = {
        ...draft,
        savedAt: new Date().toISOString(),
      };
      await AsyncStorage.setItem(LISTING_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  },

  async clearListingDraft(): Promise<void> {
    try {
      await AsyncStorage.removeItem(LISTING_DRAFT_KEY);
    } catch {
      // Ignore storage errors
    }
  },
};
