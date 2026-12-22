import { supabase } from '@/lib/supabase';
import type {
  User, ProviderProfile, ServiceRequest, Offer, Message, Review, PaymentRecord, Complaint,
} from '@/types';
import {
  rowToUser, rowToProviderProfile, rowToServiceRequest, rowToOffer,
  rowToMessage, rowToReview, rowToPayment, rowToComplaint,
  type UserProfileRow, type ProviderProfileRow, type ServiceRequestRow,
  type OfferRow, type MessageRow, type ReviewRow, type PaymentRecordRow, type ComplaintRow,
} from '@/lib/mappers';

// ─────────────────────────────────────────────────────────────
// Async data API backed by Supabase.
// All reads/writes go through RLS-enforced policies.
// ─────────────────────────────────────────────────────────────

export interface CreateRequestInput {
  title: string;
  category: string;
  city: string;
  description: string;
  preferredDate: string;
  budget?: number;
  photoUrls: string[];
  contactPhone?: string;
}

export interface CreateOfferInput {
  requestId: string;
  price: number;
  estimatedDays: number;
  message: string;
}

// ── Auth helpers ──
export async function signUpWithEmail(email: string, password: string): Promise<{ user: User | null; error: string | null }> {
  const { data, error } = await supabase.auth.signUp({ email, password });
  if (error) return { user: null, error: error.message };
  if (!data.user) return { user: null, error: 'No user returned' };
  // Profile will be created after signup via the createProfile call
  return { user: null, error: null }; // caller will create profile then sign in
}

export async function signInWithEmail(email: string, password: string): Promise<{ error: string | null }> {
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  return { error: error?.message ?? null };
}

// ── Profile creation (after auth signup) ──
export async function createUserProfile(
  userId: string,
  role: 'customer' | 'provider',
  name: string,
  phone: string,
  city: string,
): Promise<User | null> {
  const avatarColors = ['#2e6150', '#3f7a63', '#5e9880', '#a96b46', '#c08454', '#8b5238', '#264e41', '#6f4330'];
  const row: Partial<UserProfileRow> = {
    id: userId,
    role,
    name,
    phone,
    city,
    avatar_color: avatarColors[Math.floor(Math.random() * avatarColors.length)],
    is_demo: false,
  };
  const { data, error } = await supabase.from('user_profiles').insert(row).select('*').maybeSingle();
  if (error || !data) return null;
  return rowToUser(data as UserProfileRow);
}

export async function createProviderProfileRow(
  userId: string,
  businessName: string,
  bio: string,
  categories: string[],
  coverageAreas: string[],
): Promise<ProviderProfile | null> {
  const { data, error } = await supabase
    .from('provider_profiles')
    .insert({
      user_id: userId,
      business_name: businessName,
      bio,
      categories,
      coverage_areas: coverageAreas,
    })
    .select('*')
    .maybeSingle();
  if (error || !data) return null;
  return rowToProviderProfile(data as ProviderProfileRow);
}

export async function updateProviderProfile(
  profileId: string,
  patch: { business_name?: string; bio?: string; categories?: string[]; coverage_areas?: string[]; logo_path?: string | null },
 ): Promise<boolean> {
  const { data, error } = await supabase.from('provider_profiles').update(patch).eq('id', profileId).select('id').maybeSingle();
  return !error && Boolean(data);
}

export async function updatePhone(userId: string, phone: string): Promise<User> {
  const { data, error } = await supabase.from('user_profiles').update({ phone }).eq('id', userId).select('*').single();
  if (error) throw error;
  return rowToUser(data as UserProfileRow);
}

export async function updateCity(userId: string, city: string): Promise<User> {
  const { data, error } = await supabase.from('user_profiles').update({ city }).eq('id', userId).select('*').single();
  if (error) throw error;
  return rowToUser(data as UserProfileRow);
}

export async function updateProviderVerification(profileId: string, verification: 'verified' | 'rejected'): Promise<void> {
  const { data, error } = await supabase.from('provider_profiles').update({ verification }).eq('id', profileId).eq('verification', 'pending').select('id').maybeSingle();
  if (error || !data) throw error ?? new Error('Verification update failed');
}

export async function fetchOfferDisplay(requestId: string): Promise<Record<string, { name: string; logoPath?: string }>> {
  const { data, error } = await supabase.rpc('usta_offer_display', { p_request_id: requestId });
  if (error) throw error;
  return Object.fromEntries((data ?? []).map((row: { offer_id: string; display_name: string; logo_path: string | null }) => [row.offer_id, { name: row.display_name, logoPath: row.logo_path ?? undefined }]));
}

// ── Fetch helpers ──
export async function fetchProviderProfile(userId: string): Promise<ProviderProfile | null> {
  const { data, error } = await supabase
    .from('provider_profiles')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return rowToProviderProfile(data as ProviderProfileRow);
}

export async function fetchAllProviderProfiles(): Promise<ProviderProfile[]> {
  return (await fetchAdminRows<ProviderProfileRow>('provider_profiles')).map(rowToProviderProfile);
}

export async function fetchAllUsers(): Promise<User[]> {
  return (await fetchAdminRows<UserProfileRow>('user_profiles')).filter(row => !row.archived).map(rowToUser);
}

export async function fetchErasureRequests() {
  return fetchAdminRows<{
    processing: boolean; user_id: string; requested_at: string; has_files: boolean; has_history: boolean;
  }>('account_erasure_requests', 'user_id,requested_at,has_history,has_files,processing', 'user_id')
    .then(rows => rows.sort((a, b) => a.requested_at.localeCompare(b.requested_at)));
}

async function fetchAdminRows<T>(table: string, columns = '*', key = 'id'): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase.from(table).select(columns).order(key, { ascending: true }).range(offset, offset + pageSize - 1);
    if (error) throw error;
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export async function fetchAdminMessageCount(): Promise<number> {
  const { data, error } = await supabase.rpc('priskoci_admin_message_count');
  if (error) throw error;
  return Number(data);
}

export async function fetchAllReviews(): Promise<Review[]> {
  return (await fetchAdminRows<ReviewRow>('reviews')).map(rowToReview).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchUserById(id: string): Promise<User | null> {
  const { data, error } = await supabase.from('user_profiles').select('*').eq('id', id).maybeSingle();
  if (error || !data) return null;
  return rowToUser(data as UserProfileRow);
}

// ── Service requests ──
export async function fetchMyRequests(customerId: string, strict = false): Promise<ServiceRequest[]> {
  const { data, error } = await supabase
    .from('service_requests')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (error && strict) throw error;
  if (!data) return [];
  return (data as ServiceRequestRow[]).map(rowToServiceRequest);
}

export async function fetchRequestById(id: string, strict = false): Promise<ServiceRequest | null> {
  const { data, error } = await supabase.from('service_requests').select('*').eq('id', id).maybeSingle();
  if (error && strict) throw error;
  if (!data) return null;
  return rowToServiceRequest(data as ServiceRequestRow);
}

export async function fetchAllRequests(): Promise<ServiceRequest[]> {
  return (await fetchAdminRows<ServiceRequestRow>('service_requests')).map(rowToServiceRequest).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function fetchOpenRequestsForProvider(profile: ProviderProfile): Promise<ServiceRequest[]> {
  const { data, error } = await supabase
    .from('service_requests')
    .select('*')
    .eq('status', 'open')
    .neq('customer_id', profile.userId)
    .in('city', profile.coverageAreas.length ? profile.coverageAreas : ['none'])
    .in('category', profile.categories.length ? profile.categories : ['none'])
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return (data as ServiceRequestRow[]).map(rowToServiceRequest);
}

export async function createRequest(customerId: string, input: CreateRequestInput): Promise<ServiceRequest | null> {
  const { data, error } = await supabase
    .from('service_requests')
    .insert({
      customer_id: customerId,
      title: input.title,
      category: input.category,
      city: input.city,
      description: input.description,
      photo_urls: input.photoUrls,
      contact_phone: input.contactPhone ?? null,
      preferred_date: input.preferredDate || null,
      budget: input.budget ?? null,
    })
    .select('*')
    .maybeSingle();
  if (error || !data) return null;
  return rowToServiceRequest(data as ServiceRequestRow);
}

export async function updateRequest(id: string, patch: { status?: string; title?: string; description?: string; budget?: number; preferred_date?: string; category?: string; city?: string }, expectedStatus?: string): Promise<void> {
  let query = supabase.from('service_requests').update(patch).eq('id', id);
  if (expectedStatus) query = query.eq('status', expectedStatus);
  const { data, error } = await query.select('id').maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Request update failed');
}

export async function cancelRequest(id: string): Promise<void> {
  const { error } = await supabase.rpc('priskoci_cancel_request', { p_request_id: id });
  if (error) throw error;
}

// ── Offers ──
export async function fetchOffersForRequest(requestId: string, strict = false): Promise<Offer[]> {
  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .eq('request_id', requestId)
    .order('created_at', { ascending: true });
  if (error && strict) throw error;
  if (!data) return [];
  return (data as OfferRow[]).map(rowToOffer);
}

export async function fetchOffersForProvider(providerId: string, strict = false): Promise<Offer[]> {
  const { data, error } = await supabase
    .from('offers')
    .select('*')
    .eq('provider_id', providerId)
    .order('created_at', { ascending: false });
  if (error && strict) throw error;
  if (!data) return [];
  return (data as OfferRow[]).map(rowToOffer);
}

export async function fetchAllOffers(): Promise<Offer[]> {
  return (await fetchAdminRows<OfferRow>('offers')).map(rowToOffer).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createOffer(providerId: string, input: CreateOfferInput): Promise<{ offer: Offer | null; error: string | null }> {
  // Check if already sent an offer (DB enforces unique, but we check for better error message)
  const { data: existing } = await supabase
    .from('offers')
    .select('id')
    .eq('request_id', input.requestId)
    .eq('provider_id', providerId)
    .maybeSingle();
  if (existing) return { offer: null, error: 'already_sent' };

  const { data, error } = await supabase
    .from('offers')
    .insert({
      request_id: input.requestId,
      provider_id: providerId,
      price: input.price,
      estimated_days: input.estimatedDays,
      message: input.message,
      fee_paid: false,
      fee_amount: 0,
      is_demo: false,
    })
    .select('*')
    .maybeSingle();

  if (error) {
    // Unique constraint violation
    if (error.code === '23505') return { offer: null, error: 'already_sent' };
    return { offer: null, error: error.message };
  }
  if (!data) return { offer: null, error: 'Failed to create offer' };

  const offer = rowToOffer(data as OfferRow);

  return { offer, error: null };
}

export async function respondToOffer(id: string, status: 'accepted' | 'declined'): Promise<void> {
  const { error } = await supabase.rpc('usta_respond_to_offer', { p_offer_id: id, p_action: status });
  if (error) throw error;
}

// ── Messages ──
export interface Conversation {
  offerId: string;
  requestId: string;
  requestTitle: string;
  otherName: string;
  legacyThreadId: string | null;
  requestStatus: string;
}

export async function fetchConversations(role: 'customer' | 'provider'): Promise<Conversation[]> {
  const { data, error } = await supabase.rpc('priskoci_conversations_by_role', { p_role: role });
  if (error) throw error;
  return (data ?? []).map((row: { offer_id: string; request_id: string; request_title: string; other_name: string; legacy_thread_id: string | null; request_status: string }) => ({
    offerId: row.offer_id, requestId: row.request_id, requestTitle: row.request_title,
    otherName: row.other_name, legacyThreadId: row.legacy_thread_id, requestStatus: row.request_status,
  }));
}

export async function fetchConversationMessages(threadIds: string[], limit: number) {
  const messages: Message[] = [];
  for (let offset = 0; offset < limit; offset += 100) {
    const { data, error } = await supabase.from('messages').select('*')
      .in('thread_id', threadIds).order('created_at', { ascending: false }).order('id', { ascending: false })
      .range(offset, offset + 100);
    if (error) throw error;
    messages.push(...(data as MessageRow[]).slice(0, 100).map(rowToMessage));
    if (data.length <= 100) return { messages: messages.reverse(), earlier: false };
  }
  return { messages: messages.reverse(), earlier: true };
}

export async function fetchMessagesForThread(threadId: string): Promise<Message[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('*')
    .eq('thread_id', threadId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  if (!data) return [];
  return (data as MessageRow[]).map(rowToMessage);
}

export async function sendMessage(senderId: string, threadId: string, text: string): Promise<Message | null> {
  const { data, error } = await supabase
    .from('messages')
    .insert({ thread_id: threadId, sender_id: senderId, text })
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Message was not saved');
  return rowToMessage(data as MessageRow);
}

// ── Reviews ──
export async function fetchReviewsForCustomer(customerId: string, strict = false): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false });
  if (error && strict) throw error;
  if (!data) return [];
  return (data as ReviewRow[]).map(rowToReview);
}

export async function fetchReviewsForProvider(providerId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select('*')
    .eq('provider_id', providerId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return (data as ReviewRow[]).map(rowToReview);
}

export async function createReview(
  requestId: string, providerId: string, customerId: string, rating: number, comment: string,
): Promise<Review> {
  const { data, error } = await supabase
    .from('reviews')
    .insert({ request_id: requestId, provider_id: providerId, customer_id: customerId, rating, comment })
    .select('*')
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error('Review was not saved');

  return rowToReview(data as ReviewRow);
}

// ── Payments ──
export async function fetchPaymentsForProvider(providerId: string): Promise<PaymentRecord[]> {
  const { data, error } = await supabase
    .from('payment_records')
    .select('*')
    .eq('provider_id', providerId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return (data as PaymentRecordRow[]).map(rowToPayment);
}

export async function fetchAllPayments(): Promise<PaymentRecord[]> {
  const { data, error } = await supabase.from('payment_records').select('*').order('created_at', { ascending: false });
  if (error || !data) return [];
  return (data as PaymentRecordRow[]).map(rowToPayment);
}

export async function createRefund(paymentId: string): Promise<{ error: string | null }> {
  const { error } = await supabase.rpc('create_refund_admin', { p_payment_id: paymentId });
  return { error: error?.message ?? null };
}

// ── Complaints ──
export async function fetchComplaints(): Promise<Complaint[]> {
  return (await fetchAdminRows<ComplaintRow>('complaints')).map(rowToComplaint).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function updateComplaintStatus(id: string, status: 'resolved' | 'dismissed', note: string) {
  const { error } = await supabase.rpc('priskoci_resolve_report', { p_case: id, p_status: status, p_note: note.trim() });
  if (error) throw error;
}
