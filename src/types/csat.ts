export type TicketStatus = 'Belum' | 'Dikirim' | 'Dibalas' | 'Selesai';

export interface TicketRow {
  No: string;
  Date: string;
  'Ticket No': string;
  'Client Code': string;
  'Client Name': string;
  'Client Employee Email': string;
  'Client Employee Phone Number': string;
  'Request For Name': string;
  Description: string;
  'Root Cause': string;
  Resolution: string;
  Submitter: string;
  Resolver: string;
  'CSAT Rating': string;
  'CSAT Answer': string;
  'L2 Ticket': string;
  'Latest Status': string;
  'Latest Activity Date': string;
  'Closed By': string;
  [key: string]: string;
}

export interface RespColMap {
  ts: number;
  ticketNo: number;
  email: number;
  kode: number;
  nama: number;
  alasan: number;
  saran: number;
  role: number;
  beda: number;
  tahap: number;
}

export interface FormResponse {
  v: string[];
  i: number;
  d: Date | null;
}

export type ThemeMode = 'auto' | 'light' | 'dark';
export type AccentKey = 'wa' | 'biru' | 'ungu' | 'oranye' | 'merah';
export type LayoutMode = 'sidebar' | 'topnav' | 'compact';

export interface ThemeSettings {
  mode: ThemeMode;
  accent: AccentKey;
  layout?: LayoutMode;
}

export type TabKey = 'tickets' | 'chart' | 'resp' | 'tpl' | 'phone' | 'guide' | 'updates';

export type SortKey = '' | 'ticket' | 'dt' | 'req' | 'agent' | 'rating' | 'status';

export type PeriodPreset = 'all' | '7' | '30' | 'month' | 'custom';

export type TemplateGroup = 'all' | 'low' | 'mid' | 'followup' | 'reminder' | 'email';

export interface TemplateRatings {
  low: string;
  mid: string;
}

export interface EmailTemplateSettings {
  subject: string;
  body: string;
}

export interface DateRange {
  a: Date;
  b: Date;
}

export interface CsatStats {
  tot: number;
  c: number;
  avg: number | null;
  low: number | null;
  hi: number | null;
  dist: number[];
}

export interface ConfirmState {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
}

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'info' | 'success' | 'warning' | 'error';
}

export type TicketActivityType =
  | 'phone_call'
  | 'wa_sent'
  | 'wa_followup'
  | 'wa_reminder'
  | 'email_sent'
  | 'status_changed'
  | 'note_updated'
  | 'bulk_status'
  | 'bulk_note'
  | 'assigned'
  | 'escalated'
  | 'optout_changed';

export interface TicketActivityEntry {
  id: string;
  at: string;
  type: TicketActivityType;
  detail: string;
  actorName?: string;
}

export interface ClientContactOverride {
  name?: string;
  phone?: string;
  clientName?: string;
  updatedAt?: string;
}

export type EscalationLevel = 'L2 DMS' | 'Supervisor';

export interface TicketEscalation {
  level: EscalationLevel;
  reason: string;
  l2Ticket?: string;
  escalatedAt: string;
  escalatedBy?: string;
  resolved?: boolean;
  resolvedAt?: string;
}

export interface TicketOptOut {
  reason: string;
  markedAt: string;
  markedBy?: string;
}

export interface UploadMergeAnalysis {
  fileName: string;
  incomingRows: TicketRow[];
  newRows: TicketRow[];
  matchedCount: number;
  existingOnlyCount: number;
  duplicateIncomingCount: number;
}

export type BulkNoteMode = 'append' | 'replace';

export type WorkspaceRole = 'leader' | 'pic';

export interface TeamWorkspaceMeta {
  id: string;
  name: string;
  ownerId: string;
  ownerName: string;
  joinCode: string;
  sourceName: string;
  rowCount: number;
  chunkCount: number;
  datasetVersion: number;
  target: number;
  fuDaysThreshold: number;
  slaHoursThreshold: number;
  template: string;
  tplLow: string;
  tplMid: string;
  tplFollowup: string;
  tplReminder?: string;
  tplEmailSubject: string;
  tplEmailBody: string;
  formUrl?: string;
  respUrl: string;
  updatedAt?: Date | null;
  updatedByUid: string;
  updatedByName: string;
}

export interface WorkspaceMemberPresence {
  uid: string;
  workspaceId: string;
  displayName: string;
  role: WorkspaceRole;
  joinCodeUsed: string;
  activeTab: TabKey;
  joinedAt?: Date | null;
  lastSeenAt?: Date | null;
}

export interface UserWorkspaceBookmark {
  uid: string;
  workspaceId: string;
  workspaceName: string;
  role: WorkspaceRole;
}

export interface TicketCollabState {
  workspaceId: string;
  ticketNo: string;
  status: TicketStatus;
  note: string;
  sentAt: string;
  via: '' | 'email';
  phoneOverride: string;
  nameOverride: string;
  history: TicketActivityEntry[];
  updatedByUid: string;
  updatedByName: string;
}

export interface PeriodSnapshot {
  id: string;
  label: string;
  savedAt: string;
  sourceName: string;
  periodLabel: string;
  total: number;
  ratedCount: number;
  avgRating: number | null;
  lowCount: number;
  lowPct: number | null;
  highPct: number | null;
  doneCount: number;
  donePct: number;
  slaBreachCount: number;
  formResponseCount: number;
  topTopics: Array<{ topic: string; count: number }>;
}

