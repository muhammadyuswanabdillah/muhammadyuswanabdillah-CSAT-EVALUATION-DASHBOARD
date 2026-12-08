import type {
  ClientContactOverride,
  TicketRow,
  TicketStatus,
  TicketActivityEntry,
  TicketEscalation,
  TicketOptOut,
  TicketRootCause,
  TemplateRatings,
  EmailTemplateSettings,
  ThemeSettings,
  PeriodSnapshot,
  QuickWaSnippet,
} from '../types/csat';
import { clearCachedToken } from './googleAuth';

export interface DriveFileItem {
  id: string;
  name: string;
  modifiedTime?: string;
  size?: string;
  webViewLink?: string;
  shared?: boolean;
  appProperties?: {
    app?: string;
    sourceName?: string;
    rowCount?: string;
    includesWorkspace?: string;
  };
}

export interface DrivePermission {
  id: string;
  type: 'user' | 'group' | 'domain' | 'anyone';
  role: 'owner' | 'organizer' | 'fileOrganizer' | 'writer' | 'commenter' | 'reader';
  emailAddress?: string;
  displayName?: string;
}

export interface DriveDatasetPayload {
  app: 'csat-l1dms';
  version: 2;
  savedAt: string;
  sourceName: string;
  rows: TicketRow[];
  workspace?: {
    statuses: Record<string, TicketStatus>;
    notes: Record<string, string>;
    sent: Record<string, string>;
    via: Record<string, string>;
    phones: Record<string, string>;
    names: Record<string, string>;
    template: string;
    tplR: TemplateRatings;
    tplFollowup?: string;
    tplReminder?: string;
    tplEmail?: EmailTemplateSettings;
    quickSnippets?: QuickWaSnippet[];
    theme: ThemeSettings;
    formUrl?: string;
    respUrl: string;
    target: number;
    slaHours?: number;
    slaRating1Hours?: number;
    slaWorkingHoursOnly?: boolean;
    slaHolidays?: string[];
    followUpDue?: Record<string, string>;
    periodSnapshots?: PeriodSnapshot[];
    clientContacts?: Record<string, ClientContactOverride>;
    assignees?: Record<string, string>;
    escalations?: Record<string, TicketEscalation>;
    optOuts?: Record<string, TicketOptOut>;
    rootCauses?: Record<string, TicketRootCause>;
    history?: Record<string, TicketActivityEntry[]>;
  };
}

const DRIVE_FILES_URL = 'https://www.googleapis.com/drive/v3/files';
const DRIVE_UPLOAD_URL = 'https://www.googleapis.com/upload/drive/v3/files';

export class DriveAuthError extends Error {
  constructor(message = 'Sesi Google Drive berakhir. Silakan masuk kembali dengan Google.') {
    super(message);
    this.name = 'DriveAuthError';
  }
}

async function driveFetch(url: string, token: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.headers || {}),
    },
  });
  if (res.status === 401) {
    clearCachedToken();
    throw new DriveAuthError();
  }
  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const json = await res.json();
      if (json?.error?.message) detail = json.error.message;
    } catch {
      // ignore
    }
    if (res.status === 403 && /insufficient|scope/i.test(detail)) {
      clearCachedToken();
      throw new DriveAuthError(
        'Izin akses Google Drive belum dicentang saat login. Silakan klik "Sign in with Google" lagi dan centang izin Google Drive.'
      );
    }
    throw new Error(detail);
  }
  return res;
}

const FILE_FIELDS = 'id,name,modifiedTime,size,webViewLink,shared,appProperties';

export async function listDriveDatasets(token: string): Promise<DriveFileItem[]> {
  const q = "trashed = false and mimeType = 'application/json'";
  const fields = `files(${FILE_FIELDS})`;
  const url = `${DRIVE_FILES_URL}?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(
    fields
  )}&orderBy=modifiedTime desc&pageSize=50`;

  const res = await driveFetch(url, token);
  const data = (await res.json()) as { files?: DriveFileItem[] };
  return (data.files || []).filter(
    (f) => !f.appProperties?.app || f.appProperties.app === 'csat-l1dms'
  );
}

export async function getDriveFileMeta(token: string, fileId: string): Promise<DriveFileItem> {
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?fields=${encodeURIComponent(FILE_FIELDS)}`;
  const res = await driveFetch(url, token);
  return (await res.json()) as DriveFileItem;
}

function buildMultipartBody(
  metadata: Record<string, unknown>,
  jsonContent: string
): { body: Blob; boundary: string } {
  const boundary = 'csat_drive_' + Math.random().toString(36).slice(2);
  const parts = [
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
    JSON.stringify(metadata),
    `\r\n--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n`,
    jsonContent,
    `\r\n--${boundary}--`,
  ];
  return {
    body: new Blob(parts, { type: `multipart/related; boundary=${boundary}` }),
    boundary,
  };
}

export async function createDriveDataset(
  token: string,
  fileName: string,
  payload: DriveDatasetPayload
): Promise<DriveFileItem> {
  const metadata = {
    name: fileName.endsWith('.json') ? fileName : `${fileName}.json`,
    mimeType: 'application/json',
    description: `Data Evaluasi CSAT L1 DMS (${payload.rows.length} baris)`,
    appProperties: {
      app: 'csat-l1dms',
      sourceName: payload.sourceName.slice(0, 100),
      rowCount: String(payload.rows.length),
      includesWorkspace: payload.workspace ? '1' : '0',
    },
  };
  const { body, boundary } = buildMultipartBody(metadata, JSON.stringify(payload));
  const url = `${DRIVE_UPLOAD_URL}?uploadType=multipart&fields=${encodeURIComponent(FILE_FIELDS)}`;
  const res = await driveFetch(url, token, {
    method: 'POST',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  return (await res.json()) as DriveFileItem;
}

export async function updateDriveDataset(
  token: string,
  fileId: string,
  fileName: string,
  payload: DriveDatasetPayload
): Promise<DriveFileItem> {
  const metadata = {
    name: fileName.endsWith('.json') ? fileName : `${fileName}.json`,
    description: `Data Evaluasi CSAT L1 DMS (${payload.rows.length} baris)`,
    appProperties: {
      app: 'csat-l1dms',
      sourceName: payload.sourceName.slice(0, 100),
      rowCount: String(payload.rows.length),
      includesWorkspace: payload.workspace ? '1' : '0',
    },
  };
  const { body, boundary } = buildMultipartBody(metadata, JSON.stringify(payload));
  const url = `${DRIVE_UPLOAD_URL}/${encodeURIComponent(
    fileId
  )}?uploadType=multipart&fields=${encodeURIComponent(FILE_FIELDS)}`;
  const res = await driveFetch(url, token, {
    method: 'PATCH',
    headers: {
      'Content-Type': `multipart/related; boundary=${boundary}`,
    },
    body,
  });
  return (await res.json()) as DriveFileItem;
}

export async function downloadDriveDataset(
  token: string,
  fileId: string
): Promise<DriveDatasetPayload> {
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}?alt=media`;
  const res = await driveFetch(url, token);
  const parsed = (await res.json()) as DriveDatasetPayload;
  if (!parsed || parsed.app !== 'csat-l1dms' || !Array.isArray(parsed.rows)) {
    throw new Error('Format file Google Drive tidak sesuai untuk dashboard ini.');
  }
  return parsed;
}

export async function deleteDriveDataset(token: string, fileId: string): Promise<void> {
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}`;
  await driveFetch(url, token, { method: 'DELETE' });
}

export async function listDrivePermissions(
  token: string,
  fileId: string
): Promise<DrivePermission[]> {
  const fields = 'permissions(id,type,role,emailAddress,displayName)';
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(fileId)}/permissions?fields=${encodeURIComponent(fields)}`;
  const res = await driveFetch(url, token);
  const data = (await res.json()) as { permissions?: DrivePermission[] };
  return data.permissions || [];
}

export async function shareDriveFileWithEmail(
  token: string,
  fileId: string,
  email: string,
  role: 'reader' | 'writer' = 'reader'
): Promise<DrivePermission> {
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(
    fileId
  )}/permissions?sendNotificationEmail=true&fields=${encodeURIComponent(
    'id,type,role,emailAddress,displayName'
  )}`;
  const res = await driveFetch(url, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'user',
      role,
      emailAddress: email.trim(),
    }),
  });
  return (await res.json()) as DrivePermission;
}

export async function enableDriveLinkSharing(
  token: string,
  fileId: string,
  role: 'reader' | 'writer' = 'reader'
): Promise<DrivePermission> {
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(
    fileId
  )}/permissions?fields=${encodeURIComponent('id,type,role,emailAddress,displayName')}`;
  const res = await driveFetch(url, token, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      type: 'anyone',
      role,
    }),
  });
  return (await res.json()) as DrivePermission;
}

export async function revokeDrivePermission(
  token: string,
  fileId: string,
  permissionId: string
): Promise<void> {
  const url = `${DRIVE_FILES_URL}/${encodeURIComponent(
    fileId
  )}/permissions/${encodeURIComponent(permissionId)}`;
  await driveFetch(url, token, { method: 'DELETE' });
}
