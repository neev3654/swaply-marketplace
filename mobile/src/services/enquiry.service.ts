import apiClient from './api';
import type {
  ApiSuccessResponse,
  CreateEnquiryPayload,
  EnquiriesListResponseData,
  EnquiryRecord,
  EnquiryResponseData,
  ListEnquiriesQuery,
  PaginationMeta,
  RespondEnquiryPayload,
} from '@/types';

export const enquiryService = {
  async createEnquiry(payload: CreateEnquiryPayload): Promise<EnquiryRecord> {
    const response = await apiClient.post<ApiSuccessResponse<EnquiryResponseData>>(
      '/enquiries',
      payload
    );
    return response.data.data.enquiry;
  },

  async getSentEnquiries(
    query: ListEnquiriesQuery = {}
  ): Promise<{ enquiries: EnquiryRecord[]; meta: PaginationMeta }> {
    const response = await apiClient.get<
      ApiSuccessResponse<EnquiriesListResponseData> & { meta?: PaginationMeta }
    >('/enquiries/sent', { params: query });

    return {
      enquiries: response.data.data.enquiries,
      meta: response.data.meta ?? {
        page: 1,
        limit: 20,
        total: response.data.data.enquiries.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async getReceivedEnquiries(
    query: ListEnquiriesQuery = {}
  ): Promise<{ enquiries: EnquiryRecord[]; meta: PaginationMeta }> {
    const response = await apiClient.get<
      ApiSuccessResponse<EnquiriesListResponseData> & { meta?: PaginationMeta }
    >('/enquiries/received', { params: query });

    return {
      enquiries: response.data.data.enquiries,
      meta: response.data.meta ?? {
        page: 1,
        limit: 20,
        total: response.data.data.enquiries.length,
        totalPages: 1,
        hasNextPage: false,
        hasPrevPage: false,
      },
    };
  },

  async getEnquiryById(enquiryId: string): Promise<EnquiryRecord> {
    const response = await apiClient.get<ApiSuccessResponse<EnquiryResponseData>>(
      `/enquiries/${enquiryId}`
    );
    return response.data.data.enquiry;
  },

  async respondToEnquiry(
    enquiryId: string,
    payload: RespondEnquiryPayload
  ): Promise<EnquiryRecord> {
    const response = await apiClient.patch<ApiSuccessResponse<EnquiryResponseData>>(
      `/enquiries/${enquiryId}/respond`,
      payload
    );
    return response.data.data.enquiry;
  },

  async cancelEnquiry(enquiryId: string): Promise<EnquiryRecord> {
    const response = await apiClient.patch<ApiSuccessResponse<EnquiryResponseData>>(
      `/enquiries/${enquiryId}/cancel`
    );
    return response.data.data.enquiry;
  },
};
