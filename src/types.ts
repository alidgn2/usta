export type Language = 'cnr' | 'en' | 'tr' | 'ru';

export type UserRole = 'customer' | 'provider' | 'admin';

export type RequestStatus = 'open' | 'in_progress' | 'completed' | 'cancelled';
export type OfferStatus = 'pending' | 'accepted' | 'declined' | 'expired';
export type ProviderVerification = 'unverified' | 'pending' | 'verified' | 'rejected';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  phone: string;
  email?: string;
  city: string;
  avatarColor: string;
  createdAt: string;
  isDemo: boolean;
}

export interface ProviderProfile {
  id: string;
  userId: string;
  businessName: string;
  logoPath?: string;
  bio: string;
  categories: string[];
  coverageAreas: string[];
  verification: ProviderVerification;
  rating: number;
  reviewCount: number;
  jobsCompleted: number;
  documentIds: string[];
  isDemo: boolean;
}

export interface ServiceRequest {
  id: string;
  customerId: string;
  category: string;
  city: string;
  title: string;
  description: string;
  contactPhone?: string;
  photoUrls: string[];
  preferredDate: string;
  status: RequestStatus;
  budget?: number;
  createdAt: string;
  isDemo: boolean;
}

export interface Offer {
  id: string;
  requestId: string;
  providerId: string;
  price: number;
  estimatedDays: number;
  message: string;
  status: OfferStatus;
  feePaid: boolean;
  feeAmount: number;
  createdAt: string;
  isDemo: boolean;
}

export interface Message {
  id: string;
  threadId: string;
  senderId: string;
  text: string;
  createdAt: string;
  isDemo: boolean;
}

export interface Review {
  id: string;
  requestId: string;
  providerId: string;
  customerId: string;
  rating: number;
  comment: string;
  createdAt: string;
  isDemo: boolean;
}

export interface PaymentRecord {
  id: string;
  providerId: string;
  requestId: string;
  amount: number;
  type: 'offer_fee' | 'refund';
  status: 'demo_pending' | 'demo_completed';
  createdAt: string;
  isDemo: boolean;
}

export interface Complaint {
  resolution?: string;
  id: string;
  requestId?: string;
  filedBy: string;
  againstUserId: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
  isDemo: boolean;
}
