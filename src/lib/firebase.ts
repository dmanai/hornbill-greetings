import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  Timestamp,
  type Firestore,
} from 'firebase/firestore';
import type {
  CreateGreetingInput,
  CustomThemeStyle,
  GreetingDocument,
  ThemeId,
  StudioMode,
} from '../types/greeting';

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  appId: import.meta.env.VITE_FIREBASE_APP_ID as string | undefined,
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId
);

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;

export function getFirestoreDb(): Firestore {
  if (!isFirebaseConfigured) {
    throw new Error(
      'Firebase is not configured. Please add VITE_FIREBASE_* keys to your .env file.'
    );
  }
  if (!appInstance) {
    appInstance = getApps().length ? getApps()[0] : initializeApp(firebaseConfig);
  }
  if (!dbInstance) {
    dbInstance = getFirestore(appInstance);
  }
  return dbInstance;
}

const getDb = getFirestoreDb;

const ALPHANUM = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

export function generateShortId(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += ALPHANUM[bytes[i] % ALPHANUM.length];
  }
  return out;
}

const FIFTEEN_DAYS_MS = 15 * 24 * 60 * 60 * 1000;

export async function createGreeting(input: CreateGreetingInput): Promise<GreetingDocument> {
  const db = getDb();
  const shortId = generateShortId(8);
  const nowMs = Date.now();
  const expiresAtMs = nowMs + FIFTEEN_DAYS_MS;

  const createdAt = Timestamp.fromMillis(nowMs);
  const expiresAt = Timestamp.fromMillis(expiresAtMs);

  const payload: Record<string, unknown> = {
    id: shortId,
    mode: input.mode,
    themeId: input.themeId,
    recipientName: input.recipientName.trim(),
    title: input.title.trim(),
    message: input.message.trim(),
    senderName: input.senderName.trim(),
    createdAt,
    expiresAt,
  };

  if (input.imageDataUrl) {
    payload.imageDataUrl = input.imageDataUrl;
  }
  if (input.customTheme) {
    payload.customTheme = {
      accentColor: input.customTheme.accentColor,
      bgTint: input.customTheme.bgTint,
      badgeText: input.customTheme.badgeText.trim().slice(0, 40),
    };
  }

  await setDoc(doc(db, 'greetings', shortId), payload);

  return {
    id: shortId,
    mode: input.mode,
    themeId: input.themeId,
    recipientName: input.recipientName.trim(),
    title: input.title.trim(),
    message: input.message.trim(),
    senderName: input.senderName.trim(),
    imageDataUrl: input.imageDataUrl,
    customTheme: input.customTheme,
    createdAtMs: nowMs,
    expiresAtMs,
  };
}

export type FetchGreetingResult =
  | { status: 'ok'; greeting: GreetingDocument }
  | { status: 'expired' }
  | { status: 'not_found' }
  | { status: 'error'; message: string };

export async function fetchGreetingById(id: string): Promise<FetchGreetingResult> {
  if (!id || !/^[A-Za-z0-9]{4,20}$/.test(id)) {
    return { status: 'not_found' };
  }

  try {
    const db = getDb();
    const snap = await getDoc(doc(db, 'greetings', id));
    if (!snap.exists()) {
      return { status: 'not_found' };
    }

    const data = snap.data();
    const expiresAt = data.expiresAt as Timestamp | undefined;
    const createdAt = data.createdAt as Timestamp | undefined;
    const expiresAtMs = expiresAt ? expiresAt.toMillis() : 0;
    const createdAtMs = createdAt ? createdAt.toMillis() : 0;

    if (!expiresAtMs || expiresAtMs <= Date.now()) {
      return { status: 'expired' };
    }

    const themeId = (data.themeId as ThemeId) || 'newyear';
    const mode = (data.mode as StudioMode) || 'quick';
    const rawCustom = data.customTheme as Partial<CustomThemeStyle> | undefined;
    const customTheme: CustomThemeStyle | undefined =
      rawCustom &&
      typeof rawCustom.accentColor === 'string' &&
      typeof rawCustom.bgTint === 'string' &&
      typeof rawCustom.badgeText === 'string'
        ? {
            accentColor: rawCustom.accentColor,
            bgTint: rawCustom.bgTint,
            badgeText: rawCustom.badgeText,
          }
        : undefined;

    return {
      status: 'ok',
      greeting: {
        id: snap.id,
        mode,
        themeId,
        recipientName: String(data.recipientName || ''),
        title: String(data.title || ''),
        message: String(data.message || ''),
        senderName: String(data.senderName || ''),
        imageDataUrl: typeof data.imageDataUrl === 'string' ? data.imageDataUrl : undefined,
        customTheme,
        createdAtMs,
        expiresAtMs,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to load greeting.';
    return { status: 'error', message };
  }
}
