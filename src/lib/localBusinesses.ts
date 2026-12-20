import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { getFirestoreDb, isFirebaseConfigured } from './firebase';

export type BusinessCity = 'Chümoukedima' | 'Dimapur' | 'Kohima' | 'Other';
export type BusinessCategory =
  | 'Catering & Food'
  | 'Bakery & Cakes'
  | 'Homestay'
  | 'Events & Decor'
  | 'Photography'
  | 'Gifts & Flowers'
  | 'Fashion & Tailoring'
  | 'Shop'
  | 'Services'
  | 'Other';

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
  'Catering & Food',
  'Bakery & Cakes',
  'Homestay',
  'Events & Decor',
  'Photography',
  'Gifts & Flowers',
  'Fashion & Tailoring',
  'Shop',
  'Services',
  'Other',
];

export interface LocalBusiness {
  id: string;
  name: string;
  city: BusinessCity;
  category: BusinessCategory;
  description: string;
  whatsapp: string;
  photoDataUrl?: string;
  featured?: boolean;
  status: 'approved' | 'pending' | 'rejected';
  createdAtMs: number;
  isAnchor?: boolean;
}

export interface CreateLocalBusinessInput {
  name: string;
  city: BusinessCity;
  category: BusinessCategory;
  description: string;
  whatsapp: string;
  photoDataUrl?: string;
}

export interface UpdateLocalBusinessInput {
  name?: string;
  city?: BusinessCity;
  category?: BusinessCategory;
  description?: string;
  whatsapp?: string;
  status?: 'approved' | 'pending' | 'rejected';
  featured?: boolean;
}

export const EDEN_ANCHOR_BUSINESSES: LocalBusiness[] = [
  {
    id: 'anchor-tribal-harvest',
    name: 'Tribal Harvest',
    city: 'Chümoukedima',
    category: 'Shop',
    description: 'Organic Nagaland hill produce, honey, spices, and farm-fresh goods.',
    whatsapp: '9862009008',
    featured: true,
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
  {
    id: 'anchor-dominion-events',
    name: 'Dominion Events',
    city: 'Dimapur',
    category: 'Events & Decor',
    description: 'Weddings, stage setups, lighting, and church/corporate event production.',
    whatsapp: '9862009008',
    featured: true,
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
  {
    id: 'anchor-first-pick',
    name: 'First Pick',
    city: 'Chümoukedima',
    category: 'Shop',
    description: 'Curated everyday essentials, gifts, and lifestyle finds for families.',
    whatsapp: '9862009008',
    featured: false,
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
  {
    id: 'anchor-feavi-creations',
    name: 'Feavi Creations',
    city: 'Kohima',
    category: 'Gifts & Flowers',
    description: 'Custom design, festive hampers, prints, and thoughtful handmade gifts.',
    whatsapp: '9862009008',
    featured: true,
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
  {
    id: 'anchor-hornbill-ai',
    name: 'Hornbill AI Studio',
    city: 'Chümoukedima',
    category: 'Services',
    description: 'Digital greeting cards, Sky Billboards, websites, and local AI tools.',
    whatsapp: '9862009008',
    featured: true,
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
];

function normalizeCategory(raw: unknown): BusinessCategory {
  const s = String(raw || 'Other');
  if (s === 'Bakery/Cakes') return 'Bakery & Cakes';
  if (s === 'Events') return 'Events & Decor';
  if (s === 'Restaurant') return 'Catering & Food';
  if (BUSINESS_CATEGORIES.includes(s as BusinessCategory)) {
    return s as BusinessCategory;
  }
  return 'Other';
}

export async function fetchLocalBusinesses(): Promise<LocalBusiness[]> {
  if (!isFirebaseConfigured) return [];
  try {
    const db = getFirestoreDb();
    const q = query(collection(db, 'local_businesses'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      const rawStatus = String(data.status || 'pending');
      const status: LocalBusiness['status'] =
        rawStatus === 'approved' || rawStatus === 'rejected' ? rawStatus : 'pending';
      return {
        id: d.id,
        name: String(data.name || ''),
        city: (data.city as BusinessCity) || 'Other',
        category: normalizeCategory(data.category),
        description: String(data.description || ''),
        whatsapp: String(data.whatsapp || ''),
        photoDataUrl: typeof data.photoDataUrl === 'string' ? data.photoDataUrl : undefined,
        featured: Boolean(data.featured),
        status,
        createdAtMs: ts ? ts.toMillis() : Date.now(),
      };
    });
  } catch {
    return [];
  }
}

export async function submitLocalBusiness(
  input: CreateLocalBusinessInput
): Promise<LocalBusiness> {
  const db = getFirestoreDb();
  const nowMs = Date.now();
  const cleanPhone = input.whatsapp.replace(/\D/g, '').slice(-10);
  if (cleanPhone.length !== 10) {
    throw new Error('Please enter a valid 10-digit WhatsApp number.');
  }

  const payload: Record<string, unknown> = {
    name: input.name.trim().slice(0, 80),
    city: input.city,
    category: input.category,
    description: input.description.trim().slice(0, 140),
    whatsapp: cleanPhone,
    status: 'pending',
    createdAt: Timestamp.fromMillis(nowMs),
  };

  if (input.photoDataUrl) {
    payload.photoDataUrl = input.photoDataUrl;
  }

  const ref = await addDoc(collection(db, 'local_businesses'), payload);
  const created: LocalBusiness = {
    id: ref.id,
    name: String(payload.name),
    city: input.city,
    category: input.category,
    description: String(payload.description),
    whatsapp: cleanPhone,
    photoDataUrl: input.photoDataUrl,
    featured: false,
    status: 'pending',
    createdAtMs: nowMs,
  };

  // Optional non-blocking Telegram alert hook (fails silently if unconfigured)
  fetch('/api/telegram-local-approval', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'notify_new',
      id: created.id,
      name: created.name,
      city: created.city,
      category: created.category,
      description: created.description,
    }),
  }).catch(() => {});

  return created;
}

export async function updateLocalBusiness(
  bizId: string,
  updates: UpdateLocalBusinessInput,
  adminPin: string
): Promise<void> {
  const db = getFirestoreDb();
  const payload: Record<string, string | boolean> = {
    adminPin,
  };
  if (updates.name !== undefined) payload.name = updates.name.trim().slice(0, 80);
  if (updates.city !== undefined) payload.city = updates.city;
  if (updates.category !== undefined) payload.category = updates.category;
  if (updates.description !== undefined) payload.description = updates.description.trim().slice(0, 140);
  if (updates.whatsapp !== undefined) {
    payload.whatsapp = updates.whatsapp.replace(/\D/g, '').slice(-10);
  }
  if (updates.status !== undefined) payload.status = updates.status;
  if (updates.featured !== undefined) payload.featured = Boolean(updates.featured);

  await updateDoc(doc(db, 'local_businesses', bizId), payload);
}

export async function approveLocalBusiness(bizId: string, adminPin: string): Promise<void> {
  await updateLocalBusiness(bizId, { status: 'approved' }, adminPin);
}

export async function deleteLocalBusiness(bizId: string): Promise<void> {
  const db = getFirestoreDb();
  await deleteDoc(doc(db, 'local_businesses', bizId));
}
