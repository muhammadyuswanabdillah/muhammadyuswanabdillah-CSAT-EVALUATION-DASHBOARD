import {
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged,
  type User,
} from 'firebase/auth';
import { auth } from './firebase';

export const SCOPES = [
  'https://www.googleapis.com/auth/drive',
  'https://www.googleapis.com/auth/drive.activity',
  'https://www.googleapis.com/auth/drive.activity.readonly',
  'https://www.googleapis.com/auth/drive.appdata',
  'https://www.googleapis.com/auth/drive.apps.readonly',
  'https://www.googleapis.com/auth/drive.file',
  'https://www.googleapis.com/auth/drive.install',
  'https://www.googleapis.com/auth/drive.meet.readonly',
  'https://www.googleapis.com/auth/drive.metadata',
  'https://www.googleapis.com/auth/drive.metadata.readonly',
  'https://www.googleapis.com/auth/drive.photos.readonly',
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.scripts',
];

const driveProvider = new GoogleAuthProvider();
SCOPES.forEach((scope) => driveProvider.addScope(scope));
driveProvider.setCustomParameters({
  prompt: 'select_account consent',
  include_granted_scopes: 'true',
});

const cloudProvider = new GoogleAuthProvider();
cloudProvider.setCustomParameters({
  prompt: 'select_account',
});

let isSigningIn = false;
let cachedAccessToken: string | null = null;

export function initAuth(
  onAuthSuccess?: (user: User, token: string) => void,
  onAuthFailure?: (user: User | null) => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      if (cachedAccessToken) {
        onAuthSuccess?.(user, cachedAccessToken);
      } else if (!isSigningIn) {
        cachedAccessToken = null;
        onAuthFailure?.(user);
      }
    } else {
      cachedAccessToken = null;
      onAuthFailure?.(null);
    }
  });
}

export function onCloudAuthChanged(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

async function verifyDriveScope(accessToken: string): Promise<boolean> {
  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(accessToken)}`
    );
    if (!res.ok) return true; // fallback to Drive API check if tokeninfo fails
    const info = (await res.json()) as { scope?: string };
    if (!info.scope) return true;
    const granted = info.scope.split(/\s+/);
    return (
      granted.includes('https://www.googleapis.com/auth/drive.file') ||
      granted.includes('https://www.googleapis.com/auth/drive')
    );
  } catch {
    return true;
  }
}

export async function cloudSignIn(): Promise<User | null> {
  isSigningIn = true;
  try {
    const result = await signInWithPopup(auth, cloudProvider);
    return result.user;
  } finally {
    isSigningIn = false;
  }
}

export async function googleSignIn(): Promise<{ user: User; accessToken: string } | null> {
  try {
    isSigningIn = true;
    const result = await signInWithPopup(auth, driveProvider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Gagal mendapatkan akses Google Drive dari proses login.');
    }

    const hasDriveScope = await verifyDriveScope(credential.accessToken);
    if (!hasDriveScope) {
      cachedAccessToken = null;
      await auth.signOut().catch(() => {});
      throw new Error(
        'Izin akses Google Drive belum dicentang pada layar login Google. Silakan masuk kembali dan centang izin Google Drive.'
      );
    }

    cachedAccessToken = credential.accessToken;
    return { user: result.user, accessToken: cachedAccessToken };
  } finally {
    isSigningIn = false;
  }
}

export function getAccessToken(): string | null {
  return cachedAccessToken;
}

export function clearCachedToken(): void {
  cachedAccessToken = null;
}

export async function logout(): Promise<void> {
  cachedAccessToken = null;
  await auth.signOut();
}
