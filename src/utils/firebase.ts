import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  type Firestore,
} from 'firebase/firestore';
import { getFirestore as getFirestoreLite } from 'firebase/firestore/lite';
import firebaseConfig from '../../firebase-applet-config.json';

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

function createFirestoreDb(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        experimentalForceLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreDb();
export const dbLite = getFirestoreLite(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const CLOUD_QUOTA_PAUSE_KEY = 'csat_cloud_write_paused_pt_day_v1';

export function getPacificDayKey(date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Los_Angeles',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function isQuotaExhaustedError(error: unknown): boolean {
  const raw = error instanceof Error ? error.message : String(error ?? '');
  let msg = raw;
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      msg = parsed.error;
    }
  } catch {
    // not JSON
  }
  return /resource-exhausted|Quota exceeded|Quota limit exceeded/i.test(msg);
}

export function isCloudWriteQuotaPausedToday(): boolean {
  try {
    const savedDay = localStorage.getItem(CLOUD_QUOTA_PAUSE_KEY);
    if (!savedDay) return false;
    const todayPt = getPacificDayKey();
    if (savedDay === todayPt) return true;
    localStorage.removeItem(CLOUD_QUOTA_PAUSE_KEY);
    return false;
  } catch {
    return false;
  }
}

export function markCloudWriteQuotaPausedToday(): void {
  try {
    localStorage.setItem(CLOUD_QUOTA_PAUSE_KEY, getPacificDayKey());
  } catch {
    // ignore storage errors
  }
}

export function clearCloudWriteQuotaPausedToday(): void {
  try {
    localStorage.removeItem(CLOUD_QUOTA_PAUSE_KEY);
  } catch {
    // ignore storage errors
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function buildFirestoreErrorInfo(
  error: unknown,
  operationType: OperationType,
  path: string | null
): FirestoreErrorInfo {
  return {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo = buildFirestoreErrorInfo(error, operationType, path);
  const serialized = JSON.stringify(errInfo);
  if (isQuotaExhaustedError(error)) {
    markCloudWriteQuotaPausedToday();
    console.warn('Firestore quota pause active: ', serialized);
  } else {
    console.error('Firestore Error: ', serialized);
  }
  throw new Error(serialized);
}

export function formatCloudError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  let msg = raw;
  try {
    const parsed = JSON.parse(raw) as Partial<FirestoreErrorInfo>;
    if (parsed && typeof parsed.error === 'string') {
      msg = parsed.error;
    }
  } catch {
    // not JSON
  }

  if (/Quota exceeded for quota metric 'Free daily read units per project/i.test(msg)) {
    const upgradeUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/databases/${firebaseConfig.firestoreDatabaseId}/data?openUpgradeDialog=true`;
    return `Kuota baca harian gratis Firestore tercapai dan akan direset besok. Cek detail database di: ${upgradeUrl}`;
  }
  if (/resource-exhausted|Quota exceeded|Quota limit exceeded/i.test(msg)) {
    return 'Kuota tulis harian gratis Firestore tercapai (reset otomatis setiap hari pukul 00:00 PST / 15:00 WIB). Perubahan tetap tersimpan aman di browser dan bisa dibagikan via Google Drive.';
  }
  if (/Missing or insufficient permissions|permission-denied/i.test(msg)) {
    return 'Akses ditolak Firestore (pastikan akun Google terverifikasi, ID ruang kerja & kode gabung benar, atau Anda masih terdaftar sebagai anggota).';
  }
  if (/the client is offline|unavailable|network/i.test(msg)) {
    return 'Koneksi ke server cloud sedang terputus. Perubahan akan disinkronkan saat koneksi kembali stabil.';
  }
  return msg;
}

async function testConnection(): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    if (typeof window !== 'undefined') {
      window.addEventListener(
        'online',
        () => {
          void testConnection();
        },
        { once: true }
      );
    }
    return;
  }

  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      const hasValidConfig =
        Boolean(firebaseConfig?.projectId) &&
        firebaseConfig.projectId !== 'remixed-project-id' &&
        Boolean(firebaseConfig?.apiKey) &&
        Boolean(firebaseConfig?.firestoreDatabaseId);
      if (!hasValidConfig) {
        console.error('Please check your Firebase configuration.');
      } else {
        console.warn(
          'Firestore real-time stream unreachable right now (network/proxy restriction); retrying automatically when online.'
        );
      }
    }
  }
}

void testConnection();
