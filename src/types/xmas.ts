export type XmasMode = 'tree' | 'nativity' | 'photoFirework';

export interface XmasPoint3D {
  x: number;
  y: number;
  z: number;
}

export interface XmasSpaceDocument {
  id: string;
  mode: XmasMode;
  ownerName: string;
  photoDataUrl?: string;
  createdAtMs: number;
  unlockAtMs: number;
}

export interface CreateXmasSpaceInput {
  mode: XmasMode;
  ownerName: string;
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
