export type XmasMode = 'tree' | 'nativity';

export type OccasionId =
  | 'christmas'
  | 'new_year'
  | 'birthday'
  | 'republic_day'
  | 'independence_day'
  | 'nagaland_statehood_day'
  | 'eid'
  | 'good_friday'
  | 'easter_sunday'
  | 'fathers_day'
  | 'mothers_day'
  | 'friendship_day'
  | 'childrens_day';

export interface XmasPoint3D {
  x: number;
  y: number;
  z: number;
}

export interface XmasSpaceDocument {
  id: string;
  mode: XmasMode;
  ownerName: string;
  recipientName?: string;
  giftMessage?: string;
  prayerPoints?: string;
  durationHours?: number;
  occasion: OccasionId;
  photoDataUrl?: string;
  createdAtMs: number;
  unlockAtMs: number;
  expiresAtMs?: number;
}

export interface CreateXmasSpaceInput {
  mode: XmasMode;
  ownerName: string;
  recipientName?: string;
  giftMessage?: string;
  prayerPoints?: string;
  durationHours?: number;
  occasion?: OccasionId;
  photoDataUrl?: string;
}

export interface XmasWishDocument {
  id: string;
  sender: string;
  anonymous: boolean;
  charmId: string;
  message: string;
  yNorm: number;
  angle: number;
  pos3D: XmasPoint3D;
  createdAtMs: number;
  expiresAtMs?: number;
}

export interface CreateXmasWishInput {
  sender: string;
  anonymous: boolean;
  charmId: string;
  message: string;
  yNorm: number;
  angle: number;
  pos3D: XmasPoint3D;
}

export const XMAS_TREE_UNLOCK_AT_MS = new Date('2026-12-25T00:00:00+05:30').getTime();
export const XMAS_EXPIRY_MS = 72 * 60 * 60 * 1000; // Default 72 hours auto-delete
