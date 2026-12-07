import {
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_FOLLOWUP_TEMPLATE,
  DEFAULT_REMINDER_TEMPLATE,
  DEFAULT_TEMPLATE,
  FORM_URL,
  GROUP_LABELS,
  STATUSES,
  STORAGE_KEYS,
  normalizeFormUrl,
  normalizeRespSheetUrl,
} from '../data/defaults';
import type {
  ClientContactOverride,
  CsatStats,
  DateRange,
  EmailTemplateSettings,
  FormResponse,
  PeriodSnapshot,
  RespColMap,
  SortKey,
  TemplateRatings,
  TicketActivityEntry,
  TicketEscalation,
  TicketOptOut,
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

function calcWorkingHoursMsWib(startWibMs: number, endWibMs: number): number {
  if (endWibMs <= startWibMs) return 0;
  const startDay = Math.floor(startWibMs / DAY_MS);
  const endDay = Math.floor(endWibMs / DAY_MS);

  let totalMs = 0;
  const addDayOverlap = (dayIdx: number) => {
    const dayStartMs = dayIdx * DAY_MS;
    const dow = new Date(dayStartMs).getUTCDay(); // 0 = Sun, 1..6 = Mon..Sat
    if (dow === 0) return;
    const workStart = dayStartMs + 8 * HOUR_MS;
    const workEnd = dayStartMs + 20 * HOUR_MS;
    const overlapStart = Math.max(startWibMs, workStart);
    const overlapEnd = Math.min(endWibMs, workEnd);
    if (overlapEnd > overlapStart) {
      totalMs += overlapEnd - overlapStart;
    }
  };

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
  return totalMs;
}

export function getTicketSlaInfo(
  r: TicketRow,
  statuses: Record<string, TicketStatus>,
  sent: Record<string, string>,
  slaHoursThreshold = 24,
  workingHoursOnly = true
): TicketSlaInfo {
  const n = ratingOf(r);
  const isLowRating = n !== null && n <= 2;
  const isPending = statusOf(r, statuses, sent) === 'Belum';
  const refDate = parseTicketDate(r['Latest Activity Date']) || parseTicketDate(r['Date']);
  if (!refDate) {
    return {
      isLowRating,
      isPending,
      breached: false,
      elapsedHours: null,
      elapsedLabel: '',
      workingHoursOnly,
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
  const diffMs = workingHoursOnly
    ? calcWorkingHoursMsWib(startWibMs, endWibMs)
    : Math.max(0, endWibMs - startWibMs);
  const elapsedHours = diffMs > 0 ? Math.floor(diffMs / HOUR_MS) : 0;
  const threshold = Math.max(1, slaHoursThreshold || 24);
  const breached = isLowRating && isPending && elapsedHours >= threshold;
  const elapsedLabel = workingHoursOnly
    ? `${elapsedHours} jam kerja`
    : elapsedHours >= 48
      ? `${Math.floor(elapsedHours / 24)} hari`
      : `${elapsedHours} jam`;
  return { isLowRating, isPending, breached, elapsedHours, elapsedLabel, workingHoursOnly };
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
  fuDaysThreshold: number;
  slaHoursThreshold?: number;
  slaWorkingHoursOnly?: boolean;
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
    fuDaysThreshold,
    slaHoursThreshold = 24,
    slaWorkingHoursOnly = true,
  } = params;
  const q = search.trim().toLowerCase();
  const fromD = fromIso(dateFrom);
  const toD = fromIso(dateTo);
  const hasValidRange = !(fromD && toD && fromD > toD);
  const endBound = toD ? new Date(toD.getFullYear(), toD.getMonth(), toD.getDate() + 1) : null;
  const actorLower = currentActorName.trim().toLowerCase();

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
              getTicketSlaInfo(r, statuses, sent, slaHoursThreshold, slaWorkingHoursOnly).breached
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
  dateTo = ''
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
  slaWorkingHoursOnly: boolean;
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
    slaWorkingHoursOnly,
  } = params;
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
    if (getTicketSlaInfo(r, statuses, sent, slaHoursThreshold, slaWorkingHoursOnly).breached) {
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
  slaWorkingHoursOnly?: boolean;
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
    slaWorkingHoursOnly = true,
  } = params;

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

    const sla = getTicketSlaInfo(r, statuses, sent, slaHoursThreshold, slaWorkingHoursOnly);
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
    `• Lewat SLA (>${slaHoursThreshold} jam${slaWorkingHoursOnly ? ' kerja' : ''}): ${slaBreachCount} tiket`,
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
    STORAGE_KEYS.THEME,
    STORAGE_KEYS.BANNER,
    STORAGE_KEYS.GITHUB_BANNERS,
    STORAGE_KEYS.FORM_URL,
    STORAGE_KEYS.RESP_URL,
    STORAGE_KEYS.TARGET,
    STORAGE_KEYS.SLA_HOURS,
    STORAGE_KEYS.SLA_WORK_HOURS,
    STORAGE_KEYS.FU_SCHEDULE,
    STORAGE_KEYS.SNAPSHOTS,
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
      if (typeof w.slaWorkingHoursOnly === 'boolean') {
        items[STORAGE_KEYS.SLA_WORK_HOURS] = w.slaWorkingHoursOnly ? '1' : '0';
      }
      if (w.followUpDue && typeof w.followUpDue === 'object') {
        items[STORAGE_KEYS.FU_SCHEDULE] = JSON.stringify(w.followUpDue);
      }
      if (Array.isArray(w.periodSnapshots)) {
        items[STORAGE_KEYS.SNAPSHOTS] = JSON.stringify(w.periodSnapshots);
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
}): string[][] {
  const { rows, history, statuses, sent, via, assignees, escalations, optOuts } = params;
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
  ];

  const items: Array<{ sortTs: number; cols: string[] }> = [];
  const allTicketNos = new Set<string>([
    ...Object.keys(history),
    ...Object.keys(assignees),
    ...Object.keys(escalations),
    ...Object.keys(optOuts),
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
          ],
        });
      });
    } else if (pic || esc || opt) {
      items.push({
        sortTs: 0,
        cols: [
          esc?.escalatedAt || opt?.markedAt || sent[ticketNo] || '',
          ticketNo,
          clientCode,
          clientName,
          agent,
          pic,
          'Status Operasional',
          esc?.escalatedBy || opt?.markedBy || pic || '',
          [pic ? `PIC: ${pic}` : '', escLabel, optLabel].filter(Boolean).join(' · '),
          curStatus,
          channel,
          escLabel,
          optLabel,
        ],
      });
    }
  });

  items.sort((a, b) => b.sortTs - a.sortTs);
  return [header, ...items.map((x) => x.cols)];
}

export { DEFAULT_TEMPLATE };
