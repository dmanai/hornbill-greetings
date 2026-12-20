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
  | 'Homestay'
  | 'Restaurant'
  | 'Bakery/Cakes'
  | 'Shop'
  | 'Services'
  | 'Events'
  | 'Other';

export interface LocalBusiness {
  id: string;
  name: string;
  city: BusinessCity;
  category: BusinessCategory;
  description: string;
  whatsapp: string;
  status: 'approved' | 'pending';
  createdAtMs: number;
  isAnchor?: boolean;
}

export interface CreateLocalBusinessInput {
  name: string;
  city: BusinessCity;
  category: BusinessCategory;
  description: string;
  whatsapp: string;
}

export const EDEN_ANCHOR_BUSINESSES: LocalBusiness[] = [
  {
    id: 'anchor-tribal-harvest',
    name: 'Tribal Harvest',
    city: 'Chümoukedima',
    category: 'Shop',
    description: 'Organic Nagaland hill produce, honey, spices, and farm-fresh goods.',
    whatsapp: '9862009008',
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
  {
    id: 'anchor-dominion-events',
    name: 'Dominion Events',
    city: 'Dimapur',
    category: 'Events',
    description: 'Weddings, stage setups, lighting, and church/corporate event production.',
    whatsapp: '9862009008',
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
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
  {
    id: 'anchor-feavi-creations',
    name: 'Feavi Creations',
    city: 'Kohima',
    category: 'Services',
    description: 'Custom design, festive hampers, prints, and thoughtful handmade gifts.',
    whatsapp: '9862009008',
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
    status: 'approved',
    createdAtMs: 0,
    isAnchor: true,
  },
];

export async function fetchLocalBusinesses(): Promise<LocalBusiness[]> {
  if (!isFirebaseConfigured) return [];
  try {
    const db = getFirestoreDb();
    const q = query(collection(db, 'local_businesses'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const ts = data.createdAt as Timestamp | undefined;
      return {
        id: d.id,
        name: String(data.name || ''),
        city: (data.city as BusinessCity) || 'Other',
        category: (data.category as BusinessCategory) || 'Other',
        description: String(data.description || ''),
        whatsapp: String(data.whatsapp || ''),
        status: data.status === 'approved' ? 'approved' : 'pending',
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

  const payload = {
    name: input.name.trim().slice(0, 80),
    city: input.city,
    category: input.category,
    description: input.description.trim().slice(0, 140),
    whatsapp: cleanPhone,
    status: 'pending' as const,
    createdAt: Timestamp.fromMillis(nowMs),
  };

  const ref = await addDoc(collection(db, 'local_businesses'), payload);
  return {
    id: ref.id,
    ...payload,
    createdAtMs: nowMs,
  };
}

export async function approveLocalBusiness(bizId: string, adminPin: string): Promise<void> {
  const db = getFirestoreDb();
  await updateDoc(doc(db, 'local_businesses', bizId), {
    status: 'approved',
    adminPin,
  });
}

export async function deleteLocalBusiness(bizId: string): Promise<void> {
  const db = getFirestoreDb();
  await deleteDoc(doc(db, 'local_businesses', bizId));
}
