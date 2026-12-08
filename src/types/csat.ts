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
  | 'optout_changed'
  | 'root_cause_updated';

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

export type RootCauseCategory =
  | 'Respon Lambat'
  | 'Solusi Kurang Tepat'
  | 'Bug / Error DMS'
  | 'Komunikasi Agen'
  | 'Salah Paham Prosedur'
  | 'Masalah Data / Sinkronisasi'
  | 'Lainnya';

export type RootCauseInternalStatus = 'Terbuka' | 'Dalam Perbaikan' | 'Selesai';

export interface TicketRootCause {
  category: RootCauseCategory;
  actionPlan: string;
  internalStatus: RootCauseInternalStatus;
  updatedAt: string;
  updatedBy?: string;
}

export interface DistributorHealthRow {
  clientCode: string;
  clientName: string;
  totalTickets: number;
  lowRatingCount: number;
  avgRating: number | null;
  unresolvedCount: number;
  slaBreachCount: number;
  activeEscalationCount: number;
  optOutCount: number;
  formFilledCount: number;
  riskScore: number;
  riskTier: 'kritis' | 'perhatian' | 'pantau';
  latestTicketDate: string;
  tickets: TicketRow[];
}

export interface ChannelConversionRow {
  key: 'wa_initial' | 'wa_followup' | 'phone_call' | 'email';
  label: string;
  contactedCount: number;
  convertedCount: number;
  conversionRatePct: number;
}

export interface ChannelFunnelStats {
  totalTickets: number;
  contactedTickets: number;
  respondedTickets: number;
  resolvedTickets: number;
  contactRatePct: number;
  responseRatePct: number;
  resolveRatePct: number;
  avgFirstContactHours: number | null;
  avgFormResponseHours: number | null;
  channels: ChannelConversionRow[];
}

export interface RootCauseParetoRow {
  category: RootCauseCategory;
  count: number;
  pct: number;
  cumulativePct: number;
  openCount: number;
  inProgressCount: number;
  doneCount: number;
}

export interface FollowUpDueItem {
  ticketNo: string;
  clientCode: string;
  clientName: string;
  reqName: string;
  assignee: string;
  dueStr: string;
  dueLabel: string;
  isOverdue: boolean;
  isToday: boolean;
  row: TicketRow;
}

export interface FollowUpDueAlerts {
  overdue: FollowUpDueItem[];
  dueToday: FollowUpDueItem[];
  allDue: FollowUpDueItem[];
  totalCount: number;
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
  assignee?: string;
  followUpDue?: string;
  escalation?: TicketEscalation | null;
  optOut?: TicketOptOut | null;
  rootCause?: TicketRootCause | null;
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

export type DigestPeriodMode = 'daily' | 'weekly';

export type FollowUpAgendaBucket = 'overdue' | 'today' | 'tomorrow' | 'upcoming';

export interface FollowUpAgendaItem {
  ticketNo: string;
  clientCode: string;
  clientName: string;
  reqName: string;
  phone: string;
  assignee: string;
  status: TicketStatus;
  rating: number | null;
  dueStr: string;
  dueDateIso: string;
  dueTime: string;
  dueLabel: string;
  bucket: FollowUpAgendaBucket;
  row: TicketRow;
}

export interface PicWorkloadRow {
  pic: string;
  total: number;
  pendingCount: number;
  doneCount: number;
  completionPct: number;
  lowRatingCount: number;
  slaBreachCount: number;
  overdueFollowUpCount: number;
  activeEscalationCount: number;
}

export interface QuickWaSnippet {
  id: string;
  label: string;
  text: string;
}

export interface EscalationMonitorItem {
  ticketNo: string;
  clientCode: string;
  clientName: string;
  reqName: string;
  assignee: string;
  status: TicketStatus;
  rating: number | null;
  escalation: TicketEscalation;
  elapsedHours: number | null;
  elapsedLabel: string;
  isOver24h: boolean;
  isOver48h: boolean;
  row: TicketRow;
}

export interface RootCauseSuggestion {
  category: RootCauseCategory;
  reason: string;
}

export type RespPollIntervalSec = 0 | 120 | 180 | 300 | 600;

export interface SavedFilterView {
  id: string;
  name: string;
  search: string;
  ratings: string[];
  statuses: string[];
  agents: string[];
  pic: string;
  dateFrom: string;
  dateTo: string;
  sortKey: SortKey;
  sortDir: 1 | -1;
  createdAt: string;
}

export interface TicketHeatmapCell {
  dayIndex: number;
  dayLabel: string;
  slotIndex: number;
  slotLabel: string;
  total: number;
  ratedCount: number;
  lowCount: number;
  avgRating: number | null;
}

export interface TicketHeatmapData {
  dayLabels: string[];
  slotLabels: string[];
  matrix: TicketHeatmapCell[][];
  maxCount: number;
  datedCount: number;
  peakCell: TicketHeatmapCell | null;
  riskiestCell: TicketHeatmapCell | null;
}

export interface AgentTrendRow {
  agent: string;
  currentCount: number;
  currentAvg: number | null;
  currentLowCount: number;
  baselineCount: number;
  baselineAvg: number | null;
  baselineLowCount: number;
  delta: number | null;
  direction: 'up' | 'down' | 'flat' | 'new';
}

