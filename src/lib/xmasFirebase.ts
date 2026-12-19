import {
  addDoc,
  collection,
  doc,
  getDoc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { generateShortId, getFirestoreDb, isFirebaseConfigured } from './firebase';
import {
  XMAS_EXPIRY_MS,
  XMAS_TREE_UNLOCK_AT_MS,
  type CreateXmasSpaceInput,
  type CreateXmasWishInput,
  type OccasionId,
  type XmasMode,
  type XmasSpaceDocument,
  type XmasWishDocument,
} from '../types/xmas';

export { isFirebaseConfigured };

const VALID_OCCASIONS: ReadonlySet<string> = new Set([
  'christmas',
  'new_year',
  'birthday',
  'republic_day',
  'independence_day',
  'nagaland_statehood_day',
  'eid',
  'good_friday',
  'easter_sunday',
  'fathers_day',
  'mothers_day',
  'friendship_day',
  'childrens_day',
]);

function normalizeOccasion(raw: unknown): OccasionId {
  const s = String(raw || 'christmas');
  return VALID_OCCASIONS.has(s) ? (s as OccasionId) : 'christmas';
}

export async function createXmasSpace(input: CreateXmasSpaceInput): Promise<XmasSpaceDocument> {
  const db = getFirestoreDb();
  const shortId = generateShortId(8);
  const nowMs = Date.now();
  const unlockAtMs = input.mode === 'tree' ? XMAS_TREE_UNLOCK_AT_MS : nowMs;
  const expiresAtMs = nowMs + XMAS_EXPIRY_MS;
  const occasion: OccasionId = input.occasion ?? 'christmas';

  const trimmedRecipient = input.recipientName?.trim().slice(0, 80);
  const trimmedGiftMessage = input.giftMessage?.trim().slice(0, 240);
  const payload: Record<string, unknown> = {
    mode: input.mode,
    ownerName: input.ownerName.trim().slice(0, 80) || 'Friend',
    occasion,
    photoDataUrl: input.photoDataUrl ?? null,
    createdAt: Timestamp.fromMillis(nowMs),
    unlockAt: Timestamp.fromMillis(unlockAtMs),
    expiresAt: Timestamp.fromMillis(expiresAtMs),
  };

  if (trimmedRecipient) {
    payload.recipientName = trimmedRecipient;
  }
  if (trimmedGiftMessage) {
    payload.giftMessage = trimmedGiftMessage;
  }

  await setDoc(doc(db, 'xmas_spaces', shortId), payload);

  return {
    id: shortId,
    mode: input.mode,
    ownerName: String(payload.ownerName),
    recipientName: trimmedRecipient,
    giftMessage: trimmedGiftMessage,
    occasion,
    photoDataUrl: input.photoDataUrl,
    createdAtMs: nowMs,
    unlockAtMs,
    expiresAtMs,
  };
}

export type FetchXmasSpaceResult =
  | { status: 'ok'; space: XmasSpaceDocument }
  | { status: 'expired' }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

export async function fetchXmasSpace(spaceId: string): Promise<FetchXmasSpaceResult> {
  if (!spaceId || !/^[A-Za-z0-9_-]{4,24}$/.test(spaceId)) {
    return { status: 'not_found' };
  }

  try {
    const db = getFirestoreDb();
    const snap = await getDoc(doc(db, 'xmas_spaces', spaceId));
    if (!snap.exists()) {
      return { status: 'not_found' };
    }

    const data = snap.data();
    const rawMode = String(data.mode || 'tree');
    const mode: XmasMode = rawMode === 'nativity' ? 'nativity' : 'tree';
    const createdAt = data.createdAt as Timestamp | undefined;
    const unlockAt = data.unlockAt as Timestamp | undefined;
    const expiresAt = data.expiresAt as Timestamp | undefined;
    const createdAtMs = createdAt ? createdAt.toMillis() : Date.now();
    const expiresAtMs = expiresAt ? expiresAt.toMillis() : undefined;

    if (expiresAtMs && expiresAtMs <= Date.now()) {
      return { status: 'expired' };
    }

    return {
      status: 'ok',
      space: {
        id: snap.id,
        mode,
        ownerName: String(data.ownerName || 'Friend'),
        recipientName:
          typeof data.recipientName === 'string' && data.recipientName.trim()
            ? data.recipientName.trim()
            : undefined,
        giftMessage:
          typeof data.giftMessage === 'string' && data.giftMessage.trim()
            ? data.giftMessage.trim()
            : undefined,
        occasion: normalizeOccasion(data.occasion),
        photoDataUrl: typeof data.photoDataUrl === 'string' ? data.photoDataUrl : undefined,
        createdAtMs,
        unlockAtMs: unlockAt ? unlockAt.toMillis() : XMAS_TREE_UNLOCK_AT_MS,
        expiresAtMs,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load 4D greeting.';
    return { status: 'error', message };
  }
}

export async function addXmasWish(
  spaceId: string,
  input: CreateXmasWishInput
): Promise<XmasWishDocument> {
  const db = getFirestoreDb();
  const nowMs = Date.now();
  const sender = input.anonymous ? 'Anonymous' : input.sender.trim() || 'Friend';
  const message = input.message.trim().slice(0, 240);

  const expiresAtMs = nowMs + XMAS_EXPIRY_MS;
  const payload = {
    sender: sender.slice(0, 60),
    anonymous: Boolean(input.anonymous),
    charmId: input.charmId.slice(0, 40),
    message,
    yNorm: Number(input.yNorm),
    angle: Number(input.angle),
    pos3D: {
      x: Number(input.pos3D.x),
      y: Number(input.pos3D.y),
      z: Number(input.pos3D.z),
    },
    createdAt: Timestamp.fromMillis(nowMs),
    expiresAt: Timestamp.fromMillis(expiresAtMs),
  };

  const ref = await addDoc(collection(db, 'xmas_spaces', spaceId, 'wishes'), payload);

  return {
    id: ref.id,
    ...payload,
    createdAtMs: nowMs,
    expiresAtMs,
  };
}

export function subscribeXmasWishes(
  spaceId: string,
  onUpdate: (wishes: XmasWishDocument[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const db = getFirestoreDb();
  const q = query(
    collection(db, 'xmas_spaces', spaceId, 'wishes'),
    orderBy('createdAt', 'asc')
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: XmasWishDocument[] = snapshot.docs.map((d) => {
        const data = d.data();
        const createdAt = data.createdAt as Timestamp | undefined;
        const rawPos = (data.pos3D || {}) as Record<string, unknown>;
        return {
          id: d.id,
          sender: String(data.sender || 'Friend'),
          anonymous: Boolean(data.anonymous),
          charmId: String(data.charmId || 'star'),
          message: String(data.message || ''),
          yNorm: typeof data.yNorm === 'number' ? data.yNorm : 0.5,
          angle: typeof data.angle === 'number' ? data.angle : 0,
          pos3D: {
            x: typeof rawPos.x === 'number' ? rawPos.x : 0,
            y: typeof rawPos.y === 'number' ? rawPos.y : 0,
            z: typeof rawPos.z === 'number' ? rawPos.z : 0,
          },
          createdAtMs: createdAt ? createdAt.toMillis() : Date.now(),
        };
      });
      onUpdate(list);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}
