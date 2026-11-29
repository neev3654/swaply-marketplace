import type {
  ListingCategory,
  ListingSellerSummary,
  ListingStatus,
  ListingType,
} from './listing';

export type EnquiryType =
  | 'GENERAL'
  | 'OFFER'
  | 'FREE_REQUEST'
  | 'EXCHANGE_PROPOSAL';

export type EnquiryStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED';

export interface EnquiryListingSummary {
  _id: string;
  title: string;
  listingType: ListingType;
  price: number | null;
  status: ListingStatus;
  isActive: boolean;
  category: ListingCategory;
}

export interface EnquiryListingSnapshot {
  title: string;
  listingType: ListingType;
  price: number | null;
  category: ListingCategory;
  thumbnailUrl: string;
}

export interface EnquiryRecord {
  _id: string;
  listingId: string;
  listing: EnquiryListingSummary | null;
  listingSnapshot: EnquiryListingSnapshot;
  buyer: ListingSellerSummary | string;
  seller: ListingSellerSummary | string;
  enquiryType: EnquiryType;
  message: string;
  offerPrice: number | null;
  exchangeProposal: string;
  status: EnquiryStatus;
  sellerResponse: string;
  respondedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEnquiryPayload {
  listingId: string;
  enquiryType: EnquiryType;
  message: string;
  offerPrice?: number | null;
  exchangeProposal?: string;
}

export interface RespondEnquiryPayload {
  action: 'ACCEPT' | 'REJECT';
  sellerResponse?: string;
}

export interface ListEnquiriesQuery {
  page?: number;
  limit?: number;
  status?: EnquiryStatus;
  enquiryType?: EnquiryType;
}

export interface EnquiryResponseData {
  enquiry: EnquiryRecord;
}

export interface EnquiriesListResponseData {
  enquiries: EnquiryRecord[];
}
