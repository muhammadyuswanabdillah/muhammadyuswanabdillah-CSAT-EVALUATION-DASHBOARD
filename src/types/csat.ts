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

export type TabKey = 'tickets' | 'chart' | 'resp' | 'tpl' | 'phone' | 'guide';

export type SortKey = '' | 'ticket' | 'dt' | 'req' | 'agent' | 'rating' | 'status';

export type PeriodPreset = 'all' | '7' | '30' | 'month' | 'custom';

export type TemplateGroup = 'all' | 'low' | 'mid' | 'followup' | 'email';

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
  | 'wa_sent'
  | 'wa_followup'
  | 'email_sent'
  | 'status_changed'
  | 'note_updated'
  | 'bulk_status'
  | 'bulk_note';

export interface TicketActivityEntry {
  id: string;
  at: string;
  type: TicketActivityType;
  detail: string;
}

export type BulkNoteMode = 'append' | 'replace';

