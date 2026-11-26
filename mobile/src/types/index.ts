// API response types

export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

export interface HealthCheckResponse {
  success: boolean;
  message: string;
  timestamp: string;
  uptime: number;
  environment: string;
}

// Placeholder types for future phases
export interface User {
  _id: string;
  name: string;
  email: string;
  college?: string;
  phone?: string;
  profilePicture?: string;
  bio?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Listing {
  _id: string;
  title: string;
  description: string;
  price: number;
  category: string;
  condition: string;
  listingType: string;
  status: string;
  images: string[];
  seller: User | string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Enquiry {
  _id: string;
  listing: Listing | string;
  buyer: User | string;
  seller: User | string;
  message: string;
  offerPrice?: number;
  exchangeItem?: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}
