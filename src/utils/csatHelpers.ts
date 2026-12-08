import {
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_FOLLOWUP_TEMPLATE,
  DEFAULT_REMINDER_TEMPLATE,
  DEFAULT_TEMPLATE,
  FORM_URL,
  GROUP_LABELS,
  ROOT_CAUSE_CATEGORIES,
  STATUSES,
  STORAGE_KEYS,
  normalizeFormUrl,
  normalizeRespSheetUrl,
} from '../data/defaults';
import type {
  AgentTrendRow,
  ChannelConversionRow,
  ChannelFunnelStats,
  ClientContactOverride,
  CsatStats,
  DateRange,
  DistributorHealthRow,
  EmailTemplateSettings,
  EscalationMonitorItem,
  FollowUpAgendaBucket,
  FollowUpAgendaItem,
  FollowUpDueAlerts,
  FollowUpDueItem,
  FormResponse,
  PeriodSnapshot,
  PicWorkloadRow,
  QuickWaSnippet,
  RespColMap,
  RootCauseCategory,
  RootCauseParetoRow,
  RootCauseSuggestion,
  SortKey,
  TemplateRatings,
  TicketActivityEntry,
  TicketEscalation,
  TicketHeatmapCell,
  TicketHeatmapData,
  TicketOptOut,
  TicketRootCause,
  TicketRow,
  TicketStatus,
  UploadMergeAnalysis,
} from '../types/csat';

export function readJSON<T = Record<string, unknown>>(key: string): T {
  try {
    return (JSON.parse(localStorage.getItem(key) || '{}') || {}) as T;
  } catch {
    return {} as T;
  }
}

export function writeJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function greeting(): string {
  const h = new Date().getHours();
  if (h >= 4 && h < 11) return 'pagi';
  if (h >= 11 && h < 15) return 'siang';
  if (h >= 15 && h < 18) return 'sore';
  return 'malam';
}

export function niceName(n: unknown): string {
  const parts = String(n || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const out: string[] = [];
  parts.forEach((p) => {
    if (!out.length || out[out.length - 1].toLowerCase() !== p.toLowerCase()) {
      out.push(p);
    }
  });
  return out
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

export function normPhone(p: unknown): string {
  let d = String(p || '').replace(/\D/g, '');
  if (!d) return '';
  if (d.startsWith('620')) d = '62' + d.slice(3);
  else if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d;
}

export function validPhone(d: string): boolean {
  return /^[1-9]\d{8,14}$/.test(d);
}

export function cleanText(s: unknown, truncate = false, max = 350): string {
  let t = String(s || '')
    .replace(/\r/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (truncate && t.length > max) {
    t = t.slice(0, max).replace(/\s+\S*$/, '') + ' …';
  }
  return t;
}

export function ratingOf(r: TicketRow): number | null {
  const n = Number(
    String(r['CSAT Rating'] == null ? '' : r['CSAT Rating'])
      .trim()
      .replace(',', '.')
  );
  return [1, 2, 3, 4, 5].includes(n) ? n : null;
}

export function statusOf(
  r: TicketRow,
  statuses: Record<string, TicketStatus>,
  sent: Record<string, string>
): TicketStatus {
  const k = r['Ticket No'];
  return statuses[k] || (sent[k] ? 'Dikirim' : 'Belum');
}

export function normalizeClientCodeKey(code: unknown): string {
  return String(code == null ? '' : code)
    .trim()
    .toUpperCase();
}

export function nameOf(
  r: TicketRow,
  names: Record<string, string>,
  clientContacts?: Record<string, ClientContactOverride>
): string {
  const ticketName = names[r['Ticket No']];
  if (ticketName) return ticketName;
  const codeKey = normalizeClientCodeKey(r['Client Code']);
  const masterName = codeKey ? clientContacts?.[codeKey]?.name : undefined;
  if (masterName) return masterName;
  return niceName(r['Request For Name']);
}

export function phoneOf(
  r: TicketRow,
  phones: Record<string, string>,
  clientContacts?: Record<string, ClientContactOverride>
): string {
  const ticketPhone = phones[r['Ticket No']];
  if (ticketPhone) return ticketPhone;
  const codeKey = normalizeClientCodeKey(r['Client Code']);
  const masterPhone = codeKey ? clientContacts?.[codeKey]?.phone : undefined;
  if (masterPhone) return masterPhone;
  return normPhone(r['Client Employee Phone Number']);
}

export function getContactOverrideSource(
  r: TicketRow,
  phones: Record<string, string>,
  names: Record<string, string>,
  clientContacts?: Record<string, ClientContactOverride>
): 'ticket' | 'master' | 'file' {
  const k = r['Ticket No'];
  if (phones[k] || names[k]) return 'ticket';
  const codeKey = normalizeClientCodeKey(r['Client Code']);
  if (codeKey && (clientContacts?.[codeKey]?.phone || clientContacts?.[codeKey]?.name)) {
    return 'master';
  }
  return 'file';
}

export function emailsOf(r: TicketRow): string[] {
  return String(r['Client Employee Email'] || '')
    .split(/[;,\s]+/)
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
}

export function canEmail(
  r: TicketRow,
  phones: Record<string, string>,
  clientContacts?: Record<string, ClientContactOverride>
): boolean {
  return !validPhone(phoneOf(r, phones, clientContacts)) && emailsOf(r).length > 0;
}

export function ageDays(
  r: TicketRow,
  statuses: Record<string, TicketStatus>,
  sent: Record<string, string>
): number | null {
  if (statusOf(r, statuses, sent) !== 'Dikirim') return null;
  const m = /^(\d{2})\/(\d{2})\s+(\d{2}):(\d{2})$/.exec(sent[r['Ticket No']] || '');
  if (!m) return null;
  const now = new Date();
  let d = new Date(now.getFullYear(), +m[2] - 1, +m[1], +m[3], +m[4]);
  if (d > now) {
    d = new Date(now.getFullYear() - 1, +m[2] - 1, +m[1], +m[3], +m[4]);
  }
  return Math.floor((now.getTime() - d.getTime()) / 864e5);
}

export function needFu(
  r: TicketRow,
  statuses: Record<string, TicketStatus>,
  sent: Record<string, string>,
  fuDaysThreshold: number,
  optOuts?: Record<string, TicketOptOut>
): boolean {
  if (optOuts?.[r['Ticket No']]) return false;
  const a = ageDays(r, statuses, sent);
  return a !== null && a >= Math.max(1, fuDaysThreshold || 2);
}

export interface TicketSlaInfo {
  isLowRating: boolean;
  isPending: boolean;
  breached: boolean;
  elapsedHours: number | null;
  elapsedLabel: string;
  workingHoursOnly: boolean;
  thresholdUsed: number;
}

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const WIB_OFFSET_MS = 7 * HOUR_MS;

function getNowWibPseudoUtcMs(): number {
  const wib = new Date(Date.now() + WIB_OFFSET_MS);
  return Date.UTC(
    wib.getUTCFullYear(),
    wib.getUTCMonth(),
    wib.getUTCDate(),
    wib.getUTCHours(),
    wib.getUTCMinutes()
  );
}

function toHolidaySet(holidays?: string[] | Set<string>): Set<string> | null {
  if (!holidays) return null;
  if (holidays instanceof Set) return holidays.size > 0 ? holidays : null;
  const set = new Set<string>();
  holidays.forEach((h) => {
    const clean = String(h || '').trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) set.add(clean);
  });
  return set.size > 0 ? set : null;
}

function dayIdxToIsoDate(dayIdx: number): string {
  const d = new Date(dayIdx * DAY_MS);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

function calcWorkingHoursMsWib(
  startWibMs: number,
  endWibMs: number,
  holidaySet: Set<string> | null = null
): number {
  if (endWibMs <= startWibMs) return 0;
  const startDay = Math.floor(startWibMs / DAY_MS);
  const endDay = Math.floor(endWibMs / DAY_MS);

  let totalMs = 0;
  const addDayOverlap = (dayIdx: number) => {
    const dayStartMs = dayIdx * DAY_MS;
    const dow = new Date(dayStartMs).getUTCDay(); // 0 = Sun, 1..6 = Mon..Sat
    if (dow === 0) return;
    if (holidaySet && holidaySet.has(dayIdxToIsoDate(dayIdx))) return;
    const workStart = dayStartMs + 8 * HOUR_MS;
    const workEnd = dayStartMs + 20 * HOUR_MS;
    const overlapStart = Math.max(startWibMs, workStart);
    const overlapEnd = Math.min(endWibMs, workEnd);
    if (overlapEnd > overlapStart) {
      totalMs += overlapEnd - overlapStart;
    }
  };

  if (!holidaySet || holidaySet.size === 0) {
    addDayOverlap(startDay);
    if (endDay > startDay) {
      const fullMidDays = endDay - startDay - 1;
      const fullWeeks = fullMidDays >= 7 ? Math.floor(fullMidDays / 7) : 0;
      if (fullWeeks > 0) {
        totalMs += fullWeeks * 6 * 12 * HOUR_MS;
      }
      const resumeDay = startDay + 1 + fullWeeks * 7;
      for (let dayIdx = resumeDay; dayIdx <= endDay; dayIdx++) {
        addDayOverlap(dayIdx);
      }
    }
  } else {
    for (let dayIdx = startDay; dayIdx <= endDay; dayIdx++) {
      addDayOverlap(dayIdx);
    }
  }
  return totalMs;
}

export function getTicketSlaInfo(
  r: TicketRow,
  statuses: Record<string, TicketStatus>,
  sent: Record<string, string>,
  slaHoursThreshold = 24,
  workingHoursOnly = true,
  holidays?: string[] | Set<string>,
  slaRating1Hours?: number
): TicketSlaInfo {
  const n = ratingOf(r);
  const isLowRating = n !== null && n <= 2;
  const isPending = statusOf(r, statuses, sent) === 'Belum';
  const baseThreshold = Math.max(1, slaHoursThreshold || 24);
  const r1Threshold =
    slaRating1Hours != null && slaRating1Hours >= 1 ? Math.max(1, slaRating1Hours) : baseThreshold;
  const thresholdUsed = n === 1 ? r1Threshold : baseThreshold;
  const refDate = parseTicketDate(r['Latest Activity Date']) || parseTicketDate(r['Date']);
  if (!refDate) {
    return {
      isLowRating,
      isPending,
      breached: false,
      elapsedHours: null,
      elapsedLabel: '',
      workingHoursOnly,
      thresholdUsed,
    };
  }
  const startWibMs = Date.UTC(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate(),
    refDate.getHours(),
    refDate.getMinutes()
  );
  const endWibMs = getNowWibPseudoUtcMs();
  const holidaySet = toHolidaySet(holidays);
  const diffMs = workingHoursOnly
    ? calcWorkingHoursMsWib(startWibMs, endWibMs, holidaySet)
    : Math.max(0, endWibMs - startWibMs);
  const elapsedHours = diffMs > 0 ? Math.floor(diffMs / HOUR_MS) : 0;
  const breached = isLowRating && isPending && elapsedHours >= thresholdUsed;
  const elapsedLabel = workingHoursOnly
    ? `${elapsedHours} jam kerja`
    : elapsedHours >= 48
      ? `${Math.floor(elapsedHours / 24)} hari`
      : `${elapsedHours} jam`;
  return {
    isLowRating,
    isPending,
    breached,
    elapsedHours,
    elapsedLabel,
    workingHoursOnly,
    thresholdUsed,
  };
}

export interface FollowUpDueStatus {
  dueStr: string;
  label: string;
  isDueOrOverdue: boolean;
  isOverdue: boolean;
  isToday: boolean;
}

export function parseFollowUpDueStatus(dueStr?: string): FollowUpDueStatus | null {
  const clean = String(dueStr || '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(clean);
  if (!m) return null;

  const datePart = `${m[1]}-${m[2]}-${m[3]}`;
  const timePart = m[4] && m[5] ? `${m[4]}:${m[5]}` : '';

  const nowWib = new Date(Date.now() + WIB_OFFSET_MS);
  const pad = (v: number) => String(v).padStart(2, '0');
  const todayIsoWib = `${nowWib.getUTCFullYear()}-${pad(nowWib.getUTCMonth() + 1)}-${pad(nowWib.getUTCDate())}`;
  const nowTimeWib = `${pad(nowWib.getUTCHours())}:${pad(nowWib.getUTCMinutes())}`;

  const isToday = datePart === todayIsoWib;
  const isOverdue = datePart < todayIsoWib || (isToday && Boolean(timePart) && timePart <= nowTimeWib);
  const isDueOrOverdue = datePart <= todayIsoWib;
  const shortDate = `${m[3]}/${m[2]}`;
  const label = isToday
    ? `Hari ini${timePart ? ` ${timePart}` : ''}`
    : `${shortDate}${timePart ? ` ${timePart}` : ''}`;

  return {
    dueStr: clean,
    label,
    isDueOrOverdue,
    isOverdue,
    isToday,
  };
}

export function getDefaultFollowUpSlotIso(daysFromNow = 1, hour = 9, minute = 0): string {
  const wibMs = Date.now() + WIB_OFFSET_MS + daysFromNow * DAY_MS;
  const d = new Date(wibMs);
  const pad = (v: number) => String(v).padStart(2, '0');
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}T${pad(hour)}:${pad(minute)}`;
}

const COMPLAINT_TOPIC_RULES: Array<{ topic: string; pattern: RegExp }> = [
  {
    topic: 'Solusi Belum Tuntas / Tidak Jelas',
    pattern:
      /belum\s+selesai|belum\s+solve|tidak\s+selesai|abu\s*abu|belum\s+(mendapatkan\s+)?jawaban|tidak\s+bisa\s+memberikan\s+solusi|masih\s+kendala|belum\s+teratasi/i,
  },
  {
    topic: 'Respons Lambat & Kurang Follow-up',
    pattern:
      /lambat|lama|tidak\s+tanggap|kurang\s+tanggap|diemin|didiemin|follow\s*up|responnya|respon\s+lama|telat|\d+\s*(minggu|hari|jam)/i,
  },
  {
    topic: 'Pengetahuan & Edukasi Agent',
    pattern:
      /pengetahuan|knowledge|edukasi|kurang\s+paham|tidak\s+paham|tidak\s+mengerti|salah\s+arah|kurang\s+jelas/i,
  },
  {
    topic: 'Kendala Sistem, Data & Sinkronisasi',
    pattern:
      /ucube|locus|sap|psycallstock|stok|stock|inbound|invoice|voucher|sistem|system|data|error|sinkron|orderan|shipment|dsr/i,
  },
  {
    topic: 'Komunikasi & Kepuasan Pelayanan',
    pattern: /kecewa|komunikasi|sikap|ramah|hadeuh|kurang\s+puas|tidak\s+puas|buruk/i,
  },
];

export function classifyComplaintTopics(text: string): string[] {
  const clean = String(text || '').trim();
  if (!clean) return [];
  const matched = COMPLAINT_TOPIC_RULES.filter((rule) => rule.pattern.test(clean)).map(
    (rule) => rule.topic
  );
  return matched.length > 0 ? matched : ['Lainnya / Umum'];
}

export function groupOf(r: TicketRow, tplR: TemplateRatings): 'all' | 'low' | 'mid' {
  const n = ratingOf(r);
  if (n !== null && n <= 2 && tplR.low) return 'low';
  if (n === 3 && tplR.mid) return 'mid';
  return 'all';
}

export function groupLabel(r: TicketRow, tplR: TemplateRatings): string {
  return GROUP_LABELS[groupOf(r, tplR)];
}

export function msgValues(
  r: TicketRow,
  names: Record<string, string>,
  truncateCase: boolean,
  maxCaseLen: number,
  extra?: {
    sentAt?: string;
    ageDays?: number | null;
    formUrl?: string;
    clientContacts?: Record<string, ClientContactOverride>;
  }
): Record<string, string> {
  return {
    salam: greeting(),
    nama: nameOf(r, names, extra?.clientContacts),
    tiket: r['Ticket No'],
    dt_code: r['Client Code'],
    dt_name: r['Client Name'],
    tanggal: r['Date'],
    case: cleanText(r['Description'], truncateCase, maxCaseLen || 350),
    agent: r['Resolver'],
    email: r['Client Employee Email'],
    hp: r['Client Employee Phone Number'],
    rating: r['CSAT Rating'],
    jawaban: cleanText(r['CSAT Answer'], false),
    link_form: normalizeFormUrl(extra?.formUrl),
    kirim_terakhir: extra?.sentAt || 'sebelumnya',
    umur_hari: extra?.ageDays != null ? String(extra.ageDays) : '0',
  };
}

export function fillTemplate(
  tpl: string,
  r: TicketRow,
  names: Record<string, string>,
  truncateCase: boolean,
  maxCaseLen: number,
  extra?: {
    sentAt?: string;
    ageDays?: number | null;
    formUrl?: string;
    clientContacts?: Record<string, ClientContactOverride>;
  }
): string {
  const v = msgValues(r, names, truncateCase, maxCaseLen, extra);
  return tpl.replace(/\{(\w+)\}/g, (m, k) =>
    Object.prototype.hasOwnProperty.call(v, k) ? String(v[k] == null ? '' : v[k]) : m
  );
}

export function buildMessage(
  r: TicketRow,
  template: string,
  tplR: TemplateRatings,
  names: Record<string, string>,
  truncateCase: boolean,
  maxCaseLen: number,
  extra?: {
    sentAt?: string;
    ageDays?: number | null;
    formUrl?: string;
    clientContacts?: Record<string, ClientContactOverride>;
  },
  formUrl?: string,
  clientContacts?: Record<string, ClientContactOverride>
): string {
  const g = groupOf(r, tplR);
  const tpl = g === 'all' ? template : tplR[g];
  return fillTemplate(tpl, r, names, truncateCase, maxCaseLen, {
    ...extra,
    ...(formUrl ? { formUrl } : {}),
    ...(clientContacts ? { clientContacts } : {}),
  });
}

export function buildFollowupMessage(
  r: TicketRow,
  tplFollowup: string,
  names: Record<string, string>,
  truncateCase: boolean,
  maxCaseLen: number,
  sent: Record<string, string>,
  statuses: Record<string, TicketStatus>,
  formUrl?: string,
  clientContacts?: Record<string, ClientContactOverride>
): string {
  const k = r['Ticket No'];
  const tpl = tplFollowup.trim() ? tplFollowup : DEFAULT_FOLLOWUP_TEMPLATE;
  return fillTemplate(tpl, r, names, truncateCase, maxCaseLen, {
    sentAt: sent[k] || 'sebelumnya',
    ageDays: ageDays(r, statuses, sent),
    formUrl,
    clientContacts,
  });
}

export function buildReminderMessage(
  r: TicketRow,
  tplReminder: string,
  names: Record<string, string>,
  truncateCase: boolean,
  maxCaseLen: number,
  sent: Record<string, string>,
  statuses: Record<string, TicketStatus>,
  formUrl?: string,
  clientContacts?: Record<string, ClientContactOverride>
): string {
  const k = r['Ticket No'];
  const tpl = tplReminder.trim() ? tplReminder : DEFAULT_REMINDER_TEMPLATE;
  return fillTemplate(tpl, r, names, truncateCase, maxCaseLen, {
    sentAt: sent[k] || 'sebelumnya',
    ageDays: ageDays(r, statuses, sent),
    formUrl,
    clientContacts,
  });
}

export function buildEmailParts(
  r: TicketRow,
  emailTpl: EmailTemplateSettings,
  names: Record<string, string>,
  truncateCase: boolean,
  maxCaseLen: number,
  sent: Record<string, string>,
  statuses: Record<string, TicketStatus>,
  formUrl?: string,
  clientContacts?: Record<string, ClientContactOverride>
): { subject: string; body: string } {
  const k = r['Ticket No'];
  const extra = {
    sentAt: sent[k] || 'sebelumnya',
    ageDays: ageDays(r, statuses, sent),
    formUrl,
    clientContacts,
  };
  const subjTpl = emailTpl.subject.trim() ? emailTpl.subject : DEFAULT_EMAIL_SUBJECT;
  const bodyTpl = emailTpl.body.trim() ? emailTpl.body : DEFAULT_EMAIL_BODY;
  return {
    subject: fillTemplate(subjTpl, r, names, truncateCase, maxCaseLen, extra),
    body: fillTemplate(bodyTpl, r, names, truncateCase, maxCaseLen, extra),
  };
}

export function filterAndSortTickets(params: {
  rows: TicketRow[];
  search: string;
  selectedRatings: string[];
  selectedStatuses: string[];
  selectedAgents?: string[];
  dateFrom?: string;
  dateTo?: string;
  sortKey: SortKey;
  sortDir: 1 | -1;
  names: Record<string, string>;
  phones: Record<string, string>;
  notes: Record<string, string>;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  followUpDue?: Record<string, string>;
  clientContacts?: Record<string, ClientContactOverride>;
  assignees?: Record<string, string>;
  currentActorName?: string;
  escalations?: Record<string, TicketEscalation>;
  optOuts?: Record<string, TicketOptOut>;
  rootCauses?: Record<string, TicketRootCause>;
  fuDaysThreshold: number;
  slaHoursThreshold?: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly?: boolean;
  slaHolidays?: string[];
  selectedPic?: string;
}): Array<{ r: TicketRow; i: number }> {
  const {
    rows,
    search,
    selectedRatings,
    selectedStatuses,
    selectedAgents = [],
    dateFrom = '',
    dateTo = '',
    sortKey,
    sortDir,
    names,
    phones,
    notes,
    statuses,
    sent,
    followUpDue = {},
    clientContacts = {},
    assignees = {},
    currentActorName = '',
    escalations = {},
    optOuts = {},
    rootCauses = {},
    fuDaysThreshold,
    slaHoursThreshold = 24,
    slaRating1Hours,
    slaWorkingHoursOnly = true,
    slaHolidays = [],
    selectedPic = '',
  } = params;
  const q = search.trim().toLowerCase();
  const fromD = fromIso(dateFrom);
  const toD = fromIso(dateTo);
  const hasValidRange = !(fromD && toD && fromD > toD);
  const endBound = toD ? new Date(toD.getFullYear(), toD.getMonth(), toD.getDate() + 1) : null;
  const actorLower = currentActorName.trim().toLowerCase();
  const holidaySet = toHolidaySet(slaHolidays);

  const list = rows
    .map((r, i) => ({ r, i }))
    .filter(({ r }) => {
      const k = r['Ticket No'];
      if (q) {
        const hay = [
          r['Request For Name'],
          nameOf(r, names, clientContacts),
          r['Ticket No'],
          r['Client Code'],
          r['Client Name'],
          r['Resolver'],
          r['Client Employee Phone Number'],
          phoneOf(r, phones, clientContacts),
          notes[k] || '',
          assignees[k] || '',
          escalations[k]?.l2Ticket || '',
          optOuts[k]?.reason || '',
          rootCauses[k]?.category || '',
          rootCauses[k]?.actionPlan || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      const n = ratingOf(r);
      if (selectedRatings.length > 0 && !(n !== null && selectedRatings.includes(String(n)))) {
        return false;
      }
      if (selectedAgents.length > 0) {
        const ag = String(r['Resolver'] || '').trim() || '(kosong)';
        if (!selectedAgents.includes(ag)) return false;
      }
      if (selectedPic) {
        const assignedPic = String(assignees[k] || '').trim();
        if (selectedPic === '__unassigned') {
          if (assignedPic) return false;
        } else if (assignedPic !== selectedPic) {
          return false;
        }
      }
      if (hasValidRange && (fromD || endBound)) {
        const td = parseTicketDate(r['Date']);
        if (!td) return false;
        if (fromD && td < fromD) return false;
        if (endBound && td >= endBound) return false;
      }
      if (selectedStatuses.length > 0) {
        const st = statusOf(r, statuses, sent);
        const ok = selectedStatuses.some((v) => {
          if (v === '__fu') return needFu(r, statuses, sent, fuDaysThreshold, optOuts);
          if (v === '__ph') return !validPhone(phoneOf(r, phones, clientContacts));
          if (v === '__sla') {
            return (
              !optOuts[k] &&
              getTicketSlaInfo(
                r,
                statuses,
                sent,
                slaHoursThreshold,
                slaWorkingHoursOnly,
                holidaySet || undefined,
                slaRating1Hours
              ).breached
            );
          }
          if (v === '__due_today') {
            return (
              !optOuts[k] &&
              st !== 'Selesai' &&
              Boolean(parseFollowUpDueStatus(followUpDue[k])?.isDueOrOverdue)
            );
          }
          if (v === '__mine') {
            return Boolean(
              actorLower && String(assignees[k] || '').trim().toLowerCase() === actorLower
            );
          }
          if (v === '__unassigned') {
            return !String(assignees[k] || '').trim();
          }
          if (v === '__escalated') {
            return Boolean(escalations[k] && !escalations[k].resolved);
          }
          if (v === '__optout') {
            return Boolean(optOuts[k]);
          }
          if (v === '__no_root_cause') {
            return n !== null && n <= 3 && !rootCauses[k];
          }
          return st === v;
        });
        if (!ok) return false;
      }
      return true;
    });

  if (!sortKey) return list;

  const val = (r: TicketRow): string | number | null => {
    if (sortKey === 'ticket') {
      const m = String(r['Date'] || '').match(
        /(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/
      );
      if (!m) return 0;
      const mo = MONTHS[m[2].toLowerCase()];
      return mo == null ? 0 : new Date(+m[3], mo, +m[1], +(m[4] || 0), +(m[5] || 0)).valueOf();
    }
    if (sortKey === 'dt') return String(r['Client Code'] || '');
    if (sortKey === 'req') return nameOf(r, names, clientContacts);
    if (sortKey === 'agent') return String(r['Resolver'] || '');
    if (sortKey === 'rating') return ratingOf(r);
    return STATUSES.indexOf(statusOf(r, statuses, sent));
  };

  return list.slice().sort((x, y) => {
    const a = val(x.r);
    const b = val(y.r);
    if (a === null && b !== null) return 1;
    if (b === null && a !== null) return -1;
    const c =
      typeof a === 'string' && typeof b === 'string'
        ? a.localeCompare(b, 'id', { numeric: true })
        : ((a as number) || 0) - ((b as number) || 0);
    return c * sortDir || x.i - y.i;
  });
}

export function describeActiveTicketFilters(
  search: string,
  selectedRatings: string[],
  selectedStatuses: string[],
  selectedAgents: string[] = [],
  dateFrom = '',
  dateTo = '',
  selectedPic = ''
): string[] {
  const labels: string[] = [];
  const q = search.trim();
  if (q) labels.push(`Cari: "${q}"`);
  if (selectedRatings.length > 0) {
    const sorted = selectedRatings.slice().sort();
    labels.push(sorted.join(',') === '1,2' ? 'Rating ≤ 2' : `Rating ${sorted.join(', ')}`);
  }
  if (selectedStatuses.length > 0) {
    const map: Record<string, string> = {
      __fu: 'Perlu follow-up',
      __ph: 'Nomor bermasalah',
      __sla: 'Lewat SLA',
      __due_today: 'Jatuh Tempo Hari Ini',
      __mine: 'Tiket Saya',
      __unassigned: 'Belum Diklaim',
      __escalated: 'Dieskalasi L2',
      __optout: 'Opt-Out',
      __no_root_cause: 'Belum Tag Root Cause',
    };
    labels.push(`Status: ${selectedStatuses.map((s) => map[s] || s).join(', ')}`);
  }
  if (selectedAgents.length > 0) {
    labels.push(
      selectedAgents.length > 2
        ? `Agent: ${selectedAgents.length} dipilih`
        : `Agent: ${selectedAgents.join(', ')}`
    );
  }
  if (selectedPic) {
    labels.push(`PIC: ${selectedPic === '__unassigned' ? 'Belum Diklaim' : selectedPic}`);
  }
  if (dateFrom || dateTo) {
    labels.push(`Tanggal: ${dateFrom || 'awal'} s/d ${dateTo || 'akhir'}`);
  }
  return labels;
}

const MONTHS: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  mei: 4,
  may: 4,
  jun: 5,
  jul: 6,
  agu: 7,
  aug: 7,
  sep: 8,
  okt: 9,
  oct: 9,
  nov: 10,
  des: 11,
  dec: 11,
};

export function parseTicketDate(s: unknown): Date | null {
  const m = String(s || '').match(
    /(\d{1,2})\s+([A-Za-z]{3})[a-z]*\s+(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/
  );
  if (!m) return null;
  const mo = MONTHS[m[2].toLowerCase()];
  return mo == null ? null : new Date(+m[3], mo, +m[1], +(m[4] || 0), +(m[5] || 0));
}

export const fmtDate = (d: Date): string =>
  d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });

export const isoD = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const fromIso = (v: string): Date | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || '');
  return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null;
};

export function inRange(r: TicketRow, a: Date, b: Date): boolean {
  const d = parseTicketDate(r['Date']);
  return !!d && d >= a && d < new Date(b.getFullYear(), b.getMonth(), b.getDate() + 1);
}

export function stats(list: TicketRow[]): CsatStats {
  const n = list.map(ratingOf).filter((x): x is number => x !== null);
  const c = n.length;
  const pct = (fn: (v: number) => boolean) =>
    c ? (n.filter(fn).length / c) * 100 : null;
  return {
    tot: list.length,
    c,
    avg: c ? n.reduce((x, y) => x + y, 0) / c : null,
    low: pct((x) => x <= 2),
    hi: pct((x) => x >= 4),
    dist: [1, 2, 3, 4, 5].map((k) => n.filter((x) => x === k).length),
  };
}

export function fmtAvg(a: number[]): string {
  return a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(2) : '–';
}

export function parseCSV(text: string): string[][] {
  const out: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          q = false;
        }
      } else {
        cur += c;
      }
    } else if (c === '"') {
      q = true;
    } else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n') {
      row.push(cur);
      out.push(row);
      row = [];
      cur = '';
    } else if (c !== '\r') {
      cur += c;
    }
  }
  if (cur !== '' || row.length) {
    row.push(cur);
    out.push(row);
  }
  return out;
}

export function toCSV(table: string[][]): string {
  return table
    .map((r) =>
      r
        .map((v) => {
          let s = String(v);
          if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
          return '"' + s.replace(/"/g, '""') + '"';
        })
        .join(',')
    )
    .join('\r\n');
}

export function detectCols(h: string[]): RespColMap {
  const f = (re: RegExp) => h.findIndex((x) => re.test(String(x).toLowerCase()));
  return {
    ts: f(/timestamp/),
    ticketNo: f(/ticket\s*no|nomor\s*tiket/),
    email: f(/e-?mail/),
    kode: f(/kode distributor|client\s*code/),
    nama: f(/nama distributor|client\s*name/),
    alasan: f(/alasan utama|alasan ketidakpuasan/),
    saran: f(/sebaiknya dilakukan|ditingkatkan|harapan terhadap agen/),
    role: f(/role|level akses/),
    beda: f(/agen yang berbeda|pengalaman dengan agen/),
    tahap: f(/pada tahap mana|tahap yang perlu diperbaiki/),
  };
}

export function gVal(x: FormResponse, respMap: RespColMap, key: keyof RespColMap): string {
  const i = respMap[key];
  return i >= 0 ? String(x.v[i] || '').trim() : '';
}

export function detectDateOrder(list: unknown[]): 'mdy' | 'dmy' {
  let dmy = 0;
  let mdy = 0;
  list.forEach((s) => {
    const m = String(s || '').match(/^\s*(\d{1,2})\/(\d{1,2})\/\d{4}/);
    if (!m) return;
    if (+m[1] > 12) dmy++;
    if (+m[2] > 12) mdy++;
  });
  return mdy > dmy ? 'mdy' : 'dmy';
}

export function parseRespDate(s: unknown, order: 'mdy' | 'dmy'): Date | null {
  const str = String(s || '').trim();
  let y = 0;
  let mo = 0;
  let d = 0;
  let hh = 0;
  let mi = 0;
  let m: RegExpMatchArray | null;
  if ((m = str.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2}))?/))) {
    y = +m[1];
    mo = +m[2];
    d = +m[3];
    hh = +(m[4] || 0);
    mi = +(m[5] || 0);
  } else if (
    (m = str.match(
      /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,?\s+(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*([AP]M)?)?/i
    ))
  ) {
    const a = +m[1];
    const b = +m[2];
    const us = b > 12 || (a <= 12 && order === 'mdy');
    y = +m[3];
    mo = us ? a : b;
    d = us ? b : a;
    hh = +(m[4] || 0);
    mi = +(m[5] || 0);
    if (m[6]) hh = (hh % 12) + (m[6].toUpperCase() === 'PM' ? 12 : 0);
  } else {
    return null;
  }
  const out = new Date(y, mo - 1, d, hh, mi);
  return out.getMonth() === mo - 1 && out.getDate() === d ? out : null;
}

export function splitTahap(s: string): string[] {
  return String(s || '')
    .split(/,\s*(?=Saat\s)/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isDateValidForTicket(x: FormResponse, t: TicketRow): boolean {
  const td = parseTicketDate(t['Date']);
  return !td || !x.d || x.d >= td;
}

function codeMentionedInTicket(code: string, t: TicketRow): boolean {
  if (!code || code.length < 5) return false;
  const hay = [t['Description'], t['Root Cause'], t['Resolution']]
    .map((v) => String(v || ''))
    .join(' ');
  if (!hay.trim()) return false;
  const re = new RegExp(`(?:^|[^0-9A-Za-z])${escapeRegExp(code)}(?:$|[^0-9A-Za-z])`, 'i');
  return re.test(hay);
}

function emailMatchesTicket(x: FormResponse, t: TicketRow, respMap: RespColMap): boolean {
  const respEmail = gVal(x, respMap, 'email').toLowerCase();
  if (!respEmail) return false;
  return emailsOf(t).some((e) => e.toLowerCase() === respEmail);
}

function isInternalOrParentClient(t: TicketRow): boolean {
  const code = String(t['Client Code'] || '').trim();
  const name = String(t['Client Name'] || '').toUpperCase();
  return !code || code === '15000432' || name.includes('UNILEVER');
}

function ticketNoMatches(x: FormResponse, t: TicketRow, respMap: RespColMap): boolean {
  const respTicket = gVal(x, respMap, 'ticketNo').toUpperCase();
  const rowTicket = String(t['Ticket No'] || '').trim().toUpperCase();
  return Boolean(respTicket && rowTicket && respTicket === rowTicket);
}

function matchesDirectOrMentioned(
  x: FormResponse,
  t: TicketRow,
  respMap: RespColMap
): boolean {
  const respTicket = gVal(x, respMap, 'ticketNo');
  if (respTicket) {
    return ticketNoMatches(x, t, respMap);
  }
  if (!isDateValidForTicket(x, t)) return false;
  const respCode = gVal(x, respMap, 'kode');
  const ticketCode = String(t['Client Code'] || '').trim();
  if (respCode && ticketCode === respCode) return true;
  if (respCode && emailMatchesTicket(x, t, respMap) && codeMentionedInTicket(respCode, t)) {
    return true;
  }
  return false;
}

function matchesTicketWithContext(
  x: FormResponse,
  t: TicketRow,
  respMap: RespColMap,
  allRows?: TicketRow[]
): boolean {
  if (matchesDirectOrMentioned(x, t, respMap)) return true;
  if (gVal(x, respMap, 'ticketNo')) return false;
  if (!isDateValidForTicket(x, t) || !emailMatchesTicket(x, t, respMap)) return false;

  const respCode = gVal(x, respMap, 'kode');
  const allowEmailFallback = !respCode || isInternalOrParentClient(t);
  if (!allowEmailFallback) return false;

  if (allRows && allRows.some((other) => matchesDirectOrMentioned(x, other, respMap))) {
    return false;
  }
  return true;
}

export function findMatches(
  r: TicketRow,
  resp: FormResponse[],
  respMap: RespColMap,
  allRows?: TicketRow[]
): FormResponse[] {
  if (!resp.length) return [];
  return resp
    .filter((x) => matchesTicketWithContext(x, r, respMap, allRows))
    .sort((a, b) => (b.d?.getTime() || 0) - (a.d?.getTime() || 0));
}

export function respMatchesTicket(
  x: FormResponse,
  rows: TicketRow[],
  respMap: RespColMap
): boolean {
  return rows.some((t) => matchesTicketWithContext(x, t, respMap, rows));
}

export function findMatchedTicketsForResp(
  x: FormResponse,
  rows: TicketRow[],
  respMap: RespColMap
): TicketRow[] {
  return rows.filter((t) => matchesTicketWithContext(x, t, respMap, rows));
}

export function respFingerprint(x: FormResponse, respMap: RespColMap): string {
  const ts = respMap.ts >= 0 ? String(x.v[respMap.ts] || '').trim() : '';
  const ticketNo = gVal(x, respMap, 'ticketNo').toUpperCase();
  const kode = gVal(x, respMap, 'kode');
  const email = gVal(x, respMap, 'email').toLowerCase();
  const alasan = gVal(x, respMap, 'alasan').slice(0, 60);
  const key = ticketNo
    ? `${ts}|${ticketNo}|${kode}|${email}|${alasan}`
    : `${ts}|${kode}|${email}|${alasan}`;
  return key === '|||' || key === '||||' ? `row-${x.i}` : key;
}

export function sheetRef(url: string): { id: string; gid: string } | null {
  const m = String(url).match(/\/d\/([\w-]+)/);
  const gd = String(url).match(/[#?&]gid=(\d+)/);
  return m ? { id: m[1], gid: gd ? gd[1] : '0' } : null;
}

export function gvizJsonp(ref: { id: string; gid: string }): Promise<string[][]> {
  return new Promise((res, rej) => {
    const cb = '__gv' + Date.now() + Math.floor(Math.random() * 1000);
    const s = document.createElement('script');
    const win = window as unknown as Record<string, unknown>;
    const cleanup = () => {
      clearTimeout(timer);
      delete win[cb];
      s.remove();
    };
    const timer = setTimeout(() => {
      cleanup();
      rej(new Error('timeout'));
    }, 15000);

    win[cb] = (o: {
      status?: string;
      table?: {
        cols: Array<{ label?: string; id?: string }>;
        rows: Array<{ c?: Array<{ f?: unknown; v?: unknown } | null> }>;
      };
    }) => {
      cleanup();
      if (!o || o.status !== 'ok' || !o.table) {
        rej(new Error('respons tidak valid'));
        return;
      }
      const head = o.table.cols.map((c) => String(c.label || c.id || ''));
      const body = o.table.rows.map((r) =>
        head.map((_, i) => {
          const c = (r.c || [])[i];
          return c ? String(c.f != null ? c.f : c.v == null ? '' : c.v) : '';
        })
      );
      res([head].concat(body));
    };
    s.onerror = () => {
      cleanup();
      rej(new Error('script gagal dimuat'));
    };
    s.src = `https://docs.google.com/spreadsheets/d/${ref.id}/gviz/tq?tqx=out:json;responseHandler:${cb}&headers=1&gid=${ref.gid}`;
    document.head.appendChild(s);
  });
}

export function shrinkImage(file: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const m = new Image();
    m.onload = () => {
      const s = Math.min(1, 1280 / m.width, 720 / m.height);
      const c = document.createElement('canvas');
      c.width = Math.round(m.width * s);
      c.height = Math.round(m.height * s);
      const x = c.getContext('2d');
      if (!x) {
        URL.revokeObjectURL(url);
        rej(new Error('Canvas tidak didukung'));
        return;
      }
      x.fillStyle = '#fff';
      x.fillRect(0, 0, c.width, c.height);
      x.drawImage(m, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      res(c.toDataURL('image/jpeg', 0.72));
    };
    m.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error('bukan gambar'));
    };
    m.src = url;
  });
}

export function escHtml(s: unknown): string {
  return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => {
    return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' } as Record<string, string>)[c];
  });
}

export function summaryRows(
  rows: TicketRow[],
  period: DateRange | null,
  target: number,
  statuses: Record<string, TicketStatus>,
  sent: Record<string, string>
): Array<[string, string | number]> {
  const list = period ? rows.filter((r) => inRange(r, period.a, period.b)) : rows;
  const s = stats(list);
  const ag = new Map<string, number[]>();
  list.forEach((r) => {
    const a = String(r['Resolver'] || '').trim() || '(kosong)';
    if (!ag.has(a)) ag.set(a, []);
    const n = ratingOf(r);
    if (n !== null) ag.get(a)!.push(n);
  });
  const st = (k: TicketStatus) =>
    list.filter((r) => statusOf(r, statuses, sent) === k).length;
  return [
    ['Periode', period ? `${fmtDate(period.a)} – ${fmtDate(period.b)}` : 'Semua data'],
    ['Total tiket', s.tot],
    ['Tiket berating', s.c],
    [
      'Rata-rata CSAT',
      s.avg == null ? '–' : `${s.avg.toFixed(2)} (target ${target.toFixed(1)})`,
    ],
    ['Rating ≤ 2', s.low == null ? '–' : `${s.low.toFixed(1)}%`],
    ['Rating ≥ 4', s.hi == null ? '–' : `${s.hi.toFixed(1)}%`],
    ['Sebaran 1–5', s.dist.join(' / ')],
    [
      'Status Belum / Dikirim / Dibalas / Selesai',
      STATUSES.map(st).join(' / '),
    ],
    ...[...ag.entries()]
      .sort((a, b) => b[1].length - a[1].length)
      .map(([a, n]): [string, string] => [
        `Agent ${a}`,
        `${n.length} berating · rata-rata ${fmtAvg(n)}`,
      ]),
  ];
}

export function printReportViaIframe(html: string): boolean {
  try {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!doc || !iframe.contentWindow) {
      iframe.remove();
      return false;
    }
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch {
        // ignore
      }
      setTimeout(() => {
        iframe.remove();
      }, 1500);
    }, 300);
    return true;
  } catch {
    return false;
  }
}

export function openExternalLink(url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  a.remove();
}

export function buildPrefilledFormUrl(
  row: TicketRow,
  embedded = false,
  customFormUrl?: string
): string {
  const baseUrl = normalizeFormUrl(customFormUrl);
  const isDefaultForm = baseUrl.includes(
    '1FAIpQLSf9zKoDr8Z3SnoHGF--KDrEdZg8_cL99uipSMck5TAGmdqA8g'
  );
  try {
    const u = new URL(baseUrl);
    if (isDefaultForm) {
      if (embedded) u.searchParams.set('embedded', 'true');
      u.searchParams.set('usp', 'pp_url');
      const code = String(row['Client Code'] || '').trim();
      const name = String(row['Client Name'] || '').trim();
      if (code) u.searchParams.set('entry.1086124494', code);
      if (name) u.searchParams.set('entry.1661214119', name);
      return u.toString();
    }
    if (embedded && /docs\.google\.com\/forms/i.test(u.hostname + u.pathname)) {
      u.searchParams.set('embedded', 'true');
    }
    return u.toString();
  } catch {
    return baseUrl || FORM_URL;
  }
}

export interface BuildSnapshotParams {
  label: string;
  rows: TicketRow[];
  sourceName: string;
  period: DateRange | null;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  resp: FormResponse[];
  respMap: RespColMap;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays?: string[];
}

export function buildPeriodSnapshot(params: BuildSnapshotParams): PeriodSnapshot {
  const {
    label,
    rows,
    sourceName,
    period,
    statuses,
    sent,
    resp,
    respMap,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly,
    slaHolidays = [],
  } = params;
  const holidaySet = toHolidaySet(slaHolidays);
  const base = period ? rows.filter((r) => inRange(r, period.a, period.b)) : rows;
  const s = stats(base);
  const lowCount = base.filter((r) => {
    const n = ratingOf(r);
    return n !== null && n <= 2;
  }).length;
  let doneCount = 0;
  let slaBreachCount = 0;
  let formResponseCount = 0;
  const topicMap = new Map<string, number>();

  base.forEach((r) => {
    const st = statusOf(r, statuses, sent);
    if (st === 'Dibalas' || st === 'Selesai') doneCount += 1;
    if (
      getTicketSlaInfo(
        r,
        statuses,
        sent,
        slaHoursThreshold,
        slaWorkingHoursOnly,
        holidaySet || undefined,
        slaRating1Hours
      ).breached
    ) {
      slaBreachCount += 1;
    }
    if (resp.length > 0 && findMatches(r, resp, respMap, rows).length > 0) {
      formResponseCount += 1;
    }
    const n = ratingOf(r);
    if (n !== null && n <= 3) {
      const answerText = [r['CSAT Answer'], r['Description']].filter(Boolean).join(' ');
      classifyComplaintTopics(answerText).forEach((topic) => {
        topicMap.set(topic, (topicMap.get(topic) || 0) + 1);
      });
    }
  });

  const topTopics = [...topicMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .filter(([t], _, arr) => t !== 'Lainnya / Umum' || arr.length <= 1)
    .slice(0, 3)
    .map(([topic, count]) => ({ topic, count }));

  return {
    id: `snap-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: label.trim() || (period ? `${fmtDate(period.a)} – ${fmtDate(period.b)}` : sourceName),
    savedAt: new Date().toISOString(),
    sourceName,
    periodLabel: period ? `${fmtDate(period.a)} – ${fmtDate(period.b)}` : 'Semua data',
    total: s.tot,
    ratedCount: s.c,
    avgRating: s.avg,
    lowCount,
    lowPct: s.low,
    highPct: s.hi,
    doneCount,
    donePct: s.tot > 0 ? Math.round((doneCount / s.tot) * 100) : 0,
    slaBreachCount,
    formResponseCount,
    topTopics,
  };
}

export interface DailyDigestParams {
  rows: TicketRow[];
  sourceName: string;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  followUpDue?: Record<string, string>;
  escalations?: Record<string, TicketEscalation>;
  optOuts?: Record<string, TicketOptOut>;
  resp: FormResponse[];
  respMap: RespColMap;
  target: number;
  fuDaysThreshold: number;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly?: boolean;
  slaHolidays?: string[];
  rootCauses?: Record<string, TicketRootCause>;
  assignees?: Record<string, string>;
}

export function buildDailyDigestText(params: DailyDigestParams): string {
  const {
    rows,
    sourceName,
    statuses,
    sent,
    followUpDue = {},
    escalations = {},
    optOuts = {},
    resp,
    respMap,
    target,
    fuDaysThreshold,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly = true,
    slaHolidays = [],
  } = params;
  const holidaySet = toHolidaySet(slaHolidays);

  const now = new Date();
  const dateLabel = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')} WIB`;

  const summaryStats = stats(rows);
  const counts: Record<TicketStatus, number> = {
    Belum: 0,
    Dikirim: 0,
    Dibalas: 0,
    Selesai: 0,
  };
  let lowCount = 0;
  let needFuCount = 0;
  let slaBreachCount = 0;
  let dueTodayCount = 0;
  let formFilledCount = 0;
  let activeEscalationCount = 0;
  let optOutCount = 0;

  const topicMap = new Map<string, number>();
  const urgentList: Array<{
    ticketNo: string;
    code: string;
    name: string;
    rating: number | null;
    status: TicketStatus;
    slaBreached: boolean;
    elapsedHours: number;
  }> = [];

  rows.forEach((r) => {
    const k = r['Ticket No'];
    const st = statusOf(r, statuses, sent);
    counts[st] = (counts[st] || 0) + 1;

    const isOptOut = Boolean(optOuts[k]);
    if (isOptOut) optOutCount += 1;
    if (escalations[k] && !escalations[k].resolved) activeEscalationCount += 1;

    const n = ratingOf(r);
    if (n !== null && n <= 2) lowCount += 1;
    if (needFu(r, statuses, sent, fuDaysThreshold, optOuts)) needFuCount += 1;
    if (!isOptOut && st !== 'Selesai' && parseFollowUpDueStatus(followUpDue[k])?.isDueOrOverdue) {
      dueTodayCount += 1;
    }

    const sla = getTicketSlaInfo(
      r,
      statuses,
      sent,
      slaHoursThreshold,
      slaWorkingHoursOnly,
      holidaySet || undefined,
      slaRating1Hours
    );
    if (!isOptOut && sla.breached) slaBreachCount += 1;

    if (resp.length > 0 && findMatches(r, resp, respMap, rows).length > 0) {
      formFilledCount += 1;
    }

    if (n !== null && n <= 3) {
      const answerText = [r['CSAT Answer'], r['Description']].filter(Boolean).join(' ');
      classifyComplaintTopics(answerText).forEach((topic) => {
        topicMap.set(topic, (topicMap.get(topic) || 0) + 1);
      });
    }

    if (!isOptOut && (st === 'Belum' || st === 'Dikirim')) {
      if (sla.breached || (n !== null && n <= 2)) {
        urgentList.push({
          ticketNo: r['Ticket No'],
          code: r['Client Code'] || '-',
          name: r['Client Name'] || '',
          rating: n,
          status: st,
          slaBreached: sla.breached,
          elapsedHours: sla.elapsedHours ?? 0,
        });
      }
    }
  });

  const doneCount = counts.Dibalas + counts.Selesai;
  const donePct = rows.length ? Math.round((doneCount / rows.length) * 100) : 0;

  const topTopics = [...topicMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .filter(([t], _, arr) => t !== 'Lainnya / Umum' || arr.length <= 1)
    .slice(0, 3);

  urgentList.sort((a, b) => {
    if (a.slaBreached !== b.slaBreached) return a.slaBreached ? -1 : 1;
    const ar = a.rating ?? 99;
    const br = b.rating ?? 99;
    if (ar !== br) return ar - br;
    return b.elapsedHours - a.elapsedHours;
  });

  const r1Val = slaRating1Hours ?? slaHoursThreshold;
  const slaLabel =
    r1Val !== slaHoursThreshold
      ? `R1 >${r1Val}j · R2 >${slaHoursThreshold}j${slaWorkingHoursOnly ? ' kerja' : ''}`
      : `>${slaHoursThreshold} jam${slaWorkingHoursOnly ? ' kerja' : ''}`;

  const lines: string[] = [
    '*REKAP EVALUASI CSAT HARIAN L1 DMS*',
    `Tanggal: ${dateLabel} · ${timeLabel}`,
    `Sumber: ${sourceName || 'Dataset CSAT'}`,
    '',
    '*Ringkasan Skor & Volume*',
    `• Total Tiket: ${summaryStats.tot} (${summaryStats.c} berating)`,
    `• Rata-rata CSAT: ${summaryStats.avg != null ? summaryStats.avg.toFixed(2) : '–'} / 5.00 (Target ${target.toFixed(1)})`,
    `• Rating Rendah (≤ 2): ${lowCount} tiket${summaryStats.low != null ? ` (${summaryStats.low.toFixed(1)}%)` : ''}`,
    '',
    '*Progres Tindak Lanjut*',
    `• Selesai: ${counts.Selesai} | Dibalas: ${counts.Dibalas} | Dikirim: ${counts.Dikirim} | Belum: ${counts.Belum}`,
    `• Penyelesaian (Dibalas + Selesai): ${doneCount}/${rows.length} (${donePct}%)`,
    `• Perlu Follow-up (>${fuDaysThreshold} hr): ${needFuCount} tiket`,
    ...(dueTodayCount > 0 ? [`• Jadwal Follow-up Jatuh Tempo: ${dueTodayCount} tiket`] : []),
    `• Lewat SLA (${slaLabel}): ${slaBreachCount} tiket`,
    ...(activeEscalationCount > 0 ? [`• Dieskalasi L2/Supervisor (Aktif): ${activeEscalationCount} kasus`] : []),
    ...(optOutCount > 0 ? [`• Opt-Out / Jangan Hubungi: ${optOutCount} tiket`] : []),
    `• Sudah Isi Google Form: ${resp.length ? `${formFilledCount} tiket` : 'Belum dimuat'}`,
  ];

  if (topTopics.length > 0) {
    lines.push('', '*Topik Keluhan Terbanyak (Rating ≤ 3)*');
    topTopics.forEach(([topic, count], idx) => {
      lines.push(`${idx + 1}. ${topic} (${count} tiket)`);
    });
  }

  if (urgentList.length > 0) {
    lines.push('', `*Prioritas Tindak Lanjut (${Math.min(5, urgentList.length)} dari ${urgentList.length})*`);
    urgentList.slice(0, 5).forEach((item) => {
      const ratingTag = item.rating !== null ? `Rating ${item.rating}★` : 'Tanpa rating';
      const slaTag = item.slaBreached ? ' · Lewat SLA' : '';
      lines.push(
        `• ${item.ticketNo} · ${item.code}${item.name ? ` (${item.name})` : ''} — ${ratingTag}, ${item.status}${slaTag}`
      );
    });
  }

  return lines.join('\n');
}

export function getBackupKeys(): string[] {
  return [
    STORAGE_KEYS.SENT,
    STORAGE_KEYS.STATUS,
    STORAGE_KEYS.NOTE,
    STORAGE_KEYS.DATA,
    STORAGE_KEYS.TPL,
    STORAGE_KEYS.TPL_R,
    STORAGE_KEYS.TPL_FU,
    STORAGE_KEYS.TPL_REMINDER,
    STORAGE_KEYS.TPL_EMAIL_SUBJ,
    STORAGE_KEYS.TPL_EMAIL_BODY,
    STORAGE_KEYS.VIA,
    STORAGE_KEYS.PHONE,
    STORAGE_KEYS.NAME,
    STORAGE_KEYS.CLIENT_CONTACTS,
    STORAGE_KEYS.ASSIGNEE,
    STORAGE_KEYS.PIC_NAME,
    STORAGE_KEYS.ESCALATIONS,
    STORAGE_KEYS.OPTOUTS,
    STORAGE_KEYS.ROOT_CAUSES,
    STORAGE_KEYS.THEME,
    STORAGE_KEYS.BANNER,
    STORAGE_KEYS.GITHUB_BANNERS,
    STORAGE_KEYS.FORM_URL,
    STORAGE_KEYS.RESP_URL,
    STORAGE_KEYS.TARGET,
    STORAGE_KEYS.SLA_HOURS,
    STORAGE_KEYS.SLA_R1_HOURS,
    STORAGE_KEYS.SLA_WORK_HOURS,
    STORAGE_KEYS.SLA_HOLIDAYS,
    STORAGE_KEYS.FU_SCHEDULE,
    STORAGE_KEYS.SNAPSHOTS,
    STORAGE_KEYS.QUICK_SNIPPETS,
    STORAGE_KEYS.SAVED_FILTER_VIEWS,
    STORAGE_KEYS.RESP_POLL_INTERVAL,
    STORAGE_KEYS.HISTORY,
  ];
}

export function makeBackup(): {
  app: string;
  version: number;
  saved: string;
  items: Record<string, string>;
} {
  const items: Record<string, string> = {};
  getBackupKeys().forEach((k) => {
    try {
      const v = localStorage.getItem(k);
      if (v !== null) items[k] = v;
    } catch {
      // ignore
    }
  });
  return {
    app: 'csat-l1dms',
    version: 1,
    saved: new Date().toISOString(),
    items,
  };
}

export function applyBackup(text: string): void {
  const b = JSON.parse(text);
  if (!b || b.app !== 'csat-l1dms') {
    throw new Error('bukan file cadangan dashboard ini');
  }

  // Support Google Drive dataset JSON format (version 2)
  if (Array.isArray(b.rows)) {
    const items: Record<string, string> = {};
    items[STORAGE_KEYS.DATA] = JSON.stringify({
      name: typeof b.sourceName === 'string' && b.sourceName ? b.sourceName : 'Drive Restore.json',
      rows: b.rows,
    });
    if (b.workspace && typeof b.workspace === 'object') {
      const w = b.workspace as Record<string, unknown>;
      if (w.statuses) items[STORAGE_KEYS.STATUS] = JSON.stringify(w.statuses);
      if (w.notes) items[STORAGE_KEYS.NOTE] = JSON.stringify(w.notes);
      if (w.sent) items[STORAGE_KEYS.SENT] = JSON.stringify(w.sent);
      if (w.via) items[STORAGE_KEYS.VIA] = JSON.stringify(w.via);
      if (w.phones) items[STORAGE_KEYS.PHONE] = JSON.stringify(w.phones);
      if (w.names) items[STORAGE_KEYS.NAME] = JSON.stringify(w.names);
      if (w.clientContacts && typeof w.clientContacts === 'object') {
        items[STORAGE_KEYS.CLIENT_CONTACTS] = JSON.stringify(w.clientContacts);
      }
      if (w.assignees && typeof w.assignees === 'object') {
        items[STORAGE_KEYS.ASSIGNEE] = JSON.stringify(w.assignees);
      }
      if (w.escalations && typeof w.escalations === 'object') {
        items[STORAGE_KEYS.ESCALATIONS] = JSON.stringify(w.escalations);
      }
      if (w.optOuts && typeof w.optOuts === 'object') {
        items[STORAGE_KEYS.OPTOUTS] = JSON.stringify(w.optOuts);
      }
      if (w.rootCauses && typeof w.rootCauses === 'object') {
        items[STORAGE_KEYS.ROOT_CAUSES] = JSON.stringify(w.rootCauses);
      }
      if (typeof w.template === 'string') items[STORAGE_KEYS.TPL] = w.template;
      if (w.tplR) items[STORAGE_KEYS.TPL_R] = JSON.stringify(w.tplR);
      if (typeof w.tplFollowup === 'string') items[STORAGE_KEYS.TPL_FU] = w.tplFollowup;
      if (typeof w.tplReminder === 'string') items[STORAGE_KEYS.TPL_REMINDER] = w.tplReminder;
      if (w.tplEmail && typeof w.tplEmail === 'object') {
        const em = w.tplEmail as { subject?: unknown; body?: unknown };
        if (typeof em.subject === 'string') items[STORAGE_KEYS.TPL_EMAIL_SUBJ] = em.subject;
        if (typeof em.body === 'string') items[STORAGE_KEYS.TPL_EMAIL_BODY] = em.body;
      }
      if (w.theme) items[STORAGE_KEYS.THEME] = JSON.stringify(w.theme);
      if (typeof w.formUrl === 'string' && w.formUrl.trim()) {
        items[STORAGE_KEYS.FORM_URL] = normalizeFormUrl(w.formUrl);
      }
      if (typeof w.respUrl === 'string') {
        items[STORAGE_KEYS.RESP_URL] = normalizeRespSheetUrl(w.respUrl);
      }
      if (typeof w.target === 'number') items[STORAGE_KEYS.TARGET] = String(w.target);
      if (typeof w.slaHours === 'number') items[STORAGE_KEYS.SLA_HOURS] = String(w.slaHours);
      if (typeof w.slaRating1Hours === 'number') items[STORAGE_KEYS.SLA_R1_HOURS] = String(w.slaRating1Hours);
      if (typeof w.slaWorkingHoursOnly === 'boolean') {
        items[STORAGE_KEYS.SLA_WORK_HOURS] = w.slaWorkingHoursOnly ? '1' : '0';
      }
      if (Array.isArray(w.slaHolidays)) {
        items[STORAGE_KEYS.SLA_HOLIDAYS] = JSON.stringify(w.slaHolidays);
      }
      if (w.followUpDue && typeof w.followUpDue === 'object') {
        items[STORAGE_KEYS.FU_SCHEDULE] = JSON.stringify(w.followUpDue);
      }
      if (Array.isArray(w.periodSnapshots)) {
        items[STORAGE_KEYS.SNAPSHOTS] = JSON.stringify(w.periodSnapshots);
      }
      if (Array.isArray(w.quickSnippets)) {
        items[STORAGE_KEYS.QUICK_SNIPPETS] = JSON.stringify(w.quickSnippets);
      }
      if (w.history) items[STORAGE_KEYS.HISTORY] = JSON.stringify(w.history);
    }
    try {
      Object.entries(items).forEach(([k, v]) => localStorage.setItem(k, v));
    } catch {
      throw new Error('penyimpanan browser penuh atau diblokir');
    }
    return;
  }

  if (!b.items || typeof b.items !== 'object') {
    throw new Error('bukan file cadangan dashboard ini');
  }
  const plain = [
    STORAGE_KEYS.TPL,
    STORAGE_KEYS.TPL_FU,
    STORAGE_KEYS.TPL_REMINDER,
    STORAGE_KEYS.TPL_EMAIL_SUBJ,
    STORAGE_KEYS.TPL_EMAIL_BODY,
    STORAGE_KEYS.FORM_URL,
    STORAGE_KEYS.RESP_URL,
    STORAGE_KEYS.TARGET,
    STORAGE_KEYS.SLA_HOURS,
    STORAGE_KEYS.SLA_R1_HOURS,
    STORAGE_KEYS.SLA_WORK_HOURS,
    STORAGE_KEYS.PIC_NAME,
  ] as string[];
  const keys = getBackupKeys();
  keys.forEach((k) => {
    const v = b.items[k];
    if (v === undefined) return;
    if (typeof v !== 'string') throw new Error('isi cadangan rusak');
    if (!plain.includes(k)) JSON.parse(v);
  });
  const before = makeBackup().items;
  const write = (items: Record<string, string>) =>
    keys.forEach((k) => {
      if (items[k] === undefined) localStorage.removeItem(k);
      else localStorage.setItem(k, items[k]);
    });
  try {
    write(b.items);
  } catch {
    try {
      keys.forEach((k) => localStorage.removeItem(k));
      write(before);
    } catch {
      // ignore
    }
    throw new Error('penyimpanan browser penuh atau diblokir');
  }
}

export function getStorageStats(): {
  items: Array<[string, number]>;
  total: number;
  pct: number;
  limit: number;
} {
  let items: Array<[string, number]> = [];
  let total = 0;
  try {
    items = Object.keys(localStorage).map((k) => [
      k,
      (localStorage.getItem(k) || '').length + k.length,
    ]);
  } catch {
    items = [];
  }
  items.forEach((x) => {
    total += x[1];
  });
  items.sort((a, b) => b[1] - a[1]);
  const limit = 5000000;
  const pct = Math.min(100, Math.round((total / limit) * 100));
  return { items, total, pct, limit };
}

export function formatKB(bytes: number): string {
  return (bytes / 1024).toFixed(bytes > 10240 ? 0 : 1) + ' KB';
}

export function computeUploadMergeDiff(
  currentRows: TicketRow[],
  incomingRows: TicketRow[],
  fileName: string
): UploadMergeAnalysis {
  const existingKeys = new Set(
    currentRows.map((r) => String(r['Ticket No'] || '').trim().toUpperCase()).filter(Boolean)
  );
  const seenIncoming = new Set<string>();
  const newRows: TicketRow[] = [];
  let matchedCount = 0;
  let duplicateIncomingCount = 0;

  incomingRows.forEach((r) => {
    const k = String(r['Ticket No'] || '').trim().toUpperCase();
    if (!k) return;
    if (seenIncoming.has(k)) {
      duplicateIncomingCount += 1;
      return;
    }
    seenIncoming.add(k);
    if (existingKeys.has(k)) {
      matchedCount += 1;
    } else {
      newRows.push(r);
    }
  });

  const existingOnlyCount = Math.max(0, existingKeys.size - matchedCount);
  return {
    fileName,
    incomingRows,
    newRows,
    matchedCount,
    existingOnlyCount,
    duplicateIncomingCount,
  };
}

export function mergeTicketDatasets(
  currentRows: TicketRow[],
  incomingRows: TicketRow[],
  options: { updateExisting: boolean; prependNew: boolean }
): TicketRow[] {
  const incomingByKey = new Map<string, TicketRow>();
  const newRows: TicketRow[] = [];
  const existingKeys = new Set(
    currentRows.map((r) => String(r['Ticket No'] || '').trim().toUpperCase()).filter(Boolean)
  );
  const seenIncoming = new Set<string>();

  incomingRows.forEach((r) => {
    const k = String(r['Ticket No'] || '').trim().toUpperCase();
    if (!k || seenIncoming.has(k)) return;
    seenIncoming.add(k);
    incomingByKey.set(k, r);
    if (!existingKeys.has(k)) {
      newRows.push(r);
    }
  });

  const baseUpdated = options.updateExisting
    ? currentRows.map((r) => {
        const k = String(r['Ticket No'] || '').trim().toUpperCase();
        const inc = incomingByKey.get(k);
        return inc ? { ...r, ...inc } : r;
      })
    : currentRows.slice();

  const merged = options.prependNew ? [...newRows, ...baseUpdated] : [...baseUpdated, ...newRows];
  return merged.map((r, idx) => ({ ...r, No: String(idx + 1) }));
}

const AUDIT_TYPE_LABELS: Record<string, string> = {
  phone_call: 'Panggilan Telepon',
  wa_sent: 'WA Terkirim',
  wa_followup: 'Follow-up WA',
  wa_reminder: 'Reminder WA',
  email_sent: 'Email Terkirim',
  status_changed: 'Ubah Status',
  note_updated: 'Catatan / Jadwal',
  bulk_status: 'Status Massal',
  bulk_note: 'Catatan Massal',
  assigned: 'Penugasan PIC',
  escalated: 'Eskalasi L2/Supervisor',
  optout_changed: 'Status Opt-Out',
  root_cause_updated: 'Root Cause & Action Plan',
};

function parseActivitySortValue(at: string): number {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/.exec(String(at || '').trim());
  if (!m) return 0;
  return new Date(+m[3], +m[2] - 1, +m[1], +m[4], +m[5]).getTime();
}

export function buildAuditTrailRows(params: {
  rows: TicketRow[];
  history: Record<string, TicketActivityEntry[]>;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  via: Record<string, string>;
  assignees: Record<string, string>;
  escalations: Record<string, TicketEscalation>;
  optOuts: Record<string, TicketOptOut>;
  rootCauses?: Record<string, TicketRootCause>;
}): string[][] {
  const {
    rows,
    history,
    statuses,
    sent,
    via,
    assignees,
    escalations,
    optOuts,
    rootCauses = {},
  } = params;
  const rowMap = new Map<string, TicketRow>();
  rows.forEach((r) => rowMap.set(r['Ticket No'], r));

  const header = [
    'Waktu Aktivitas',
    'Ticket No',
    'Kode Distributor',
    'Nama Distributor',
    'Agent L1',
    'PIC Penanggung Jawab',
    'Jenis Aktivitas',
    'Pelaku',
    'Detail Aktivitas',
    'Status Terkini',
    'Kanal Kirim',
    'Status Eskalasi',
    'Status Opt-Out',
    'Kategori Masalah (Root Cause)',
    'Action Plan & Progres',
  ];

  const items: Array<{ sortTs: number; cols: string[] }> = [];
  const allTicketNos = new Set<string>([
    ...Object.keys(history),
    ...Object.keys(assignees),
    ...Object.keys(escalations),
    ...Object.keys(optOuts),
    ...Object.keys(rootCauses),
  ]);

  allTicketNos.forEach((ticketNo) => {
    const r = rowMap.get(ticketNo);
    const entries = history[ticketNo] || [];
    const curStatus = r ? statusOf(r, statuses, sent) : statuses[ticketNo] || (sent[ticketNo] ? 'Dikirim' : 'Belum');
    const channel = via[ticketNo] ? 'Email' : sent[ticketNo] ? 'WA' : '';
    const esc = escalations[ticketNo];
    const escLabel = esc ? `${esc.level}${esc.resolved ? ' (Selesai)' : ' (Aktif)'}` : '';
    const opt = optOuts[ticketNo];
    const optLabel = opt ? `Opt-Out: ${opt.reason}` : '';
    const rc = rootCauses[ticketNo];
    const rcCategory = rc ? rc.category : '';
    const rcAction = rc
      ? `[${rc.internalStatus}] ${rc.actionPlan || '(Belum ada action plan)'}`
      : '';
    const pic = assignees[ticketNo] || '';
    const clientCode = r?.['Client Code'] || '';
    const clientName = r?.['Client Name'] || '';
    const agent = r?.['Resolver'] || '';

    if (entries.length > 0) {
      entries.forEach((e) => {
        items.push({
          sortTs: parseActivitySortValue(e.at),
          cols: [
            e.at || '',
            ticketNo,
            clientCode,
            clientName,
            agent,
            pic,
            AUDIT_TYPE_LABELS[e.type] || e.type,
            e.actorName || pic || '',
            e.detail || '',
            curStatus,
            channel,
            escLabel,
            optLabel,
            rcCategory,
            rcAction,
          ],
        });
      });
    } else if (pic || esc || opt || rc) {
      items.push({
        sortTs: 0,
        cols: [
          esc?.escalatedAt || opt?.markedAt || rc?.updatedAt || sent[ticketNo] || '',
          ticketNo,
          clientCode,
          clientName,
          agent,
          pic,
          'Status Operasional',
          esc?.escalatedBy || opt?.markedBy || rc?.updatedBy || pic || '',
          [pic ? `PIC: ${pic}` : '', escLabel, optLabel, rcCategory ? `Root Cause: ${rcCategory}` : '']
            .filter(Boolean)
            .join(' · '),
          curStatus,
          channel,
          escLabel,
          optLabel,
          rcCategory,
          rcAction,
        ],
      });
    }
  });

  items.sort((a, b) => b.sortTs - a.sortTs);
  return [header, ...items.map((x) => x.cols)];
}

/* ===== v3.0 Operational & Analytics Engines ===== */

export interface AutoDistributeOptions {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  assignees: Record<string, string>;
  optOuts: Record<string, TicketOptOut>;
  pics: string[];
  onlyUnassigned?: boolean;
  prioritizeLowAndSla?: boolean;
  slaHoursThreshold?: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly?: boolean;
  slaHolidays?: string[];
}

export interface AutoDistributePlanResult {
  assignments: Array<{ row: TicketRow; pic: string; prevPic: string }>;
  perPicAdded: Record<string, number>;
  perPicAfterTotal: Record<string, number>;
  eligibleCount: number;
}

export function autoDistributePicPlan(opts: AutoDistributeOptions): AutoDistributePlanResult {
  const {
    rows,
    statuses,
    sent,
    assignees,
    optOuts,
    pics,
    onlyUnassigned = true,
    prioritizeLowAndSla = true,
    slaHoursThreshold = 24,
    slaRating1Hours,
    slaWorkingHoursOnly = true,
    slaHolidays = [],
  } = opts;

  const cleanPics = Array.from(new Set(pics.map((p) => p.trim()).filter(Boolean)));
  if (cleanPics.length === 0) {
    return { assignments: [], perPicAdded: {}, perPicAfterTotal: {}, eligibleCount: 0 };
  }

  const holidaySet = toHolidaySet(slaHolidays);
  const currentLoad: Record<string, number> = {};
  cleanPics.forEach((p) => {
    currentLoad[p] = 0;
  });

  rows.forEach((r) => {
    const k = r['Ticket No'];
    const st = statusOf(r, statuses, sent);
    const pic = String(assignees[k] || '').trim();
    if (pic && currentLoad[pic] !== undefined && st !== 'Selesai' && !optOuts[k]) {
      currentLoad[pic] += 1;
    }
  });

  const candidates = rows.filter((r) => {
    const k = r['Ticket No'];
    if (optOuts[k]) return false;
    const st = statusOf(r, statuses, sent);
    if (st === 'Selesai' || st === 'Dibalas') return false;
    if (onlyUnassigned && String(assignees[k] || '').trim()) return false;
    return true;
  });

  const sortedCandidates = candidates.slice().sort((a, b) => {
    if (prioritizeLowAndSla) {
      const slaA = getTicketSlaInfo(
        a,
        statuses,
        sent,
        slaHoursThreshold,
        slaWorkingHoursOnly,
        holidaySet || undefined,
        slaRating1Hours
      ).breached;
      const slaB = getTicketSlaInfo(
        b,
        statuses,
        sent,
        slaHoursThreshold,
        slaWorkingHoursOnly,
        holidaySet || undefined,
        slaRating1Hours
      ).breached;
      if (slaA !== slaB) return slaA ? -1 : 1;
      const ra = ratingOf(a) ?? 99;
      const rb = ratingOf(b) ?? 99;
      if (ra !== rb) return ra - rb;
    }
    const da = parseTicketDate(a['Date'])?.getTime() || 0;
    const db = parseTicketDate(b['Date'])?.getTime() || 0;
    return db - da;
  });

  const perPicAdded: Record<string, number> = {};
  const perPicAfterTotal: Record<string, number> = { ...currentLoad };
  cleanPics.forEach((p) => {
    perPicAdded[p] = 0;
  });

  const assignments: Array<{ row: TicketRow; pic: string; prevPic: string }> = [];
  sortedCandidates.forEach((r) => {
    // Pick PIC with lowest current load (round-robin balanced by active workload)
    let chosen = cleanPics[0];
    let minLoad = perPicAfterTotal[chosen] ?? 0;
    for (let idx = 1; idx < cleanPics.length; idx++) {
      const candidatePic = cleanPics[idx];
      const load = perPicAfterTotal[candidatePic] ?? 0;
      if (load < minLoad) {
        minLoad = load;
        chosen = candidatePic;
      }
    }
    assignments.push({
      row: r,
      pic: chosen,
      prevPic: String(assignees[r['Ticket No']] || '').trim(),
    });
    perPicAdded[chosen] = (perPicAdded[chosen] || 0) + 1;
    perPicAfterTotal[chosen] = (perPicAfterTotal[chosen] || 0) + 1;
  });

  return {
    assignments,
    perPicAdded,
    perPicAfterTotal,
    eligibleCount: sortedCandidates.length,
  };
}

export function computeDistributorHealth(params: {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  escalations?: Record<string, TicketEscalation>;
  optOuts?: Record<string, TicketOptOut>;
  resp: FormResponse[];
  respMap: RespColMap;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays?: string[];
}): DistributorHealthRow[] {
  const {
    rows,
    statuses,
    sent,
    escalations = {},
    optOuts = {},
    resp,
    respMap,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly,
    slaHolidays = [],
  } = params;

  const holidaySet = toHolidaySet(slaHolidays);
  const groups = new Map<
    string,
    {
      clientCode: string;
      clientName: string;
      tickets: TicketRow[];
    }
  >();

  rows.forEach((r) => {
    const code = normalizeClientCodeKey(r['Client Code']) || '(TANPA KODE)';
    const existing = groups.get(code);
    if (!existing) {
      groups.set(code, {
        clientCode: String(r['Client Code'] || '').trim() || code,
        clientName: String(r['Client Name'] || '').trim(),
        tickets: [r],
      });
    } else {
      existing.tickets.push(r);
      if (!existing.clientName && r['Client Name']) {
        existing.clientName = String(r['Client Name']).trim();
      }
    }
  });

  const out: DistributorHealthRow[] = [];
  groups.forEach((g) => {
    const ratings: number[] = [];
    let lowRatingCount = 0;
    let unresolvedCount = 0;
    let slaBreachCount = 0;
    let activeEscalationCount = 0;
    let optOutCount = 0;
    let formFilledCount = 0;
    let latestTs = 0;
    let latestTicketDate = '';

    g.tickets.forEach((r) => {
      const k = r['Ticket No'];
      const st = statusOf(r, statuses, sent);
      const isOpt = Boolean(optOuts[k]);
      if (isOpt) optOutCount += 1;
      const esc = escalations[k];
      if (esc && !esc.resolved) activeEscalationCount += 1;
      if (st === 'Belum' || st === 'Dikirim') unresolvedCount += 1;

      const n = ratingOf(r);
      if (n !== null) {
        ratings.push(n);
        if (n <= 2) lowRatingCount += 1;
      }

      if (
        !isOpt &&
        getTicketSlaInfo(
          r,
          statuses,
          sent,
          slaHoursThreshold,
          slaWorkingHoursOnly,
          holidaySet || undefined,
          slaRating1Hours
        ).breached
      ) {
        slaBreachCount += 1;
      }

      if (resp.length > 0 && findMatches(r, resp, respMap, rows).length > 0) {
        formFilledCount += 1;
      }

      const d = parseTicketDate(r['Date']);
      if (d && d.getTime() >= latestTs) {
        latestTs = d.getTime();
        latestTicketDate = r['Date'] || '';
      }
    });

    const avgRating = ratings.length
      ? ratings.reduce((sum, v) => sum + v, 0) / ratings.length
      : null;

    // Composite risk score prioritizing SLA breach, active L2 escalation, repeat low CSAT & unresolved backlog
    const riskScore =
      slaBreachCount * 28 +
      activeEscalationCount * 25 +
      lowRatingCount * 16 +
      unresolvedCount * 10 +
      (g.tickets.length > 1 ? (g.tickets.length - 1) * 8 : 0) +
      (avgRating !== null && avgRating <= 2 ? 12 : avgRating !== null && avgRating <= 3 ? 5 : 0);

    const riskTier: 'kritis' | 'perhatian' | 'pantau' =
      slaBreachCount > 0 || activeEscalationCount > 0 || lowRatingCount >= 2 || riskScore >= 45
        ? 'kritis'
        : g.tickets.length >= 2 || unresolvedCount > 0 || lowRatingCount >= 1
          ? 'perhatian'
          : 'pantau';

    out.push({
      clientCode: g.clientCode,
      clientName: g.clientName || 'Distributor',
      totalTickets: g.tickets.length,
      lowRatingCount,
      avgRating,
      unresolvedCount,
      slaBreachCount,
      activeEscalationCount,
      optOutCount,
      formFilledCount,
      riskScore,
      riskTier,
      latestTicketDate,
      tickets: g.tickets,
    });
  });

  out.sort(
    (a, b) =>
      b.riskScore - a.riskScore ||
      b.totalTickets - a.totalTickets ||
      b.lowRatingCount - a.lowRatingCount
  );
  return out;
}

export function getDueFollowUpAlerts(params: {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  followUpDue: Record<string, string>;
  optOuts?: Record<string, TicketOptOut>;
  names?: Record<string, string>;
  clientContacts?: Record<string, ClientContactOverride>;
  assignees?: Record<string, string>;
}): FollowUpDueAlerts {
  const {
    rows,
    statuses,
    sent,
    followUpDue,
    optOuts = {},
    names = {},
    clientContacts = {},
    assignees = {},
  } = params;

  const overdue: FollowUpDueItem[] = [];
  const dueToday: FollowUpDueItem[] = [];
  const allDue: FollowUpDueItem[] = [];

  rows.forEach((r) => {
    const k = r['Ticket No'];
    if (optOuts[k]) return;
    const st = statusOf(r, statuses, sent);
    if (st === 'Selesai') return;
    const due = parseFollowUpDueStatus(followUpDue[k]);
    if (!due || !due.isDueOrOverdue) return;

    const item: FollowUpDueItem = {
      ticketNo: k,
      clientCode: String(r['Client Code'] || ''),
      clientName: String(r['Client Name'] || ''),
      reqName: nameOf(r, names, clientContacts),
      assignee: String(assignees[k] || ''),
      dueStr: due.dueStr,
      dueLabel: due.label,
      isOverdue: due.isOverdue,
      isToday: due.isToday,
      row: r,
    };
    allDue.push(item);
    if (due.isOverdue) overdue.push(item);
    else dueToday.push(item);
  });

  allDue.sort((a, b) => {
    if (a.isOverdue !== b.isOverdue) return a.isOverdue ? -1 : 1;
    return a.dueStr.localeCompare(b.dueStr);
  });

  return {
    overdue,
    dueToday,
    allDue,
    totalCount: allDue.length,
  };
}

function parseSentOrActivityDate(str: string): Date | null {
  const s = String(str || '').trim();
  if (!s) return null;
  // DD/MM/YYYY HH:mm
  const full = /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/.exec(s);
  if (full) {
    return new Date(+full[3], +full[2] - 1, +full[1], +full[4], +full[5]);
  }
  // DD/MM HH:mm
  const short = /^(\d{2})\/(\d{2})\s+(\d{2}):(\d{2})$/.exec(s);
  if (short) {
    const now = new Date();
    let d = new Date(now.getFullYear(), +short[2] - 1, +short[1], +short[3], +short[4]);
    if (d.getTime() - now.getTime() > 30 * DAY_MS) {
      d = new Date(now.getFullYear() - 1, +short[2] - 1, +short[1], +short[3], +short[4]);
    }
    return d;
  }
  return null;
}

export function computeChannelFunnelStats(params: {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  via: Record<string, string>;
  history: Record<string, TicketActivityEntry[]>;
  resp: FormResponse[];
  respMap: RespColMap;
  optOuts?: Record<string, TicketOptOut>;
}): ChannelFunnelStats {
  const { rows, statuses, sent, via, history, resp, respMap, optOuts = {} } = params;
  const activeRows = rows.filter((r) => !optOuts[r['Ticket No']]);
  const totalTickets = activeRows.length;

  let contactedTickets = 0;
  let respondedTickets = 0;
  let resolvedTickets = 0;

  const contactDiffHours: number[] = [];
  const formDiffHours: number[] = [];

  const chCounters: Record<
    ChannelConversionRow['key'],
    { label: string; contacted: number; converted: number }
  > = {
    wa_initial: { label: 'WhatsApp Awal', contacted: 0, converted: 0 },
    wa_followup: { label: 'Follow-up / Reminder WA', contacted: 0, converted: 0 },
    phone_call: { label: 'Telepon (Call)', contacted: 0, converted: 0 },
    email: { label: 'Email Follow-up', contacted: 0, converted: 0 },
  };

  activeRows.forEach((r) => {
    const k = r['Ticket No'];
    const st = statusOf(r, statuses, sent);
    const entries = history[k] || [];
    const matchedForms = resp.length > 0 ? findMatches(r, resp, respMap, rows) : [];
    const hasForm = matchedForms.length > 0;
    const isResponded = st === 'Dibalas' || st === 'Selesai' || hasForm;
    const isResolved = st === 'Selesai';
    const isContacted = st !== 'Belum' || Boolean(sent[k]) || entries.some((e) =>
      ['wa_sent', 'wa_followup', 'wa_reminder', 'phone_call', 'email_sent'].includes(e.type)
    );

    if (isContacted) contactedTickets += 1;
    if (isResponded) respondedTickets += 1;
    if (isResolved) resolvedTickets += 1;

    // Channel flags per ticket
    const hasWaInitial =
      entries.some((e) => e.type === 'wa_sent') || (Boolean(sent[k]) && via[k] !== 'email');
    const hasWaFollowup = entries.some((e) => e.type === 'wa_followup' || e.type === 'wa_reminder');
    const hasPhone = entries.some((e) => e.type === 'phone_call');
    const hasEmail = entries.some((e) => e.type === 'email_sent') || via[k] === 'email';

    if (hasWaInitial) {
      chCounters.wa_initial.contacted += 1;
      if (isResponded) chCounters.wa_initial.converted += 1;
    }
    if (hasWaFollowup) {
      chCounters.wa_followup.contacted += 1;
      if (isResponded) chCounters.wa_followup.converted += 1;
    }
    if (hasPhone) {
      chCounters.phone_call.contacted += 1;
      if (isResponded) chCounters.phone_call.converted += 1;
    }
    if (hasEmail) {
      chCounters.email.contacted += 1;
      if (isResponded) chCounters.email.converted += 1;
    }

    // Turnaround: Ticket created -> first outreach
    const ticketDate = parseTicketDate(r['Latest Activity Date']) || parseTicketDate(r['Date']);
    if (ticketDate) {
      let firstContactDate: Date | null = null;
      const contactEntries = entries.filter((e) =>
        ['wa_sent', 'wa_followup', 'wa_reminder', 'phone_call', 'email_sent'].includes(e.type)
      );
      contactEntries.forEach((e) => {
        const d = parseSentOrActivityDate(e.at);
        if (d && (!firstContactDate || d < firstContactDate)) firstContactDate = d;
      });
      if (!firstContactDate && sent[k]) {
        firstContactDate = parseSentOrActivityDate(sent[k]);
      }
      if (firstContactDate && firstContactDate.getTime() >= ticketDate.getTime()) {
        const hrs = (firstContactDate.getTime() - ticketDate.getTime()) / HOUR_MS;
        if (hrs <= 24 * 60) contactDiffHours.push(hrs);
      }

      if (hasForm) {
        const formDates = matchedForms.map((f) => f.d).filter((d): d is Date => Boolean(d));
        if (formDates.length > 0) {
          const earliestForm = formDates.reduce((min, cur) => (cur < min ? cur : min));
          const origin = firstContactDate || ticketDate;
          if (earliestForm.getTime() >= origin.getTime()) {
            const hrs = (earliestForm.getTime() - origin.getTime()) / HOUR_MS;
            if (hrs <= 24 * 60) formDiffHours.push(hrs);
          }
        }
      }
    }
  });

  const avg = (arr: number[]): number | null =>
    arr.length ? Math.round((arr.reduce((s, v) => s + v, 0) / arr.length) * 10) / 10 : null;

  const pct = (part: number, whole: number): number =>
    whole > 0 ? Math.round((part / whole) * 100) : 0;

  const channels: ChannelConversionRow[] = (
    ['wa_initial', 'wa_followup', 'phone_call', 'email'] as ChannelConversionRow['key'][]
  ).map((key) => {
    const c = chCounters[key];
    return {
      key,
      label: c.label,
      contactedCount: c.contacted,
      convertedCount: c.converted,
      conversionRatePct: pct(c.converted, c.contacted),
    };
  });

  return {
    totalTickets,
    contactedTickets,
    respondedTickets,
    resolvedTickets,
    contactRatePct: pct(contactedTickets, totalTickets),
    responseRatePct: pct(respondedTickets, totalTickets),
    resolveRatePct: pct(resolvedTickets, totalTickets),
    avgFirstContactHours: avg(contactDiffHours),
    avgFormResponseHours: avg(formDiffHours),
    channels,
  };
}

export function computeRootCausePareto(
  rows: TicketRow[],
  rootCauses: Record<string, TicketRootCause>
): { list: RootCauseParetoRow[]; totalTagged: number; untaggedLowCount: number } {
  const rowKeys = new Set(rows.map((r) => r['Ticket No']));
  const counts = new Map<
    RootCauseParetoRow['category'],
    { total: number; open: number; progress: number; done: number }
  >();
  ROOT_CAUSE_CATEGORIES.forEach((cat) => {
    counts.set(cat, { total: 0, open: 0, progress: 0, done: 0 });
  });

  let totalTagged = 0;
  let untaggedLowCount = 0;

  rows.forEach((r) => {
    const k = r['Ticket No'];
    const rc = rootCauses[k];
    const n = ratingOf(r);
    if (rc && rc.category) {
      totalTagged += 1;
      const bucket = counts.get(rc.category) || { total: 0, open: 0, progress: 0, done: 0 };
      bucket.total += 1;
      if (rc.internalStatus === 'Selesai') bucket.done += 1;
      else if (rc.internalStatus === 'Dalam Perbaikan') bucket.progress += 1;
      else bucket.open += 1;
      counts.set(rc.category, bucket);
    } else if (n !== null && n <= 2) {
      untaggedLowCount += 1;
    }
  });

  // Also include tagged entries if no dataset filter matches
  void rowKeys;

  const nonZero = [...counts.entries()]
    .filter(([, b]) => b.total > 0)
    .sort((a, b) => b[1].total - a[1].total);

  let cumulative = 0;
  const list: RootCauseParetoRow[] = nonZero.map(([category, b]) => {
    const pct = totalTagged > 0 ? Math.round((b.total / totalTagged) * 100) : 0;
    cumulative += b.total;
    const cumulativePct = totalTagged > 0 ? Math.round((cumulative / totalTagged) * 100) : 0;
    return {
      category,
      count: b.total,
      pct,
      cumulativePct,
      openCount: b.open,
      inProgressCount: b.progress,
      doneCount: b.done,
    };
  });

  return { list, totalTagged, untaggedLowCount };
}

/* ===== v3.1 Agenda Follow-up, Leaderboard PIC, Weekly WA Digest ===== */

export function shiftFollowUpIso(
  currentIso: string | undefined,
  opts: { addHours?: number; tomorrowHour?: number }
): string {
  const pad = (v: number) => String(v).padStart(2, '0');
  if (opts.tomorrowHour !== undefined) {
    return getDefaultFollowUpSlotIso(1, opts.tomorrowHour, 0);
  }
  const addMs = (opts.addHours ?? 1) * HOUR_MS;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(String(currentIso || '').trim());
  const nowWibMs = Date.now() + WIB_OFFSET_MS;
  let baseWibMs = nowWibMs;
  if (m) {
    const parsed = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 9), +(m[5] || 0));
    baseWibMs = Math.max(parsed, nowWibMs);
  }
  const next = new Date(baseWibMs + addMs);
  return `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}-${pad(next.getUTCDate())}T${pad(next.getUTCHours())}:${pad(next.getUTCMinutes())}`;
}

export function getFollowUpAgendaItems(params: {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  followUpDue: Record<string, string>;
  optOuts?: Record<string, TicketOptOut>;
  names?: Record<string, string>;
  phones?: Record<string, string>;
  clientContacts?: Record<string, ClientContactOverride>;
  assignees?: Record<string, string>;
}): {
  overdue: FollowUpAgendaItem[];
  today: FollowUpAgendaItem[];
  tomorrow: FollowUpAgendaItem[];
  upcoming: FollowUpAgendaItem[];
  all: FollowUpAgendaItem[];
} {
  const {
    rows,
    statuses,
    sent,
    followUpDue,
    optOuts = {},
    names = {},
    phones = {},
    clientContacts = {},
    assignees = {},
  } = params;

  const pad = (v: number) => String(v).padStart(2, '0');
  const nowWib = new Date(Date.now() + WIB_OFFSET_MS);
  const todayIsoWib = `${nowWib.getUTCFullYear()}-${pad(nowWib.getUTCMonth() + 1)}-${pad(nowWib.getUTCDate())}`;
  const tomWib = new Date(Date.now() + WIB_OFFSET_MS + DAY_MS);
  const tomorrowIsoWib = `${tomWib.getUTCFullYear()}-${pad(tomWib.getUTCMonth() + 1)}-${pad(tomWib.getUTCDate())}`;

  const overdue: FollowUpAgendaItem[] = [];
  const today: FollowUpAgendaItem[] = [];
  const tomorrow: FollowUpAgendaItem[] = [];
  const upcoming: FollowUpAgendaItem[] = [];

  rows.forEach((r) => {
    const k = r['Ticket No'];
    if (optOuts[k]) return;
    const st = statusOf(r, statuses, sent);
    if (st === 'Selesai') return;
    const raw = String(followUpDue[k] || '').trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?$/.exec(raw);
    if (!m) return;

    const dueDateIso = `${m[1]}-${m[2]}-${m[3]}`;
    const dueTime = m[4] && m[5] ? `${m[4]}:${m[5]}` : '';
    const dueStatus = parseFollowUpDueStatus(raw);
    if (!dueStatus) return;

    let bucket: FollowUpAgendaBucket = 'upcoming';
    if (dueStatus.isOverdue) {
      bucket = 'overdue';
    } else if (dueDateIso === todayIsoWib) {
      bucket = 'today';
    } else if (dueDateIso === tomorrowIsoWib) {
      bucket = 'tomorrow';
    }

    const dueLabel =
      bucket === 'tomorrow'
        ? `Besok${dueTime ? ` ${dueTime}` : ''}`
        : dueStatus.label;

    const item: FollowUpAgendaItem = {
      ticketNo: k,
      clientCode: String(r['Client Code'] || ''),
      clientName: String(r['Client Name'] || ''),
      reqName: nameOf(r, names, clientContacts),
      phone: phoneOf(r, phones, clientContacts),
      assignee: String(assignees[k] || '').trim(),
      status: st,
      rating: ratingOf(r),
      dueStr: raw,
      dueDateIso,
      dueTime,
      dueLabel,
      bucket,
      row: r,
    };

    if (bucket === 'overdue') overdue.push(item);
    else if (bucket === 'today') today.push(item);
    else if (bucket === 'tomorrow') tomorrow.push(item);
    else upcoming.push(item);
  });

  const byDueAsc = (a: FollowUpAgendaItem, b: FollowUpAgendaItem) =>
    a.dueStr.localeCompare(b.dueStr);
  overdue.sort(byDueAsc);
  today.sort(byDueAsc);
  tomorrow.sort(byDueAsc);
  upcoming.sort(byDueAsc);

  return {
    overdue,
    today,
    tomorrow,
    upcoming,
    all: [...overdue, ...today, ...tomorrow, ...upcoming],
  };
}

export function computePicWorkload(params: {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  assignees: Record<string, string>;
  followUpDue?: Record<string, string>;
  escalations?: Record<string, TicketEscalation>;
  optOuts?: Record<string, TicketOptOut>;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays?: string[];
}): {
  pics: PicWorkloadRow[];
  unassignedTotal: number;
  unassignedPending: number;
  unassignedSlaBreach: number;
} {
  const {
    rows,
    statuses,
    sent,
    assignees,
    followUpDue = {},
    escalations = {},
    optOuts = {},
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly,
    slaHolidays = [],
  } = params;
  const holidaySet = toHolidaySet(slaHolidays);
  const map = new Map<string, PicWorkloadRow>();

  let unassignedTotal = 0;
  let unassignedPending = 0;
  let unassignedSlaBreach = 0;

  rows.forEach((r) => {
    const k = r['Ticket No'];
    const pic = String(assignees[k] || '').trim();
    const st = statusOf(r, statuses, sent);
    const isPending = st === 'Belum' || st === 'Dikirim';
    const isDone = st === 'Dibalas' || st === 'Selesai';
    const isOpt = Boolean(optOuts[k]);
    const n = ratingOf(r);
    const slaBreached =
      !isOpt &&
      getTicketSlaInfo(
        r,
        statuses,
        sent,
        slaHoursThreshold,
        slaWorkingHoursOnly,
        holidaySet || undefined,
        slaRating1Hours
      ).breached;

    if (!pic) {
      unassignedTotal += 1;
      if (isPending && !isOpt) unassignedPending += 1;
      if (slaBreached) unassignedSlaBreach += 1;
      return;
    }

    let entry = map.get(pic);
    if (!entry) {
      entry = {
        pic,
        total: 0,
        pendingCount: 0,
        doneCount: 0,
        completionPct: 0,
        lowRatingCount: 0,
        slaBreachCount: 0,
        overdueFollowUpCount: 0,
        activeEscalationCount: 0,
      };
      map.set(pic, entry);
    }

    entry.total += 1;
    if (isPending) entry.pendingCount += 1;
    if (isDone) entry.doneCount += 1;
    if (n !== null && n <= 2) entry.lowRatingCount += 1;
    if (slaBreached) entry.slaBreachCount += 1;
    if (!isOpt && st !== 'Selesai' && parseFollowUpDueStatus(followUpDue[k])?.isOverdue) {
      entry.overdueFollowUpCount += 1;
    }
    if (escalations[k] && !escalations[k].resolved) {
      entry.activeEscalationCount += 1;
    }
  });

  const pics = [...map.values()].map((item) => ({
    ...item,
    completionPct: item.total > 0 ? Math.round((item.doneCount / item.total) * 100) : 0,
  }));

  pics.sort(
    (a, b) =>
      b.doneCount - a.doneCount ||
      b.completionPct - a.completionPct ||
      a.slaBreachCount - b.slaBreachCount ||
      b.total - a.total
  );

  return {
    pics,
    unassignedTotal,
    unassignedPending,
    unassignedSlaBreach,
  };
}

export function buildWeeklyDigestText(params: DailyDigestParams): string {
  const {
    rows,
    sourceName,
    statuses,
    sent,
    followUpDue = {},
    escalations = {},
    optOuts = {},
    rootCauses = {},
    resp,
    respMap,
    target,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly = true,
    slaHolidays = [],
  } = params;
  const holidaySet = toHolidaySet(slaHolidays);

  const dated = rows
    .map((r) => ({ r, d: parseTicketDate(r['Date']) }))
    .filter((x): x is { r: TicketRow; d: Date } => Boolean(x.d));

  const maxDate =
    dated.length > 0
      ? new Date(Math.max(...dated.map((x) => x.d.getTime())))
      : new Date();
  const weekEnd = new Date(
    maxDate.getFullYear(),
    maxDate.getMonth(),
    maxDate.getDate(),
    23,
    59,
    59
  );
  const weekStart = new Date(
    maxDate.getFullYear(),
    maxDate.getMonth(),
    maxDate.getDate() - 6,
    0,
    0,
    0
  );
  const prevEnd = new Date(weekStart.getTime() - 1);
  const prevStart = new Date(
    weekStart.getFullYear(),
    weekStart.getMonth(),
    weekStart.getDate() - 7,
    0,
    0,
    0
  );

  const weekRows = dated.length > 0
    ? dated.filter((x) => x.d >= weekStart && x.d <= weekEnd).map((x) => x.r)
    : rows;
  const prevRows = dated.length > 0
    ? dated.filter((x) => x.d >= prevStart && x.d <= prevEnd).map((x) => x.r)
    : [];

  const curStats = stats(weekRows);
  const prevStats = stats(prevRows);

  const formatDelta = (cur: number | null, prev: number | null, digits = 2, suffix = ''): string => {
    if (cur == null || prev == null) return '';
    const diff = cur - prev;
    if (Math.abs(diff) < 0.001) return ' (stabil vs 7 hr lalu)';
    return ` (${diff > 0 ? '+' : ''}${diff.toFixed(digits)}${suffix} vs 7 hr lalu)`;
  };

  let curDone = 0;
  let curSlaBreach = 0;
  let curEscalated = 0;
  let curOverdueFu = 0;
  let curFormFilled = 0;
  const topicMap = new Map<string, number>();
  const agentPendingMap = new Map<string, number>();
  const rcMap = new Map<string, number>();

  weekRows.forEach((r) => {
    const k = r['Ticket No'];
    const st = statusOf(r, statuses, sent);
    const isOpt = Boolean(optOuts[k]);
    if (st === 'Dibalas' || st === 'Selesai') curDone += 1;
    if (
      !isOpt &&
      getTicketSlaInfo(
        r,
        statuses,
        sent,
        slaHoursThreshold,
        slaWorkingHoursOnly,
        holidaySet || undefined,
        slaRating1Hours
      ).breached
    ) {
      curSlaBreach += 1;
    }
    if (escalations[k] && !escalations[k].resolved) curEscalated += 1;
    if (!isOpt && st !== 'Selesai' && parseFollowUpDueStatus(followUpDue[k])?.isOverdue) {
      curOverdueFu += 1;
    }
    if (resp.length > 0 && findMatches(r, resp, respMap, rows).length > 0) {
      curFormFilled += 1;
    }
    const n = ratingOf(r);
    if (n !== null && n <= 3) {
      const answerText = [r['CSAT Answer'], r['Description']].filter(Boolean).join(' ');
      classifyComplaintTopics(answerText).forEach((topic) => {
        topicMap.set(topic, (topicMap.get(topic) || 0) + 1);
      });
    }
    if (!isOpt && (st === 'Belum' || st === 'Dikirim')) {
      const ag = String(r['Resolver'] || '').trim() || '(Tanpa Agent)';
      agentPendingMap.set(ag, (agentPendingMap.get(ag) || 0) + 1);
    }
    if (rootCauses[k]?.category) {
      rcMap.set(rootCauses[k].category, (rcMap.get(rootCauses[k].category) || 0) + 1);
    }
  });

  const curDonePct = weekRows.length > 0 ? Math.round((curDone / weekRows.length) * 100) : 0;
  const topTopics = [...topicMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .filter(([t], _, arr) => t !== 'Lainnya / Umum' || arr.length <= 1)
    .slice(0, 3);
  const topAgentsPending = [...agentPendingMap.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);
  const topRootCauses = [...rcMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);

  const lines: string[] = [
    '*REKAP EVALUASI CSAT MINGGUAN (7 HARI) L1 DMS*',
    `Periode: ${fmtDate(weekStart)} – ${fmtDate(weekEnd)}`,
    `Sumber: ${sourceName || 'Dataset CSAT'}`,
    '',
    '*Performa 7 Hari Terakhir*',
    `• Volume Tiket: ${curStats.tot} tiket (${curStats.c} berating)${prevRows.length ? ` | 7 hr sebelumnya: ${prevStats.tot}` : ''}`,
    `• Rata-rata CSAT: ${curStats.avg != null ? curStats.avg.toFixed(2) : '–'} / 5.00 (Target ${target.toFixed(1)})${formatDelta(curStats.avg, prevStats.avg, 2)}`,
    `• Rating Rendah (≤ 2): ${curStats.low != null ? `${curStats.low.toFixed(1)}%` : '–'}${formatDelta(curStats.low, prevStats.low, 1, '%')}`,
    `• Tingkat Penyelesaian (Dibalas + Selesai): ${curDone}/${weekRows.length} (${curDonePct}%)`,
    `• Lewat SLA: ${curSlaBreach} tiket | Eskalasi L2 Aktif: ${curEscalated}`,
    ...(curOverdueFu > 0 ? [`• Jadwal Follow-up Terlewat: ${curOverdueFu} tiket`] : []),
    `• Respons Form Terisi: ${resp.length ? `${curFormFilled} tiket` : 'Belum dimuat'}`,
  ];

  if (topTopics.length > 0) {
    lines.push('', '*Top 3 Topik Keluhan Minggu Ini*');
    topTopics.forEach(([topic, count], idx) => {
      lines.push(`${idx + 1}. ${topic} (${count} kasus)`);
    });
  }

  if (topRootCauses.length > 0) {
    lines.push('', '*Pareto Root Cause Terstruktur*');
    topRootCauses.forEach(([cat, count], idx) => {
      lines.push(`${idx + 1}. ${cat} (${count} tiket)`);
    });
  }

  if (topAgentsPending.length > 0) {
    lines.push('', '*Antrean Belum Selesai Terbanyak per Agent L1*');
    topAgentsPending.forEach(([ag, count]) => {
      lines.push(`• ${ag}: ${count} tiket belum selesai`);
    });
  }

  return lines.join('\n');
}

/* ===== v3.2 Escalation Monitor, Root Cause Auto-Suggest & Scorecard Export ===== */

export function parseEscalatedAtDate(escalatedAt?: string): Date | null {
  const s = String(escalatedAt || '').trim();
  if (!s) return null;
  const full = /^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}):(\d{2})$/.exec(s);
  if (full) {
    return new Date(+full[3], +full[2] - 1, +full[1], +full[4], +full[5]);
  }
  const short = /^(\d{2})\/(\d{2})\s+(\d{2}):(\d{2})$/.exec(s);
  if (short) {
    const now = new Date();
    const candidate = new Date(now.getFullYear(), +short[2] - 1, +short[1], +short[3], +short[4]);
    if (candidate.getTime() > now.getTime() + 30 * DAY_MS) {
      candidate.setFullYear(now.getFullYear() - 1);
    }
    return candidate;
  }
  const iso = new Date(s);
  return Number.isNaN(iso.getTime()) ? null : iso;
}

export function formatEscalationElapsed(hours: number | null): string {
  if (hours == null || Number.isNaN(hours) || hours < 0) return 'Baru saja';
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `${mins} mnt`;
  }
  if (hours < 24) {
    return `${Math.round(hours)} jam`;
  }
  const days = Math.floor(hours / 24);
  const remH = Math.round(hours % 24);
  return remH > 0 ? `${days} hr ${remH} jam` : `${days} hari`;
}

export function getEscalationMonitorItems(params: {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  escalations: Record<string, TicketEscalation>;
  names?: Record<string, string>;
  clientContacts?: Record<string, ClientContactOverride>;
  assignees?: Record<string, string>;
}): EscalationMonitorItem[] {
  const {
    rows,
    statuses,
    sent,
    escalations,
    names = {},
    clientContacts = {},
    assignees = {},
  } = params;
  const nowMs = Date.now();
  const list: EscalationMonitorItem[] = [];

  rows.forEach((r) => {
    const k = r['Ticket No'];
    const esc = escalations[k];
    if (!esc) return;
    const d = parseEscalatedAtDate(esc.escalatedAt);
    const elapsedHours = d ? Math.max(0, (nowMs - d.getTime()) / HOUR_MS) : null;
    list.push({
      ticketNo: k,
      clientCode: String(r['Client Code'] || ''),
      clientName: String(r['Client Name'] || ''),
      reqName: nameOf(r, names, clientContacts),
      assignee: String(assignees[k] || '').trim(),
      status: statusOf(r, statuses, sent),
      rating: ratingOf(r),
      escalation: esc,
      elapsedHours,
      elapsedLabel: formatEscalationElapsed(elapsedHours),
      isOver24h: !esc.resolved && elapsedHours !== null && elapsedHours >= 24,
      isOver48h: !esc.resolved && elapsedHours !== null && elapsedHours >= 48,
      row: r,
    });
  });

  // Unresolved oldest first, then resolved newest first
  list.sort((a, b) => {
    const aRes = Boolean(a.escalation.resolved);
    const bRes = Boolean(b.escalation.resolved);
    if (aRes !== bRes) return aRes ? 1 : -1;
    if (!aRes) {
      return (b.elapsedHours ?? 0) - (a.elapsedHours ?? 0);
    }
    return (a.elapsedHours ?? 0) - (b.elapsedHours ?? 0);
  });

  return list;
}

export function suggestRootCauseCategory(row: TicketRow): RootCauseSuggestion {
  const answer = String(row['CSAT Answer'] || '').toLowerCase();
  const desc = String(row['Description'] || '').toLowerCase();
  const root = String(row['Root Cause'] || '').toLowerCase();
  const res = String(row['Resolution'] || '').toLowerCase();
  const combined = `${answer} ${desc} ${root} ${res}`;

  const rules: Array<{
    category: RootCauseCategory;
    keywords: RegExp;
    reason: string;
  }> = [
    {
      category: 'Respon Lambat',
      keywords:
        /lama|lambat|lelet|slow|telat|menunggu|berlarut|berhari|minggu|tidak\s+direspon|didiemin|ga\s*ada\s*respon|belum\s+dibalas|tidak\s+tanggap|responnya|late/i,
      reason: 'Terdeteksi keluhan durasi penanganan atau respons agen yang lambat',
    },
    {
      category: 'Komunikasi Agen',
      keywords:
        /komunikasi|sopan|jutek|ketus|cuek|kasar|penjelasan\s+kurang|informasi\s+kurang|tidak\s+ramah|kurang\s+kooperatif|sikap/i,
      reason: 'Terdeteksi masukan terkait gaya komunikasi atau kejelasan penjelasan agen',
    },
    {
      category: 'Masalah Data / Sinkronisasi',
      keywords:
        /sinkron|sync|selisih|beda\s+data|perbedaan\s+data|stok|stock|psycallstock|ucube|locus|sap|despatch|inbound|gr\b|voucher|invoice|tidak\s+muncul|hilang|master\s+data|double/i,
      reason: 'Terdeteksi kata kunci selisih data, stok, invoice, atau sinkronisasi DMS/SAP/Locus',
    },
    {
      category: 'Bug / Error DMS',
      keywords:
        /error|bug|oledb|crash|gagal\s+login|gagal\s+masuk|hang|freeze|exception|server|down|500|404|tidak\s+bisa\s+akses|mentok|aplikasi\s+rusak|sistem\s+error/i,
      reason: 'Terdeteksi indikasi error sistem, kode error, atau gangguan aplikasi DMS',
    },
    {
      category: 'Salah Paham Prosedur',
      keywords:
        /prosedur|sop|edukasi|panduan|guidance|user\s+clarification|koordinasi|salah\s+input|human\s+error|lupa\s+password|cara\s+pakai|belum\s+paham|aturan/i,
      reason: 'Terdeteksi kebutuhan edukasi SOP/prosedur atau koordinasi lintas tim',
    },
    {
      category: 'Solusi Kurang Tepat',
      keywords:
        /belum\s+selesai|tidak\s+selesai|masih\s+terjadi|terulang|abu[\s-]abu|tidak\s+bisa\s+memberikan\s+solusi|belum\s+mendapatkan\s+jawaban|kurang\s+tepat|kurang\s+puas|pengetahuan/i,
      reason: 'Terdeteksi keluhan bahwa solusi yang diberikan belum menuntaskan kendala',
    },
  ];

  for (const r of rules) {
    if (r.keywords.test(answer)) {
      return { category: r.category, reason: `${r.reason} (dari CSAT Answer)` };
    }
  }
  for (const r of rules) {
    if (r.keywords.test(combined)) {
      return { category: r.category, reason: `${r.reason} (dari Deskripsi/Resolusi)` };
    }
  }

  return {
    category: 'Lainnya',
    reason: 'Belum ada kata kunci spesifik yang dominan — silakan tinjau detail tiket',
  };
}

function safeExcelString(val: string): string {
  const s = String(val ?? '');
  return /^[=+\-@]/.test(s) ? `'${s}` : s;
}

export function buildScorecardWorkbookSheets(params: {
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  assignees: Record<string, string>;
  followUpDue: Record<string, string>;
  escalations: Record<string, TicketEscalation>;
  optOuts: Record<string, TicketOptOut>;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays?: string[];
  resp: FormResponse[];
  respMap: RespColMap;
}): {
  agentSheet: Array<Array<string | number>>;
  picSheet: Array<Array<string | number>>;
} {
  const {
    rows,
    statuses,
    sent,
    assignees,
    followUpDue,
    escalations,
    optOuts,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly,
    slaHolidays = [],
    resp,
    respMap,
  } = params;
  const holidaySet = toHolidaySet(slaHolidays);

  const agentMap = new Map<
    string,
    {
      agent: string;
      total: number;
      ratedCount: number;
      ratingSum: number;
      low: number;
      mid: number;
      high: number;
      pending: number;
      resolved: number;
      slaBreach: number;
      formFilled: number;
    }
  >();

  rows.forEach((r) => {
    const k = r['Ticket No'];
    const agent = String(r['Resolver'] || '').trim() || '(Tanpa Agent)';
    let rec = agentMap.get(agent);
    if (!rec) {
      rec = {
        agent,
        total: 0,
        ratedCount: 0,
        ratingSum: 0,
        low: 0,
        mid: 0,
        high: 0,
        pending: 0,
        resolved: 0,
        slaBreach: 0,
        formFilled: 0,
      };
      agentMap.set(agent, rec);
    }
    rec.total += 1;
    const n = ratingOf(r);
    if (n !== null) {
      rec.ratedCount += 1;
      rec.ratingSum += n;
      if (n <= 2) rec.low += 1;
      else if (n === 3) rec.mid += 1;
      else rec.high += 1;
    }
    const st = statusOf(r, statuses, sent);
    if (st === 'Dibalas' || st === 'Selesai') rec.resolved += 1;
    else rec.pending += 1;

    if (
      !optOuts[k] &&
      getTicketSlaInfo(
        r,
        statuses,
        sent,
        slaHoursThreshold,
        slaWorkingHoursOnly,
        holidaySet || undefined,
        slaRating1Hours
      ).breached
    ) {
      rec.slaBreach += 1;
    }
    if (resp.length > 0 && findMatches(r, resp, respMap, rows).length > 0) {
      rec.formFilled += 1;
    }
  });

  const agentRows = [...agentMap.values()].sort(
    (a, b) => b.low - a.low || b.pending - a.pending || b.total - a.total
  );

  const agentSheet: Array<Array<string | number>> = [
    [
      'Agent L1',
      'Total Tiket',
      'Rata-rata Rating',
      'Rating 1-2',
      'Rating 3',
      'Rating 4-5',
      'Belum Selesai',
      'Dibalas/Selesai',
      'Progres (%)',
      'Lewat SLA',
      'Form Terisi',
    ],
  ];
  agentRows.forEach((a) => {
    const avg = a.ratedCount > 0 ? Number((a.ratingSum / a.ratedCount).toFixed(2)) : 0;
    const pct = a.total > 0 ? Math.round((a.resolved / a.total) * 100) : 0;
    agentSheet.push([
      safeExcelString(a.agent),
      a.total,
      avg,
      a.low,
      a.mid,
      a.high,
      a.pending,
      a.resolved,
      pct,
      a.slaBreach,
      a.formFilled,
    ]);
  });

  const workload = computePicWorkload({
    rows,
    statuses,
    sent,
    assignees,
    followUpDue,
    escalations,
    optOuts,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly,
    slaHolidays,
  });

  const picSheet: Array<Array<string | number>> = [
    [
      'Peringkat / PIC',
      'Total Ditugaskan',
      'Belum Selesai',
      'Dibalas/Selesai',
      'Penyelesaian (%)',
      'Rating 1-2',
      'Lewat SLA',
      'FU Terlewat',
      'Eskalasi L2 Aktif',
    ],
  ];
  workload.pics.forEach((p, idx) => {
    picSheet.push([
      safeExcelString(`#${idx + 1} ${p.pic}`),
      p.total,
      p.pendingCount,
      p.doneCount,
      p.completionPct,
      p.lowRatingCount,
      p.slaBreachCount,
      p.overdueFollowUpCount,
      p.activeEscalationCount,
    ]);
  });
  if (workload.unassignedTotal > 0) {
    picSheet.push([
      '(Belum Ditugaskan)',
      workload.unassignedTotal,
      workload.unassignedPending,
      Math.max(0, workload.unassignedTotal - workload.unassignedPending),
      workload.unassignedTotal > 0
        ? Math.round(
            ((workload.unassignedTotal - workload.unassignedPending) / workload.unassignedTotal) *
              100
          )
        : 0,
      0,
      workload.unassignedSlaBreach,
      0,
      0,
    ]);
  }

  return { agentSheet, picSheet };
}

const HEATMAP_DAY_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
const HEATMAP_SLOT_LABELS = [
  '08–10',
  '10–12',
  '12–14',
  '14–16',
  '16–18',
  '18–20',
  'Luar Jam',
];

export function computeTicketTimeHeatmap(rows: TicketRow[]): TicketHeatmapData {
  const sums: number[][] = HEATMAP_DAY_LABELS.map(() => HEATMAP_SLOT_LABELS.map(() => 0));
  const totals: number[][] = HEATMAP_DAY_LABELS.map(() => HEATMAP_SLOT_LABELS.map(() => 0));
  const ratedCounts: number[][] = HEATMAP_DAY_LABELS.map(() => HEATMAP_SLOT_LABELS.map(() => 0));
  const lowCounts: number[][] = HEATMAP_DAY_LABELS.map(() => HEATMAP_SLOT_LABELS.map(() => 0));

  let datedCount = 0;

  rows.forEach((r) => {
    const d = parseTicketDate(r['Date']);
    if (!d) return;
    datedCount += 1;
    // JS getDay(): 0=Sun..6=Sat -> map to 0=Mon..6=Sun
    const jsDay = d.getDay();
    const dayIdx = jsDay === 0 ? 6 : jsDay - 1;
    const hr = d.getHours();
    let slotIdx = 6; // Luar Jam (<08 or >=20)
    if (hr >= 8 && hr < 10) slotIdx = 0;
    else if (hr >= 10 && hr < 12) slotIdx = 1;
    else if (hr >= 12 && hr < 14) slotIdx = 2;
    else if (hr >= 14 && hr < 16) slotIdx = 3;
    else if (hr >= 16 && hr < 18) slotIdx = 4;
    else if (hr >= 18 && hr < 20) slotIdx = 5;

    totals[dayIdx][slotIdx] += 1;
    const rating = ratingOf(r);
    if (rating !== null) {
      ratedCounts[dayIdx][slotIdx] += 1;
      sums[dayIdx][slotIdx] += rating;
      if (rating <= 2) {
        lowCounts[dayIdx][slotIdx] += 1;
      }
    }
  });

  let maxCount = 0;
  let peakCell: TicketHeatmapCell | null = null;
  let riskiestCell: TicketHeatmapCell | null = null;

  const matrix: TicketHeatmapCell[][] = HEATMAP_DAY_LABELS.map((dayLabel, dayIndex) =>
    HEATMAP_SLOT_LABELS.map((slotLabel, slotIndex) => {
      const total = totals[dayIndex][slotIndex];
      const ratedCount = ratedCounts[dayIndex][slotIndex];
      const lowCount = lowCounts[dayIndex][slotIndex];
      const avgRating =
        ratedCount > 0 ? Number((sums[dayIndex][slotIndex] / ratedCount).toFixed(2)) : null;

      const cell: TicketHeatmapCell = {
        dayIndex,
        dayLabel,
        slotIndex,
        slotLabel,
        total,
        ratedCount,
        lowCount,
        avgRating,
      };

      if (total > maxCount) maxCount = total;
      if (total > 0 && (!peakCell || total > peakCell.total || (total === peakCell.total && lowCount > peakCell.lowCount))) {
        peakCell = cell;
      }
      if (
        lowCount > 0 &&
        (!riskiestCell ||
          lowCount > riskiestCell.lowCount ||
          (lowCount === riskiestCell.lowCount && total > riskiestCell.total))
      ) {
        riskiestCell = cell;
      }

      return cell;
    })
  );

  return {
    dayLabels: HEATMAP_DAY_LABELS,
    slotLabels: HEATMAP_SLOT_LABELS,
    matrix,
    maxCount,
    datedCount,
    peakCell,
    riskiestCell,
  };
}

export function computeAgentCsatTrends(params: {
  rows: TicketRow[];
  period: DateRange | null;
}): { rows: AgentTrendRow[]; baselineLabel: string; currentLabel: string } {
  const { rows, period } = params;
  let baselineRows: TicketRow[] = [];
  let currentRows: TicketRow[] = [];
  let baselineLabel = 'Periode Sebelumnya';
  let currentLabel = 'Periode Aktif';

  if (period) {
    currentRows = rows.filter((r) => inRange(r, period.a, period.b));
    const spanDays = Math.max(1, Math.round((period.b.getTime() - period.a.getTime()) / DAY_MS) + 1);
    const prevB = new Date(period.a.getTime() - DAY_MS);
    const prevA = new Date(prevB.getTime() - (spanDays - 1) * DAY_MS);
    baselineRows = rows.filter((r) => inRange(r, prevA, prevB));
    baselineLabel = `${fmtDate(prevA)} – ${fmtDate(prevB)}`;
    currentLabel = `${fmtDate(period.a)} – ${fmtDate(period.b)}`;
  } else {
    const dated = rows
      .map((r) => ({ r, d: parseTicketDate(r['Date']) }))
      .filter((x): x is { r: TicketRow; d: Date } => Boolean(x.d))
      .sort((a, b) => a.d.getTime() - b.d.getTime());

    if (dated.length >= 2) {
      const half = Math.floor(dated.length / 2);
      const baseSlice = dated.slice(0, half);
      const curSlice = dated.slice(half);
      baselineRows = baseSlice.map((x) => x.r);
      currentRows = curSlice.map((x) => x.r);
      baselineLabel = `Paruh Awal (${fmtDate(baseSlice[0].d)} – ${fmtDate(baseSlice[baseSlice.length - 1].d)})`;
      currentLabel = `Paruh Akhir (${fmtDate(curSlice[0].d)} – ${fmtDate(curSlice[curSlice.length - 1].d)})`;
    } else {
      currentRows = rows;
      currentLabel = 'Seluruh Data';
    }
  }

  interface Acc {
    count: number;
    rated: number;
    sum: number;
    low: number;
  }
  const collect = (list: TicketRow[]) => {
    const map = new Map<string, Acc>();
    list.forEach((r) => {
      const agent = String(r['Resolver'] || '').trim() || '(Tanpa Agent)';
      let rec = map.get(agent);
      if (!rec) {
        rec = { count: 0, rated: 0, sum: 0, low: 0 };
        map.set(agent, rec);
      }
      rec.count += 1;
      const n = ratingOf(r);
      if (n !== null) {
        rec.rated += 1;
        rec.sum += n;
        if (n <= 2) rec.low += 1;
      }
    });
    return map;
  };

  const baseMap = collect(baselineRows);
  const curMap = collect(currentRows);
  const allAgents = new Set([...baseMap.keys(), ...curMap.keys()]);

  const out: AgentTrendRow[] = [];
  allAgents.forEach((agent) => {
    const b = baseMap.get(agent);
    const c = curMap.get(agent);
    const baselineAvg = b && b.rated > 0 ? Number((b.sum / b.rated).toFixed(2)) : null;
    const currentAvg = c && c.rated > 0 ? Number((c.sum / c.rated).toFixed(2)) : null;
    const delta =
      currentAvg !== null && baselineAvg !== null
        ? Number((currentAvg - baselineAvg).toFixed(2))
        : null;
    let direction: AgentTrendRow['direction'] = 'new';
    if (delta !== null) {
      if (delta >= 0.05) direction = 'up';
      else if (delta <= -0.05) direction = 'down';
      else direction = 'flat';
    }
    out.push({
      agent,
      currentCount: c?.count || 0,
      currentAvg,
      currentLowCount: c?.low || 0,
      baselineCount: b?.count || 0,
      baselineAvg,
      baselineLowCount: b?.low || 0,
      delta,
      direction,
    });
  });

  out.sort((a, b) => {
    // Sort comparable deltas first (worst declines first), then by ticket volume
    const aHasDelta = a.delta !== null ? 0 : 1;
    const bHasDelta = b.delta !== null ? 0 : 1;
    if (aHasDelta !== bHasDelta) return aHasDelta - bHasDelta;
    if (a.delta !== null && b.delta !== null && a.delta !== b.delta) {
      return a.delta - b.delta;
    }
    return b.currentCount - a.currentCount || b.baselineCount - a.baselineCount;
  });

  return { rows: out, baselineLabel, currentLabel };
}

export { DEFAULT_TEMPLATE };

