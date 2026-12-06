import { useSyncExternalStore } from 'react';
import type {
  User,
  ProviderProfile,
  ServiceRequest,
  Offer,
  Message,
  Review,
  PaymentRecord,
  Complaint,
} from '@/types';
import { AVATAR_COLORS, OFFER_FEE_EUR } from '@/constants';
import * as demo from './demoData';

// ─────────────────────────────────────────────────────────────
// DataStore — in-memory reactive store seeded with demo data.
// New records created at runtime are isDemo: false, so the UI can
// clearly distinguish demo from real user data.
//
// This is a plain mutable object with a pub/sub layer. React
// components subscribe via useDataStore() (useSyncExternalStore).
//
// To go live: replace the arrays and mutators with Supabase
// queries and keep the same function signatures.
// ─────────────────────────────────────────────────────────────

export interface DataStore {
  users: User[];
  profiles: ProviderProfile[];
  requests: ServiceRequest[];
  offers: Offer[];
  messages: Message[];
  reviews: Review[];
  payments: PaymentRecord[];
  complaints: Complaint[];

  createUser: (data: Omit<User, 'id' | 'createdAt' | 'avatarColor' | 'isDemo'>) => User;
  createProfile: (data: Omit<ProviderProfile, 'id' | 'isDemo' | 'rating' | 'reviewCount' | 'jobsCompleted' | 'documentIds' | 'verification'> & Partial<Pick<ProviderProfile, 'verification' | 'documentIds'>>) => ProviderProfile;
  updateProfile: (id: string, patch: Partial<ProviderProfile>) => void;

  createRequest: (data: Omit<ServiceRequest, 'id' | 'createdAt' | 'isDemo' | 'status'>) => ServiceRequest;
  updateRequest: (id: string, patch: Partial<ServiceRequest>) => void;

  createOffer: (data: Omit<Offer, 'id' | 'createdAt' | 'isDemo' | 'status' | 'feePaid' | 'feeAmount'>) => Offer;
  updateOffer: (id: string, patch: Partial<Offer>) => void;

  createMessage: (data: Omit<Message, 'id' | 'createdAt' | 'isDemo'>) => Message;
  createReview: (data: Omit<Review, 'id' | 'createdAt' | 'isDemo'>) => Review;

  createPayment: (data: Omit<PaymentRecord, 'id' | 'createdAt' | 'isDemo'>) => PaymentRecord;
  updateComplaint: (id: string, patch: Partial<Complaint>) => void;
}

let idCounter = 0;
function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

interface State {
  users: User[];
  profiles: ProviderProfile[];
  requests: ServiceRequest[];
  offers: Offer[];
  messages: Message[];
  reviews: Review[];
  payments: PaymentRecord[];
  complaints: Complaint[];
}

// ── Pub/sub ──
let state: State = {
  users: [...demo.demoUsers],
  profiles: [...demo.demoProviderProfiles],
  requests: [...demo.demoRequests],
  offers: [...demo.demoOffers],
  messages: [...demo.demoMessages],
  reviews: [...demo.demoReviews],
  payments: [...demo.demoPayments],
  complaints: [...demo.demoComplaints],
};

const listeners = new Set<() => void>();
let version = 0;

function emit() {
  version += 1;
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  return () => { listeners.delete(cb); };
}

function getSnapshot(): State {
  return state;
}

// ── Mutators ──
const mutators = {
  createUser(data: Omit<User, 'id' | 'createdAt' | 'avatarColor' | 'isDemo'>): User {
    const user: User = {
      ...data,
      id: uid('u'),
      avatarColor: AVATAR_COLORS[Math.floor(Math.random() * AVATAR_COLORS.length)],
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    state = { ...state, users: [...state.users, user] };
    emit();
    return user;
  },

  createProfile(data: Omit<ProviderProfile, 'id' | 'isDemo' | 'rating' | 'reviewCount' | 'jobsCompleted' | 'documentIds' | 'verification'> & Partial<Pick<ProviderProfile, 'verification' | 'documentIds'>>): ProviderProfile {
    const profile: ProviderProfile = {
      id: uid('pp'),
      rating: 0,
      reviewCount: 0,
      jobsCompleted: 0,
      documentIds: [],
      verification: 'unverified',
      ...data,
      isDemo: false,
    };
    state = { ...state, profiles: [...state.profiles, profile] };
    emit();
    return profile;
  },

  updateProfile(id: string, patch: Partial<ProviderProfile>) {
    state = { ...state, profiles: state.profiles.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
    emit();
  },

  createRequest(data: Omit<ServiceRequest, 'id' | 'createdAt' | 'isDemo' | 'status'>): ServiceRequest {
    const req: ServiceRequest = {
      ...data,
      id: uid('r'),
      status: 'open',
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    state = { ...state, requests: [req, ...state.requests] };
    emit();
    return req;
  },

  updateRequest(id: string, patch: Partial<ServiceRequest>) {
    state = { ...state, requests: state.requests.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
    emit();
  },

  createOffer(data: Omit<Offer, 'id' | 'createdAt' | 'isDemo' | 'status' | 'feePaid' | 'feeAmount'>): Offer {
    const offer: Offer = {
      ...data,
      id: uid('o'),
      status: 'pending',
      feePaid: true,
      feeAmount: OFFER_FEE_EUR,
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    const payment: PaymentRecord = {
      id: uid('pay'),
      providerId: data.providerId,
      requestId: data.requestId,
      amount: OFFER_FEE_EUR,
      type: 'offer_fee',
      status: 'demo_completed',
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    state = { ...state, offers: [offer, ...state.offers], payments: [payment, ...state.payments] };
    emit();
    return offer;
  },

  updateOffer(id: string, patch: Partial<Offer>) {
    state = { ...state, offers: state.offers.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
    emit();
  },

  createMessage(data: Omit<Message, 'id' | 'createdAt' | 'isDemo'>): Message {
    const msg: Message = {
      ...data,
      id: uid('m'),
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    state = { ...state, messages: [...state.messages, msg] };
    emit();
    return msg;
  },

  createReview(data: Omit<Review, 'id' | 'createdAt' | 'isDemo'>): Review {
    const rv: Review = {
      ...data,
      id: uid('rv'),
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    const profiles = state.profiles.map((prof) => {
      if (prof.userId !== data.providerId) return prof;
      const newCount = prof.reviewCount + 1;
      const newRating = (prof.rating * prof.reviewCount + data.rating) / newCount;
      return { ...prof, reviewCount: newCount, rating: Math.round(newRating * 10) / 10 };
    });
    state = { ...state, reviews: [rv, ...state.reviews], profiles };
    emit();
    return rv;
  },

  createPayment(data: Omit<PaymentRecord, 'id' | 'createdAt' | 'isDemo'>): PaymentRecord {
    const pay: PaymentRecord = {
      ...data,
      id: uid('pay'),
      createdAt: new Date().toISOString(),
      isDemo: false,
    };
    state = { ...state, payments: [pay, ...state.payments] };
    emit();
    return pay;
  },

  updateComplaint(id: string, patch: Partial<Complaint>) {
    state = { ...state, complaints: state.complaints.map((x) => (x.id === id ? { ...x, ...patch } : x)) };
    emit();
  },
};

export function useDataStore(): DataStore {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
  return { ...snapshot, ...mutators };
}

export const storeActions = {
  get: () => state,
};
