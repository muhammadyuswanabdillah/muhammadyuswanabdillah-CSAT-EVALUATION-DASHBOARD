import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  Timestamp,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  deleteDoc as deleteDocLite,
  doc as docLite,
  serverTimestamp as serverTimestampLite,
  setDoc as setDocLite,
  updateDoc as updateDocLite,
  writeBatch as writeBatchLite,
} from 'firebase/firestore/lite';
import type { User } from 'firebase/auth';
import {
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_FOLLOWUP_TEMPLATE,
  DEFAULT_REMINDER_TEMPLATE,
  DEFAULT_SOURCE,
  DEFAULT_TEMPLATE,
  FORM_URL,
  RESP_DEFAULT_URL,
  normalizeFormUrl,
  normalizeRespSheetUrl,
} from '../data/defaults';
import type {
  ClientContactOverride,
  QuickWaSnippet,
  RootCauseCategory,
  RootCauseInternalStatus,
  TabKey,
  TeamWorkspaceMeta,
  TicketActivityEntry,
  TicketCollabState,
  TicketEscalation,
  TicketOptOut,
  TicketRootCause,
  TicketRow,
  TicketStatus,
  UserWorkspaceBookmark,
  WorkspaceMemberPresence,
  WorkspaceRole,
} from '../types/csat';
import {
  db,
  dbLite,
  handleFirestoreError,
  isCloudWriteQuotaPausedToday,
  OperationType,
} from './firebase';

function assertWriteAllowed(operationType: OperationType, path: string): void {
  if (isCloudWriteQuotaPausedToday()) {
    handleFirestoreError(
      new Error('FirebaseError: [code=resource-exhausted]: Quota limit exceeded.'),
      operationType,
      path
    );
  }
}

export const CHUNK_SIZE = 150;
export const WORKSPACE_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;
export const JOIN_CODE_REGEX = /^[a-zA-Z0-9_-]{4,32}$/;

const clampStr = (val: unknown, max: number, fallback = ''): string => {
  const s = String(val == null ? '' : val).trim();
  if (!s) return fallback;
  return s.length > max ? s.slice(0, max) : s;
};

export function sanitizeDisplayName(user: User): string {
  const raw = user.displayName || (user.email ? user.email.split('@')[0] : '') || 'Anggota Tim';
  return clampStr(raw, 80, 'Anggota Tim');
}

export function slugifyWorkspaceId(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  const rand = Math.random().toString(36).slice(2, 6);
  const candidate = base.length >= 3 ? `${base}-${rand}` : `tim-csat-${rand}`;
  return candidate.slice(0, 64);
}

export function generateJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'DMS';
  for (let i = 0; i < 5; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function encodeTicketDocId(ticketNo: string): string {
  const clean = String(ticketNo || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 96);
  let hash = 2166136261;
  for (let i = 0; i < ticketNo.length; i++) {
    hash ^= ticketNo.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const suffix = (hash >>> 0).toString(36);
  return `${clean || 'ticket'}_${suffix}`.slice(0, 128);
}

function toDateOrNull(v: unknown): Date | null {
  if (v instanceof Timestamp) return v.toDate();
  if (v && typeof (v as { toDate?: () => Date }).toDate === 'function') {
    return (v as { toDate: () => Date }).toDate();
  }
  return null;
}

function sanitizeTicketRows(rows: TicketRow[]): TicketRow[] {
  return rows.map((row) => {
    const clean: Record<string, string> = {};
    Object.keys(row).forEach((k) => {
      const val = row[k];
      if (val !== undefined && val !== null) {
        clean[k] = String(val);
      }
    });
    return clean as TicketRow;
  });
}

function sanitizeHistory(entries: TicketActivityEntry[]): TicketActivityEntry[] {
  return entries.slice(0, 30).map((e) => ({
    id: clampStr(e.id, 64, `${Date.now()}`),
    at: clampStr(e.at, 32, ''),
    type: e.type,
    detail: clampStr(e.detail, 400, ''),
    ...(e.actorName ? { actorName: clampStr(e.actorName, 80) } : {}),
  }));
}

export function sanitizeSlaHolidays(list?: string[]): string[] {
  if (!Array.isArray(list)) return [];
  const unique = new Set<string>();
  list.forEach((d) => {
    const clean = String(d || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
      unique.add(clean);
    }
  });
  return Array.from(unique).sort().slice(0, 100);
}

export function sanitizeClientContacts(
  contacts?: Record<string, ClientContactOverride>
): Record<string, ClientContactOverride> {
  if (!contacts || typeof contacts !== 'object') return {};
  const out: Record<string, ClientContactOverride> = {};
  const entries = Object.entries(contacts).slice(0, 500);
  entries.forEach(([rawKey, val]) => {
    const key = clampStr(rawKey, 64).toUpperCase();
    if (!key || !val || typeof val !== 'object') return;
    const cleaned: ClientContactOverride = {};
    if (val.name) cleaned.name = clampStr(val.name, 120);
    if (val.phone) cleaned.phone = clampStr(val.phone, 32);
    if (val.clientName) cleaned.clientName = clampStr(val.clientName, 160);
    if (val.updatedAt) cleaned.updatedAt = clampStr(val.updatedAt, 40);
    if (Object.keys(cleaned).length > 0) {
      out[key] = cleaned;
    }
  });
  return out;
}

export function sanitizeQuickSnippets(list?: QuickWaSnippet[]): QuickWaSnippet[] {
  if (!Array.isArray(list)) return [];
  const seenIds = new Set<string>();
  const out: QuickWaSnippet[] = [];
  list.slice(0, 30).forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const label = clampStr(item.label, 60);
    const text = clampStr(item.text, 2000);
    if (!label || !text) return;
    let id = clampStr(item.id, 40) || `snip_${idx + 1}`;
    if (seenIds.has(id)) {
      id = `${id.slice(0, 34)}_${idx + 1}`;
    }
    seenIds.add(id);
    out.push({ id, label, text });
  });
  return out;
}

function sanitizeEscalationForFirestore(
  esc: TicketEscalation | null | undefined,
  fallbackActor: string
): TicketEscalation | null {
  if (!esc) return null;
  const level = esc.level === 'Supervisor' ? 'Supervisor' : 'L2 DMS';
  const out: TicketEscalation = {
    level,
    reason: clampStr(esc.reason, 2000, ''),
    escalatedAt: clampStr(esc.escalatedAt, 40, ''),
    escalatedBy: clampStr(esc.escalatedBy || fallbackActor, 80, ''),
    resolved: Boolean(esc.resolved),
  };
  if (esc.l2Ticket && String(esc.l2Ticket).trim()) {
    out.l2Ticket = clampStr(esc.l2Ticket, 80);
  }
  if (esc.resolvedAt && String(esc.resolvedAt).trim()) {
    out.resolvedAt = clampStr(esc.resolvedAt, 40);
  }
  return out;
}

function sanitizeOptOutForFirestore(
  opt: TicketOptOut | null | undefined,
  fallbackActor: string
): TicketOptOut | null {
  if (!opt) return null;
  return {
    reason: clampStr(opt.reason, 500, ''),
    markedAt: clampStr(opt.markedAt, 40, ''),
    markedBy: clampStr(opt.markedBy || fallbackActor, 80, ''),
  };
}

function sanitizeRootCauseForFirestore(
  rc: TicketRootCause | null | undefined,
  fallbackActor: string
): TicketRootCause | null {
  if (!rc || !String(rc.category || '').trim()) return null;
  const validStatuses: RootCauseInternalStatus[] = ['Terbuka', 'Dalam Perbaikan', 'Selesai'];
  const internalStatus: RootCauseInternalStatus = validStatuses.includes(rc.internalStatus)
    ? rc.internalStatus
    : 'Terbuka';
  return {
    category: clampStr(rc.category, 80, 'Lainnya') as RootCauseCategory,
    actionPlan: clampStr(rc.actionPlan, 2000, ''),
    internalStatus,
    updatedAt: clampStr(rc.updatedAt, 40, ''),
    updatedBy: clampStr(rc.updatedBy || fallbackActor, 80, ''),
  };
}

export async function ensureUserProfile(
  user: User,
  activeWorkspaceId?: string
): Promise<string> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  const liteRef = docLite(dbLite, 'users', user.uid);
  const displayName = sanitizeDisplayName(user);
  const email = clampStr(user.email || `${user.uid}@user.local`, 160);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      const initialWs =
        activeWorkspaceId && WORKSPACE_ID_REGEX.test(activeWorkspaceId) ? activeWorkspaceId : '';
      assertWriteAllowed(OperationType.WRITE, path);
      await setDocLite(liteRef, {
        uid: user.uid,
        email,
        displayName,
        activeWorkspaceId: initialWs,
        createdAt: serverTimestampLite(),
        updatedAt: serverTimestampLite(),
      });
      return initialWs;
    }

    const data = snap.data() as {
      email?: string;
      displayName?: string;
      activeWorkspaceId?: string;
    };
    const nextWs =
      activeWorkspaceId !== undefined
        ? activeWorkspaceId && WORKSPACE_ID_REGEX.test(activeWorkspaceId)
          ? activeWorkspaceId
          : ''
        : typeof data.activeWorkspaceId === 'string'
          ? data.activeWorkspaceId
          : '';

    const prevWs = typeof data.activeWorkspaceId === 'string' ? data.activeWorkspaceId : '';
    if (data.email === email && data.displayName === displayName && prevWs === nextWs) {
      return nextWs;
    }

    assertWriteAllowed(OperationType.WRITE, path);
    await updateDocLite(liteRef, {
      email,
      displayName,
      activeWorkspaceId: nextWs,
      updatedAt: serverTimestampLite(),
    });
    return nextWs;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserBookmarks(
  uid: string,
  onChange: (items: UserWorkspaceBookmark[]) => void,
  onError: (error: unknown) => void
): Unsubscribe {
  const path = `users/${uid}/workspaces`;
  const q = query(collection(db, 'users', uid, 'workspaces'), where('uid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: UserWorkspaceBookmark[] = snap.docs.map((d) => {
        const data = d.data() as Partial<UserWorkspaceBookmark>;
        return {
          uid: String(data.uid || uid),
          workspaceId: String(data.workspaceId || d.id),
          workspaceName: String(data.workspaceName || d.id),
          role: data.role === 'leader' ? 'leader' : 'pic',
        };
      });
      onChange(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped);
      }
    }
  );
}

export interface CreateWorkspaceInput {
  user: User;
  workspaceId: string;
  name: string;
  joinCode: string;
  sourceName: string;
  rows: TicketRow[];
  target: number;
  fuDaysThreshold: number;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly?: boolean;
  slaHolidays?: string[];
  clientContacts?: Record<string, ClientContactOverride>;
  template: string;
  tplLow: string;
  tplMid: string;
  tplFollowup: string;
  tplReminder?: string;
  tplEmailSubject: string;
  tplEmailBody: string;
  quickSnippets?: QuickWaSnippet[];
  formUrl?: string;
  respUrl: string;
  statuses: Record<string, TicketStatus>;
  notes: Record<string, string>;
  sent: Record<string, string>;
  via: Record<string, string>;
  phones: Record<string, string>;
  names: Record<string, string>;
  assignees?: Record<string, string>;
  followUpDue?: Record<string, string>;
  escalations?: Record<string, TicketEscalation>;
  optOuts?: Record<string, TicketOptOut>;
  rootCauses?: Record<string, TicketRootCause>;
  history: Record<string, TicketActivityEntry[]>;
  carryLocalData: boolean;
}

export async function createTeamWorkspace(input: CreateWorkspaceInput): Promise<void> {
  const workspaceId = input.workspaceId.trim();
  const joinCode = input.joinCode.trim();
  const name = clampStr(input.name, 80);
  if (!WORKSPACE_ID_REGEX.test(workspaceId)) {
    throw new Error('ID Ruang Kerja harus 3–64 karakter (huruf, angka, - atau _).');
  }
  if (!JOIN_CODE_REGEX.test(joinCode)) {
    throw new Error('Kode Gabung harus 4–32 karakter (huruf, angka, - atau _).');
  }
  if (name.length < 2) {
    throw new Error('Nama ruang kerja minimal 2 karakter.');
  }

  assertWriteAllowed(OperationType.CREATE, `workspaces/${workspaceId}`);

  const displayName = sanitizeDisplayName(input.user);
  const rowsToUpload = input.carryLocalData ? sanitizeTicketRows(input.rows) : [];
  const chunkCount = rowsToUpload.length ? Math.ceil(rowsToUpload.length / CHUNK_SIZE) : 0;
  const datasetVersion = rowsToUpload.length ? 1 : 0;

  const wsRef = docLite(dbLite, 'workspaces', workspaceId);
  const memberRef = docLite(dbLite, 'workspaces', workspaceId, 'members', input.user.uid);
  const bookmarkRef = docLite(dbLite, 'users', input.user.uid, 'workspaces', workspaceId);
  const profileReadRef = doc(db, 'users', input.user.uid);
  const profileLiteRef = docLite(dbLite, 'users', input.user.uid);

  const batch = writeBatchLite(dbLite);
  batch.set(wsRef, {
    id: workspaceId,
    name,
    ownerId: input.user.uid,
    ownerName: displayName,
    joinCode,
    sourceName: clampStr(input.sourceName || DEFAULT_SOURCE, 160, DEFAULT_SOURCE),
    rowCount: Math.min(50000, rowsToUpload.length),
    chunkCount: Math.min(500, chunkCount),
    datasetVersion,
    target: Math.min(5, Math.max(1, input.target || 4)),
    fuDaysThreshold: Math.min(30, Math.max(1, input.fuDaysThreshold || 2)),
    slaHoursThreshold: Math.min(168, Math.max(1, input.slaHoursThreshold || 24)),
    ...(input.slaRating1Hours !== undefined
      ? { slaRating1Hours: Math.min(168, Math.max(1, input.slaRating1Hours)) }
      : {}),
    slaWorkingHoursOnly: input.slaWorkingHoursOnly !== false,
    slaHolidays: sanitizeSlaHolidays(input.slaHolidays),
    clientContacts: input.carryLocalData ? sanitizeClientContacts(input.clientContacts) : {},
    template: clampStr(input.template || DEFAULT_TEMPLATE, 10000),
    tplLow: clampStr(input.tplLow, 10000, ''),
    tplMid: clampStr(input.tplMid, 10000, ''),
    tplFollowup: clampStr(input.tplFollowup || DEFAULT_FOLLOWUP_TEMPLATE, 10000),
    tplReminder: clampStr(input.tplReminder || DEFAULT_REMINDER_TEMPLATE, 10000),
    tplEmailSubject: clampStr(input.tplEmailSubject || DEFAULT_EMAIL_SUBJECT, 500),
    tplEmailBody: clampStr(input.tplEmailBody || DEFAULT_EMAIL_BODY, 10000),
    ...(input.quickSnippets !== undefined
      ? { quickSnippets: sanitizeQuickSnippets(input.quickSnippets) }
      : {}),
    formUrl: clampStr(normalizeFormUrl(input.formUrl || FORM_URL), 1000),
    respUrl: clampStr(normalizeRespSheetUrl(input.respUrl || RESP_DEFAULT_URL), 1000),
    createdAt: serverTimestampLite(),
    updatedAt: serverTimestampLite(),
    updatedByUid: input.user.uid,
    updatedByName: displayName,
  });

  batch.set(memberRef, {
    uid: input.user.uid,
    workspaceId,
    displayName,
    role: 'leader' as WorkspaceRole,
    joinCodeUsed: joinCode,
    activeTab: 'tickets' as TabKey,
    joinedAt: serverTimestampLite(),
    lastSeenAt: serverTimestampLite(),
  });

  batch.set(bookmarkRef, {
    uid: input.user.uid,
    workspaceId,
    workspaceName: name,
    role: 'leader' as WorkspaceRole,
    joinedAt: serverTimestampLite(),
    updatedAt: serverTimestampLite(),
  });

  try {
    const profileSnap = await getDoc(profileReadRef);
    const email = clampStr(input.user.email || `${input.user.uid}@user.local`, 160);
    if (!profileSnap.exists()) {
      batch.set(profileLiteRef, {
        uid: input.user.uid,
        email,
        displayName,
        activeWorkspaceId: workspaceId,
        createdAt: serverTimestampLite(),
        updatedAt: serverTimestampLite(),
      });
    } else {
      batch.update(profileLiteRef, {
        email,
        displayName,
        activeWorkspaceId: workspaceId,
        updatedAt: serverTimestampLite(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}`);
  }

  // Upload dataset chunks and modified ticket states if carrying over local data
  if (rowsToUpload.length > 0) {
    await uploadChunksOnly(workspaceId, input.user.uid, rowsToUpload, datasetVersion);
  }

  if (input.carryLocalData) {
    const touchedTickets = collectTouchedTickets(
      workspaceId,
      input.user,
      input.rows,
      input.statuses,
      input.notes,
      input.sent,
      input.via,
      input.phones,
      input.names,
      input.history,
      input.assignees,
      input.followUpDue,
      input.escalations,
      input.optOuts,
      input.rootCauses
    );
    if (touchedTickets.length > 0) {
      await syncTicketStatesBatch(workspaceId, input.user, touchedTickets);
    }
  }
}

export async function joinTeamWorkspace(
  user: User,
  rawWorkspaceId: string,
  rawJoinCode: string
): Promise<TeamWorkspaceMeta> {
  const workspaceId = rawWorkspaceId.trim();
  const joinCode = rawJoinCode.trim();
  if (!WORKSPACE_ID_REGEX.test(workspaceId)) {
    throw new Error('ID Ruang Kerja tidak valid (3–64 karakter huruf, angka, - atau _).');
  }
  if (!JOIN_CODE_REGEX.test(joinCode)) {
    throw new Error('Kode Gabung harus 4–32 karakter (huruf, angka, - atau _).');
  }

  assertWriteAllowed(OperationType.CREATE, `workspaces/${workspaceId}/members/${user.uid}`);

  const displayName = sanitizeDisplayName(user);
  const memberReadRef = doc(db, 'workspaces', workspaceId, 'members', user.uid);
  const memberLiteRef = docLite(dbLite, 'workspaces', workspaceId, 'members', user.uid);
  const wsRef = doc(db, 'workspaces', workspaceId);

  try {
    const existingMember = await getDoc(memberReadRef).catch(() => null);
    if (!existingMember || !existingMember.exists()) {
      await setDocLite(memberLiteRef, {
        uid: user.uid,
        workspaceId,
        displayName,
        role: 'pic' as WorkspaceRole,
        joinCodeUsed: joinCode,
        activeTab: 'tickets' as TabKey,
        joinedAt: serverTimestampLite(),
        lastSeenAt: serverTimestampLite(),
      });
    } else {
      await updateDocLite(memberLiteRef, {
        displayName,
        lastSeenAt: serverTimestampLite(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `workspaces/${workspaceId}/members/${user.uid}`);
  }

  let wsMeta: TeamWorkspaceMeta;
  try {
    const wsSnap = await getDoc(wsRef);
    if (!wsSnap.exists()) {
      throw new Error('Ruang kerja tidak ditemukan.');
    }
    wsMeta = parseWorkspaceDoc(wsSnap.id, wsSnap.data());
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `workspaces/${workspaceId}`);
  }

  const bookmarkReadRef = doc(db, 'users', user.uid, 'workspaces', workspaceId);
  const bookmarkLiteRef = docLite(dbLite, 'users', user.uid, 'workspaces', workspaceId);
  try {
    const memberSnap = await getDoc(memberReadRef);
    const role: WorkspaceRole =
      memberSnap.exists() && memberSnap.data().role === 'leader' ? 'leader' : 'pic';
    const bmSnap = await getDoc(bookmarkReadRef);
    if (!bmSnap.exists()) {
      await setDocLite(bookmarkLiteRef, {
        uid: user.uid,
        workspaceId,
        workspaceName: wsMeta.name,
        role,
        joinedAt: serverTimestampLite(),
        updatedAt: serverTimestampLite(),
      });
    } else {
      await updateDocLite(bookmarkLiteRef, {
        workspaceName: wsMeta.name,
        role,
        updatedAt: serverTimestampLite(),
      });
    }
    await ensureUserProfile(user, workspaceId);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}/workspaces/${workspaceId}`);
  }

  return wsMeta;
}

export async function leaveTeamWorkspace(
  user: User,
  workspaceId: string,
  isOwnerUser: boolean
): Promise<void> {
  if (!isOwnerUser) {
    const memberPath = `workspaces/${workspaceId}/members/${user.uid}`;
    assertWriteAllowed(OperationType.DELETE, memberPath);
    try {
      await deleteDocLite(docLite(dbLite, 'workspaces', workspaceId, 'members', user.uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, memberPath);
    }
  }
  const bookmarkPath = `users/${user.uid}/workspaces/${workspaceId}`;
  assertWriteAllowed(OperationType.DELETE, bookmarkPath);
  try {
    await deleteDocLite(docLite(dbLite, 'users', user.uid, 'workspaces', workspaceId));
    await ensureUserProfile(user, '');
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, bookmarkPath);
  }
}

function parseWorkspaceDoc(id: string, data: Record<string, unknown>): TeamWorkspaceMeta {
  return {
    id,
    name: String(data.name || id),
    ownerId: String(data.ownerId || ''),
    ownerName: String(data.ownerName || 'Leader'),
    joinCode: String(data.joinCode || ''),
    sourceName: String(data.sourceName || DEFAULT_SOURCE),
    rowCount: Number(data.rowCount || 0),
    chunkCount: Number(data.chunkCount || 0),
    datasetVersion: Number(data.datasetVersion || 0),
    target: Number(data.target || 4),
    fuDaysThreshold: Number(data.fuDaysThreshold || 2),
    slaHoursThreshold: Number(data.slaHoursThreshold || 24),
    slaRating1Hours:
      typeof data.slaRating1Hours === 'number'
        ? Math.min(168, Math.max(1, data.slaRating1Hours))
        : undefined,
    slaWorkingHoursOnly:
      typeof data.slaWorkingHoursOnly === 'boolean' ? data.slaWorkingHoursOnly : undefined,
    slaHolidays: Array.isArray(data.slaHolidays)
      ? sanitizeSlaHolidays(data.slaHolidays as string[])
      : undefined,
    clientContacts:
      data.clientContacts && typeof data.clientContacts === 'object'
        ? sanitizeClientContacts(data.clientContacts as Record<string, ClientContactOverride>)
        : undefined,
    template: String(data.template || DEFAULT_TEMPLATE),
    tplLow: String(data.tplLow || ''),
    tplMid: String(data.tplMid || ''),
    tplFollowup: String(data.tplFollowup || DEFAULT_FOLLOWUP_TEMPLATE),
    tplReminder: String(data.tplReminder || DEFAULT_REMINDER_TEMPLATE),
    tplEmailSubject: String(data.tplEmailSubject || DEFAULT_EMAIL_SUBJECT),
    tplEmailBody: String(data.tplEmailBody || DEFAULT_EMAIL_BODY),
    quickSnippets: Array.isArray(data.quickSnippets)
      ? sanitizeQuickSnippets(data.quickSnippets as QuickWaSnippet[])
      : undefined,
    formUrl: normalizeFormUrl(typeof data.formUrl === 'string' ? data.formUrl : FORM_URL),
    respUrl: normalizeRespSheetUrl(String(data.respUrl || RESP_DEFAULT_URL)),
    updatedAt: toDateOrNull(data.updatedAt),
    updatedByUid: String(data.updatedByUid || ''),
    updatedByName: String(data.updatedByName || ''),
  };
}

export async function fetchWorkspaceDatasetChunks(
  workspaceId: string
): Promise<TicketRow[]> {
  const path = `workspaces/${workspaceId}/chunks`;
  try {
    const q = query(
      collection(db, 'workspaces', workspaceId, 'chunks'),
      where('workspaceId', '==', workspaceId)
    );
    const snap = await getDocs(q);
    const ordered = snap.docs
      .map((d) => d.data() as { chunkIndex?: number; rows?: TicketRow[] })
      .sort((a, b) => Number(a.chunkIndex || 0) - Number(b.chunkIndex || 0));
    return ordered.flatMap((c) => (Array.isArray(c.rows) ? c.rows : []));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeWorkspace(
  workspaceId: string,
  callbacks: {
    onWorkspaceMeta: (meta: TeamWorkspaceMeta) => void;
    onMembers: (members: WorkspaceMemberPresence[]) => void;
    onTickets: (
      tickets: TicketCollabState[],
      remoteChanges: Array<{ ticketNo: string; updatedByUid: string; updatedByName: string }>
    ) => void;
    onError: (error: unknown) => void;
  }
): Unsubscribe {
  const wsPath = `workspaces/${workspaceId}`;
  const membersPath = `workspaces/${workspaceId}/members`;
  const ticketsPath = `workspaces/${workspaceId}/tickets`;

  const unsubWs = onSnapshot(
    doc(db, 'workspaces', workspaceId),
    (snap) => {
      if (!snap.exists()) return;
      callbacks.onWorkspaceMeta(parseWorkspaceDoc(snap.id, snap.data()));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, wsPath);
      } catch (wrapped) {
        callbacks.onError(wrapped);
      }
    }
  );

  const unsubMembers = onSnapshot(
    query(
      collection(db, 'workspaces', workspaceId, 'members'),
      where('workspaceId', '==', workspaceId)
    ),
    (snap) => {
      const members: WorkspaceMemberPresence[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          uid: String(data.uid || d.id),
          workspaceId: String(data.workspaceId || workspaceId),
          displayName: String(data.displayName || 'Anggota Tim'),
          role: data.role === 'leader' ? 'leader' : 'pic',
          joinCodeUsed: String(data.joinCodeUsed || ''),
          activeTab: (data.activeTab as TabKey) || 'tickets',
          joinedAt: toDateOrNull(data.joinedAt),
          lastSeenAt: toDateOrNull(data.lastSeenAt),
        };
      });
      callbacks.onMembers(members);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, membersPath);
      } catch (wrapped) {
        callbacks.onError(wrapped);
      }
    }
  );

  const unsubTickets = onSnapshot(
    query(
      collection(db, 'workspaces', workspaceId, 'tickets'),
      where('workspaceId', '==', workspaceId)
    ),
    (snap) => {
      const list: TicketCollabState[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          workspaceId: String(data.workspaceId || workspaceId),
          ticketNo: String(data.ticketNo || ''),
          status: (data.status as TicketStatus) || 'Belum',
          note: String(data.note || ''),
          sentAt: String(data.sentAt || ''),
          via: data.via === 'email' ? 'email' : '',
          phoneOverride: String(data.phoneOverride || ''),
          nameOverride: String(data.nameOverride || ''),
          assignee: typeof data.assignee === 'string' ? data.assignee : '',
          followUpDue: typeof data.followUpDue === 'string' ? data.followUpDue : '',
          escalation:
            data.escalation && typeof data.escalation === 'object'
              ? (data.escalation as TicketEscalation)
              : null,
          optOut:
            data.optOut && typeof data.optOut === 'object'
              ? (data.optOut as TicketOptOut)
              : null,
          rootCause:
            data.rootCause && typeof data.rootCause === 'object'
              ? (data.rootCause as TicketRootCause)
              : null,
          history: Array.isArray(data.history) ? (data.history as TicketActivityEntry[]) : [],
          updatedByUid: String(data.updatedByUid || ''),
          updatedByName: String(data.updatedByName || ''),
        };
      });

      const remoteChanges: Array<{ ticketNo: string; updatedByUid: string; updatedByName: string }> =
        [];
      if (!snap.metadata.hasPendingWrites) {
        snap.docChanges().forEach((chg) => {
          if (chg.type === 'added' || chg.type === 'modified') {
            const d = chg.doc.data() as Record<string, unknown>;
            if (d.ticketNo) {
              remoteChanges.push({
                ticketNo: String(d.ticketNo),
                updatedByUid: String(d.updatedByUid || ''),
                updatedByName: String(d.updatedByName || ''),
              });
            }
          }
        });
      }
      callbacks.onTickets(list, remoteChanges);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, ticketsPath);
      } catch (wrapped) {
        callbacks.onError(wrapped);
      }
    }
  );

  return () => {
    unsubWs();
    unsubMembers();
    unsubTickets();
  };
}

export interface TicketSyncInput {
  ticketNo: string;
  status: TicketStatus;
  note: string;
  sentAt: string;
  via: '' | 'email';
  phoneOverride: string;
  nameOverride: string;
  assignee?: string;
  followUpDue?: string;
  escalation?: TicketEscalation | null;
  optOut?: TicketOptOut | null;
  rootCause?: TicketRootCause | null;
  history: TicketActivityEntry[];
}

export function collectTouchedTickets(
  workspaceId: string,
  user: User,
  rows: TicketRow[],
  statuses: Record<string, TicketStatus>,
  notes: Record<string, string>,
  sent: Record<string, string>,
  via: Record<string, string>,
  phones: Record<string, string>,
  names: Record<string, string>,
  history: Record<string, TicketActivityEntry[]>,
  assignees: Record<string, string> = {},
  followUpDue: Record<string, string> = {},
  escalations: Record<string, TicketEscalation> = {},
  optOuts: Record<string, TicketOptOut> = {},
  rootCauses: Record<string, TicketRootCause> = {}
): TicketSyncInput[] {
  const seen = new Set<string>();
  const out: TicketSyncInput[] = [];
  const candidates = new Set<string>([
    ...rows.map((r) => r['Ticket No']),
    ...Object.keys(statuses),
    ...Object.keys(notes),
    ...Object.keys(sent),
    ...Object.keys(via),
    ...Object.keys(phones),
    ...Object.keys(names),
    ...Object.keys(assignees),
    ...Object.keys(followUpDue),
    ...Object.keys(escalations),
    ...Object.keys(optOuts),
    ...Object.keys(rootCauses),
    ...Object.keys(history),
  ]);

  candidates.forEach((ticketNo) => {
    if (!ticketNo || seen.has(ticketNo)) return;
    seen.add(ticketNo);
    const st = statuses[ticketNo] || (sent[ticketNo] ? 'Dikirim' : 'Belum');
    const note = notes[ticketNo] || '';
    const sentAt = sent[ticketNo] || '';
    const v = via[ticketNo] === 'email' ? 'email' : '';
    const ph = phones[ticketNo] || '';
    const nm = names[ticketNo] || '';
    const assignee = assignees[ticketNo] || '';
    const fu = followUpDue[ticketNo] || '';
    const esc = escalations[ticketNo] || null;
    const opt = optOuts[ticketNo] || null;
    const rc = rootCauses[ticketNo] || null;
    const hist = history[ticketNo] || [];

    if (
      st !== 'Belum' ||
      note.trim() !== '' ||
      sentAt !== '' ||
      v !== '' ||
      ph !== '' ||
      nm !== '' ||
      assignee !== '' ||
      fu !== '' ||
      esc !== null ||
      opt !== null ||
      rc !== null ||
      hist.length > 0
    ) {
      out.push({
        ticketNo,
        status: st,
        note,
        sentAt,
        via: v,
        phoneOverride: ph,
        nameOverride: nm,
        assignee,
        followUpDue: fu,
        escalation: esc,
        optOut: opt,
        rootCause: rc,
        history: hist,
      });
    }
  });
  void workspaceId;
  void user;
  return out;
}

export async function syncTicketStatesBatch(
  workspaceId: string,
  user: User,
  items: TicketSyncInput[]
): Promise<void> {
  if (!items.length) return;
  assertWriteAllowed(OperationType.WRITE, `workspaces/${workspaceId}/tickets`);
  const displayName = sanitizeDisplayName(user);

  for (let i = 0; i < items.length; i += 400) {
    const slice = items.slice(i, i + 400);
    const batch = writeBatchLite(dbLite);
    slice.forEach((item) => {
      const ticketId = encodeTicketDocId(item.ticketNo);
      const ref = docLite(dbLite, 'workspaces', workspaceId, 'tickets', ticketId);
      batch.set(ref, {
        workspaceId,
        ticketNo: clampStr(item.ticketNo, 120, ticketId),
        status: item.status,
        note: clampStr(item.note, 4000, ''),
        sentAt: clampStr(item.sentAt, 40, ''),
        via: item.via === 'email' ? 'email' : '',
        phoneOverride: clampStr(item.phoneOverride, 32, ''),
        nameOverride: clampStr(item.nameOverride, 120, ''),
        assignee: clampStr(item.assignee || '', 80, ''),
        followUpDue: clampStr(item.followUpDue || '', 32, ''),
        escalation: sanitizeEscalationForFirestore(item.escalation, displayName),
        optOut: sanitizeOptOutForFirestore(item.optOut, displayName),
        rootCause: sanitizeRootCauseForFirestore(item.rootCause, displayName),
        history: sanitizeHistory(item.history),
        updatedAt: serverTimestampLite(),
        updatedByUid: user.uid,
        updatedByName: displayName,
      });
    });

    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/tickets`);
    }
  }
}

async function uploadChunksOnly(
  workspaceId: string,
  uid: string,
  cleanRows: TicketRow[],
  datasetVersion: number
): Promise<number> {
  assertWriteAllowed(OperationType.WRITE, `workspaces/${workspaceId}/chunks`);
  const totalChunks = Math.ceil(cleanRows.length / CHUNK_SIZE);
  for (let startChunk = 0; startChunk < totalChunks; startChunk += 100) {
    const batch = writeBatchLite(dbLite);
    const endChunk = Math.min(totalChunks, startChunk + 100);
    for (let idx = startChunk; idx < endChunk; idx++) {
      const slice = cleanRows.slice(idx * CHUNK_SIZE, (idx + 1) * CHUNK_SIZE);
      const chunkRef = docLite(dbLite, 'workspaces', workspaceId, 'chunks', `chunk-${idx}`);
      batch.set(chunkRef, {
        workspaceId,
        chunkIndex: idx,
        datasetVersion,
        rows: slice,
        updatedAt: serverTimestampLite(),
        updatedByUid: uid,
      });
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `workspaces/${workspaceId}/chunks`);
    }
  }
  return totalChunks;
}

export async function syncWorkspaceDataset(
  workspaceId: string,
  user: User,
  sourceName: string,
  rows: TicketRow[],
  prevChunkCount: number,
  prevVersion: number
): Promise<number> {
  const wsPath = `workspaces/${workspaceId}`;
  assertWriteAllowed(OperationType.UPDATE, wsPath);
  const cleanRows = sanitizeTicketRows(rows);
  if (cleanRows.length > 50000) {
    throw new Error('Dataset maksimal 50.000 baris untuk sinkronisasi cloud.');
  }
  const nextVersion = prevVersion + 1;
  const newChunkCount = cleanRows.length ? await uploadChunksOnly(workspaceId, user.uid, cleanRows, nextVersion) : 0;

  if (prevChunkCount > newChunkCount) {
    const delBatch = writeBatchLite(dbLite);
    for (let idx = newChunkCount; idx < prevChunkCount; idx++) {
      delBatch.delete(docLite(dbLite, 'workspaces', workspaceId, 'chunks', `chunk-${idx}`));
    }
    try {
      await delBatch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `workspaces/${workspaceId}/chunks`);
    }
  }

  const displayName = sanitizeDisplayName(user);
  try {
    await updateDocLite(docLite(dbLite, 'workspaces', workspaceId), {
      sourceName: clampStr(sourceName || DEFAULT_SOURCE, 160, DEFAULT_SOURCE),
      rowCount: cleanRows.length,
      chunkCount: newChunkCount,
      datasetVersion: nextVersion,
      updatedAt: serverTimestampLite(),
      updatedByUid: user.uid,
      updatedByName: displayName,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, wsPath);
  }
  return nextVersion;
}

export async function syncWorkspaceSettings(
  workspaceId: string,
  user: User,
  patch: Partial<{
    name: string;
    joinCode: string;
    target: number;
    fuDaysThreshold: number;
    slaHoursThreshold: number;
    slaRating1Hours: number;
    slaWorkingHoursOnly: boolean;
    slaHolidays: string[];
    clientContacts: Record<string, ClientContactOverride>;
    template: string;
    tplLow: string;
    tplMid: string;
    tplFollowup: string;
    tplReminder: string;
    tplEmailSubject: string;
    tplEmailBody: string;
    quickSnippets: QuickWaSnippet[];
    formUrl: string;
    respUrl: string;
  }>
): Promise<void> {
  const wsPath = `workspaces/${workspaceId}`;
  assertWriteAllowed(OperationType.UPDATE, wsPath);
  const displayName = sanitizeDisplayName(user);
  const payload: Record<string, unknown> = {
    updatedAt: serverTimestampLite(),
    updatedByUid: user.uid,
    updatedByName: displayName,
  };
  if (patch.name !== undefined) {
    const clean = clampStr(patch.name, 80);
    if (clean.length < 2) throw new Error('Nama ruang kerja minimal 2 karakter.');
    payload.name = clean;
  }
  if (patch.joinCode !== undefined) {
    const code = patch.joinCode.trim();
    if (!JOIN_CODE_REGEX.test(code)) {
      throw new Error('Kode Gabung harus 4–32 karakter (huruf, angka, - atau _).');
    }
    payload.joinCode = code;
  }
  if (patch.target !== undefined) payload.target = Math.min(5, Math.max(1, patch.target));
  if (patch.fuDaysThreshold !== undefined) {
    payload.fuDaysThreshold = Math.min(30, Math.max(1, patch.fuDaysThreshold));
  }
  if (patch.slaHoursThreshold !== undefined) {
    payload.slaHoursThreshold = Math.min(168, Math.max(1, patch.slaHoursThreshold));
  }
  if (patch.slaRating1Hours !== undefined) {
    payload.slaRating1Hours = Math.min(168, Math.max(1, patch.slaRating1Hours));
  }
  if (patch.slaWorkingHoursOnly !== undefined) {
    payload.slaWorkingHoursOnly = Boolean(patch.slaWorkingHoursOnly);
  }
  if (patch.slaHolidays !== undefined) {
    payload.slaHolidays = sanitizeSlaHolidays(patch.slaHolidays);
  }
  if (patch.clientContacts !== undefined) {
    payload.clientContacts = sanitizeClientContacts(patch.clientContacts);
  }
  if (patch.template !== undefined) payload.template = clampStr(patch.template, 10000, '');
  if (patch.tplLow !== undefined) payload.tplLow = clampStr(patch.tplLow, 10000, '');
  if (patch.tplMid !== undefined) payload.tplMid = clampStr(patch.tplMid, 10000, '');
  if (patch.tplFollowup !== undefined) payload.tplFollowup = clampStr(patch.tplFollowup, 10000, '');
  if (patch.tplReminder !== undefined) payload.tplReminder = clampStr(patch.tplReminder, 10000, '');
  if (patch.tplEmailSubject !== undefined) {
    payload.tplEmailSubject = clampStr(patch.tplEmailSubject, 500, '');
  }
  if (patch.tplEmailBody !== undefined) {
    payload.tplEmailBody = clampStr(patch.tplEmailBody, 10000, '');
  }
  if (patch.quickSnippets !== undefined) {
    payload.quickSnippets = sanitizeQuickSnippets(patch.quickSnippets);
  }
  if (patch.formUrl !== undefined) payload.formUrl = clampStr(normalizeFormUrl(patch.formUrl), 1000, FORM_URL);
  if (patch.respUrl !== undefined) payload.respUrl = clampStr(patch.respUrl, 1000, '');

  try {
    await updateDocLite(docLite(dbLite, 'workspaces', workspaceId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, wsPath);
  }
}

export async function updateMemberPresence(
  workspaceId: string,
  user: User,
  activeTab: TabKey
): Promise<void> {
  const path = `workspaces/${workspaceId}/members/${user.uid}`;
  assertWriteAllowed(OperationType.UPDATE, path);
  try {
    await updateDocLite(docLite(dbLite, 'workspaces', workspaceId, 'members', user.uid), {
      displayName: sanitizeDisplayName(user),
      activeTab,
      lastSeenAt: serverTimestampLite(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateMemberRole(
  workspaceId: string,
  memberUid: string,
  role: WorkspaceRole
): Promise<void> {
  const path = `workspaces/${workspaceId}/members/${memberUid}`;
  assertWriteAllowed(OperationType.UPDATE, path);
  try {
    await updateDocLite(docLite(dbLite, 'workspaces', workspaceId, 'members', memberUid), {
      role,
      lastSeenAt: serverTimestampLite(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeWorkspaceMember(
  workspaceId: string,
  memberUid: string
): Promise<void> {
  const path = `workspaces/${workspaceId}/members/${memberUid}`;
  assertWriteAllowed(OperationType.DELETE, path);
  try {
    await deleteDocLite(docLite(dbLite, 'workspaces', workspaceId, 'members', memberUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
