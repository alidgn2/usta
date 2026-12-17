import type { User, ProviderProfile, ServiceRequest, Offer, Message, Review, PaymentRecord, Complaint } from '@/types';

// Database row types (snake_case from Postgres)
export interface UserProfileRow {
  archived?: boolean;
  id: string;
  role: 'customer' | 'provider' | 'admin';
  name: string;
  phone: string;
  email: string | null;
  city: string;
  avatar_color: string;
  is_demo: boolean;
  created_at: string;
}

export interface ProviderProfileRow {
  id: string;
  user_id: string;
  business_name: string;
  logo_path: string | null;
  bio: string;
  categories: string[];
  coverage_areas: string[];
  verification: 'unverified' | 'pending' | 'verified' | 'rejected';
  rating: number;
  review_count: number;
  jobs_completed: number;
  is_demo: boolean;
  created_at: string;
}

export interface ServiceRequestRow {
  id: string;
  customer_id: string;
  category: string;
  city: string;
  title: string;
  description: string;
  contact_phone: string | null;
  photo_urls: string[];
  preferred_date: string | null;
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  budget: number | null;
  is_demo: boolean;
  created_at: string;
}

export interface OfferRow {
  id: string;
  request_id: string;
  provider_id: string;
  price: number;
  estimated_days: number;
  message: string;
  status: 'pending' | 'accepted' | 'declined' | 'expired';
  fee_paid: boolean;
  fee_amount: number;
  is_demo: boolean;
  created_at: string;
}

export interface MessageRow {
  id: string;
  thread_id: string;
  sender_id: string;
  text: string;
  is_demo: boolean;
  created_at: string;
}

export interface ReviewRow {
  id: string;
  request_id: string;
  provider_id: string;
  customer_id: string;
  rating: number;
  comment: string;
  is_demo: boolean;
  created_at: string;
}

export interface PaymentRecordRow {
  id: string;
  provider_id: string;
  request_id: string;
  amount: number;
  type: 'offer_fee' | 'refund';
  status: 'demo_pending' | 'demo_completed';
  is_demo: boolean;
  created_at: string;
}

export interface ComplaintRow {
  resolution: string | null;
  id: string;
  request_id: string | null;
  filed_by: string;
  against_user_id: string;
  reason: string;
  status: 'open' | 'resolved' | 'dismissed';
  is_demo: boolean;
  created_at: string;
}

// Mappers: row -> domain type (camelCase)
export function rowToUser(r: UserProfileRow): User {
  return {
    id: r.id,
    role: r.role,
    name: r.name,
    phone: r.phone,
    email: r.email ?? undefined,
    city: r.city,
    avatarColor: r.avatar_color,
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

export function rowToProviderProfile(r: ProviderProfileRow): ProviderProfile {
  return {
    id: r.id,
    userId: r.user_id,
    businessName: r.business_name,
    logoPath: r.logo_path ?? undefined,
    bio: r.bio,
    categories: r.categories ?? [],
    coverageAreas: r.coverage_areas ?? [],
    verification: r.verification,
    rating: Number(r.rating),
    reviewCount: r.review_count,
    jobsCompleted: r.jobs_completed,
    documentIds: [],
    isDemo: r.is_demo,
  };
}

export function rowToServiceRequest(r: ServiceRequestRow): ServiceRequest {
  return {
    id: r.id,
    customerId: r.customer_id,
    category: r.category,
    city: r.city,
    title: r.title,
    description: r.description,
    contactPhone: r.contact_phone ?? undefined,
    photoUrls: r.photo_urls ?? [],
    preferredDate: r.preferred_date ?? new Date().toISOString().slice(0, 10),
    status: r.status,
    budget: r.budget ?? undefined,
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

export function rowToOffer(r: OfferRow): Offer {
  return {
    id: r.id,
    requestId: r.request_id,
    providerId: r.provider_id,
    price: Number(r.price),
    estimatedDays: r.estimated_days,
    message: r.message,
    status: r.status,
    feePaid: r.fee_paid,
    feeAmount: Number(r.fee_amount),
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

export function rowToMessage(r: MessageRow): Message {
  return {
    id: r.id,
    threadId: r.thread_id,
    senderId: r.sender_id,
    text: r.text,
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

export function rowToReview(r: ReviewRow): Review {
  return {
    id: r.id,
    requestId: r.request_id,
    providerId: r.provider_id,
    customerId: r.customer_id,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

export function rowToPayment(r: PaymentRecordRow): PaymentRecord {
  return {
    id: r.id,
    providerId: r.provider_id,
    requestId: r.request_id,
    amount: Number(r.amount),
    type: r.type,
    status: r.status,
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}

export function rowToComplaint(r: ComplaintRow): Complaint {
  return {
    id: r.id,
    requestId: r.request_id ?? undefined,
    filedBy: r.filed_by,
    againstUserId: r.against_user_id,
    reason: r.reason,
    resolution: r.resolution ?? undefined,
    status: r.status,
    createdAt: r.created_at,
    isDemo: r.is_demo,
  };
}
