import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Send,
  Copy,
  RotateCcw,
  SkipForward,
  Save,
  Trash2,
  HardDrive,
  AlertTriangle,
  History,
  Mail,
  Clock,
  CheckCircle2,
  FileText,
  Layers,
  BellRing,
  ArrowRight,
  Check,
  PhoneCall,
  ExternalLink,
  RefreshCw,
  Repeat,
  Star,
  Share2,
  ClipboardList,
  Calendar,
  UserCheck,
  ShieldAlert,
  Ban,
  GitMerge,
  Replace,
  CalendarOff,
  Tags,
  UserCog,
  Activity,
  Plus,
  QrCode,
  Download,
  Zap,
  CalendarClock,
  Sparkles,
  Search,
  Command,
  CornerDownLeft,
  ArrowUp,
  ArrowDown,
  Ticket,
} from 'lucide-react';
import QRCode from 'qrcode';
import {
  DEFAULT_SLA_HOLIDAY_PRESETS_2026,
  QUICK_WA_SNIPPETS,
  ROOT_CAUSE_CATEGORIES,
  ROOT_CAUSE_INTERNAL_STATUSES,
  STATUSES,
  STORE_LABELS,
} from '../data/defaults';
import type {
  ClientContactOverride,
  ConfirmState,
  DateRange,
  DigestPeriodMode,
  EscalationLevel,
  FollowUpAgendaBucket,
  FormResponse,
  QuickWaSnippet,
  RespColMap,
  RootCauseCategory,
  RootCauseInternalStatus,
  TicketActivityEntry,
  TicketActivityType,
  TicketEscalation,
  TicketOptOut,
  TicketRootCause,
  TicketRow,
  TicketStatus,
  ToastMessage,
  UploadMergeAnalysis,
} from '../types/csat';
import {
  autoDistributePicPlan,
  buildPrefilledFormUrl,
  computeDistributorHealth,
  findMatchedTicketsForResp,
  findMatches,
  fmtDate,
  formatKB,
  getDefaultFollowUpSlotIso,
  getEscalationMonitorItems,
  getFollowUpAgendaItems,
  getStorageStats,
  getTicketSlaInfo,
  gVal,
  inRange,
  nameOf,
  normPhone,
  openExternalLink,
  parseTicketDate,
  ratingOf,
  respFingerprint,
  shiftFollowUpIso,
  splitTahap,
  statusOf,
  suggestRootCauseCategory,
  validPhone,
} from '../utils/csatHelpers';
import { CsatGauge } from './CsatGauge';
import { RatingDistribution } from './RatingDistribution';
import { PaginationBar } from './PaginationBar';

/* ===== 1. Message Preview / Sequential Queue Modal ===== */
interface PreviewQueueModalProps {
  row: TicketRow | null;
  queueInfo: { pos: number; total: number } | null;
  mode?: 'initial' | 'followup' | 'reminder';
  initialText: string;
  initialPhone: string;
  quickSnippets?: QuickWaSnippet[];
  onClose: () => void;
  onSavePhone: (row: TicketRow, phone: string) => boolean;
  onResetTemplate: (row: TicketRow) => string;
  onFormatSnippet?: (row: TicketRow, tpl: string) => string;
  onSendWA: (text: string, phone: string) => void;
  onSkip: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const PreviewQueueModal: React.FC<PreviewQueueModalProps> = ({
  row,
  queueInfo,
  mode = 'initial',
  initialText,
  initialPhone,
  quickSnippets,
  onClose,
  onSavePhone,
  onResetTemplate,
  onFormatSnippet,
  onSendWA,
  onSkip,
  onNotify,
}) => {
  const [phone, setPhone] = useState(initialPhone);
  const [text, setText] = useState(initialText);
  const [snippetMode, setSnippetMode] = useState<'insert' | 'replace'>('insert');

  useEffect(() => {
    setPhone(initialPhone);
    setText(initialText);
  }, [row, initialPhone, initialText]);

  const isPhoneValid = row ? validPhone(normPhone(phone)) : false;

  useEffect(() => {
    if (!row) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (!isPhoneValid) return;
        e.preventDefault();
        onSendWA(text, phone);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [row, isPhoneValid, text, phone, onSendWA]);

  if (!row) return null;

  const handleApplySnippet = (snippetTpl: string) => {
    const resolved = onFormatSnippet ? onFormatSnippet(row, snippetTpl) : snippetTpl;
    if (snippetMode === 'replace' || !text.trim()) {
      setText(resolved);
      onNotify('Teks diganti dengan cuplikan cepat', 'info');
      return;
    }
    const sigIdx = text.indexOf('Best Regards');
    if (sigIdx > 0) {
      const before = text.slice(0, sigIdx).trimEnd();
      const after = text.slice(sigIdx);
      setText(`${before}\n\n${resolved}\n\n${after}`);
    } else {
      setText(`${text.trimEnd()}\n\n${resolved}`);
    }
    onNotify('Cuplikan cepat disisipkan ke pesan', 'info');
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Teks disalin', 'success');
    } catch {
      onNotify('Gagal menyalin teks', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-[var(--accent)]">
              {queueInfo
                ? `${mode === 'reminder' ? 'Antrian Reminder' : mode === 'followup' ? 'Antrian Follow-up' : 'Antrian'} ${queueInfo.pos + 1} dari ${queueInfo.total} • Ka ${nameOf(row, {})}`
                : `${mode === 'reminder' ? 'Reminder WA untuk' : mode === 'followup' ? 'Follow-up WA untuk' : 'Pesan untuk'} Ka ${nameOf(row, {})}`}
            </h2>
            <p className="mt-0.5 font-mono-num text-xs text-[var(--muted)]">
              {row['Ticket No']} · {row['Client Name']}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="modalPhoneInput"
              className="text-xs font-semibold text-[var(--muted)]"
            >
              Nomor penerima
            </label>
            <input
              id="modalPhoneInput"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="08xxxxxxxxxx"
              className="w-52 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono-num text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                if (onSavePhone(row, phone)) {
                  setPhone(normPhone(phone));
                  onNotify('Nomor penerima disimpan', 'success');
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan nomor
            </button>
          </div>

          {/* Quick WA Snippets Library */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text)]">
                <Zap className="h-3.5 w-3.5 text-[var(--accent)]" />
                Balasan Cepat WA
              </span>
              <div className="inline-flex rounded-md border border-[var(--border)] bg-[var(--surface)] p-0.5 text-[10px] font-semibold">
                <button
                  type="button"
                  onClick={() => setSnippetMode('insert')}
                  className={`rounded px-2 py-0.5 transition-colors whitespace-nowrap ${
                    snippetMode === 'insert'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Sisipkan
                </button>
                <button
                  type="button"
                  onClick={() => setSnippetMode('replace')}
                  className={`rounded px-2 py-0.5 transition-colors whitespace-nowrap ${
                    snippetMode === 'replace'
                      ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                      : 'text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  Ganti Isi
                </button>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(quickSnippets && quickSnippets.length > 0 ? quickSnippets : QUICK_WA_SNIPPETS).map(
                (snip) => (
                  <button
                    key={snip.id}
                    type="button"
                    onClick={() => handleApplySnippet(snip.text)}
                    title={snip.text}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                  >
                    + {snip.label}
                  </button>
                )
              )}
            </div>
          </div>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            rows={13}
            className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 font-mono-num text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
          />

          <p className="text-xs text-[var(--muted)]">
            Perubahan teks hanya berlaku untuk pengiriman pesan ini. Untuk mengubah semua pesan,
            buka menu <strong>Template WA &amp; Email</strong>. Tekan{' '}
            <kbd className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text)]">
              Ctrl+Enter
            </kbd>{' '}
            untuk kirim{queueInfo ? ' & lanjut antrean' : ''} langsung.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => setText(onResetTemplate(row))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Kembalikan ke template
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)]"
          >
            <Copy className="h-3.5 w-3.5" />
            Salin teks
          </button>
          {queueInfo && (
            <button
              type="button"
              onClick={onSkip}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--text)]"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Lewati
            </button>
          )}
          <button
            type="button"
            disabled={!isPhoneValid}
            onClick={() => onSendWA(text, phone)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
              mode === 'followup' || mode === 'reminder'
                ? 'bg-[var(--warning)] text-white hover:opacity-90'
                : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            <Send className="h-3.5 w-3.5" />
            {mode === 'reminder'
              ? 'Kirim Reminder WA'
              : mode === 'followup'
                ? 'Kirim Follow-up WA'
                : 'Kirim WA'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===== 2. Form Response Detail Modal ===== */
interface ResponseDetailModalProps {
  item: FormResponse | null;
  respCols: string[];
  respMap: RespColMap;
  onClose: () => void;
}

export const ResponseDetailModal: React.FC<ResponseDetailModalProps> = ({
  item,
  respCols,
  respMap,
  onClose,
}) => {
  if (!item) return null;
  const title =
    [gVal(item, respMap, 'kode'), gVal(item, respMap, 'nama')].filter(Boolean).join(' – ') ||
    'Detail respons';

  return (
    <div
      className="fixed inset-0 z-[56] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-base font-bold text-[var(--accent)]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {respCols.map((h, idx) => {
            const v = String(item.v[idx] || '').trim();
            if (!v || !h) return null;
            return (
              <div
                key={idx}
                className="border-b border-[var(--border)] pb-3 last:border-b-0 last:pb-0"
              >
                <div className="text-xs font-semibold text-[var(--muted)]">{h}</div>
                <div className="mt-1 whitespace-pre-wrap break-words text-sm text-[var(--text)]">
                  {v}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ===== 3. Storage Inspector Modal ===== */
interface StorageModalProps {
  open: boolean;
  bannerCount: number;
  onClose: () => void;
  onClearBanners: () => void;
}

export const StorageModal: React.FC<StorageModalProps> = ({
  open,
  bannerCount,
  onClose,
  onClearBanners,
}) => {
  if (!open) return null;
  const { items, total, pct, limit } = getStorageStats();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-center gap-2">
            <HardDrive className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-base font-bold text-[var(--text)]">Penyimpanan browser</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal penyimpanan"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div>
            <div className="flex items-center justify-between text-xs font-medium">
              <span className="text-[var(--text)] font-mono-num">
                Terpakai ± {pct}% ({formatKB(total)} dari perkiraan {formatKB(limit)})
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
              <div
                className={`h-full transition-all ${
                  pct >= 80 ? 'bg-[var(--danger)]' : 'bg-[var(--accent)]'
                }`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
              Batas sebenarnya berbeda tiap browser dan dipakai bersama data lokal situs ini.{' '}
              {pct >= 80 && (
                <strong className="text-[var(--danger)]">
                  Hampir penuh: cadangkan data, lalu hapus banner tambahan atau data yang tidak
                  dipakai.
                </strong>
              )}
            </p>
          </div>

          <div className="overflow-hidden rounded-xl border border-[var(--border)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                  <th className="px-3.5 py-2.5">Isi Penyimpanan</th>
                  <th className="px-3.5 py-2.5 text-right">Ukuran</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td colSpan={2} className="px-3.5 py-6 text-center text-[var(--muted)]">
                      Kosong atau tidak bisa dibaca.
                    </td>
                  </tr>
                ) : (
                  items.map(([k, n]) => (
                    <tr
                      key={k}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="px-3.5 py-2 font-medium text-[var(--text)]">
                        {STORE_LABELS[k] || `Lainnya: ${k}`}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono-num text-[var(--muted)]">
                        {formatKB(n)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {bannerCount > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClearBanners}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus {bannerCount} banner tambahan
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ===== 4. Presentation Mode Overlay ===== */
interface PresentationModalProps {
  open: boolean;
  rows: TicketRow[];
  sourceName: string;
  period: DateRange | null;
  target: number;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  onClose: () => void;
}

export const PresentationModal: React.FC<PresentationModalProps> = ({
  open,
  rows,
  sourceName,
  period,
  target,
  statuses,
  sent,
  onClose,
}) => {
  if (!open) return null;

  const R = period ? rows.filter((r) => inRange(r, period.a, period.b)) : rows;
  const list = R.map(ratingOf).filter((v): v is number => v !== null);
  const n = R.length;
  const contacted = R.filter((r) => statusOf(r, statuses, sent) !== 'Belum').length;
  const doneCount = R.filter((r) => statusOf(r, statuses, sent) === 'Selesai').length;
  const lowCount = list.filter((v) => v <= 2).length;
  const onlyLow = list.length > 0 && list.every((v) => v <= 2);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Mode presentasi"
      className="fixed inset-0 z-50 overflow-y-auto bg-[var(--bg)] px-4 py-6 text-[var(--text)] sm:px-10 sm:py-8"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div>
            <h2 className="text-2xl font-extrabold tracking-tight text-[var(--accent)] sm:text-3xl">
              Evaluasi CSAT L1 DMS
            </h2>
            <p className="mt-1 font-mono-num text-xs text-[var(--muted)] sm:text-sm">
              Sumber: {sourceName} • {n} tiket, {list.length} dengan rating
              {period ? ` • periode ${fmtDate(period.a)} – ${fmtDate(period.b)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--text)]"
          >
            <X className="h-4 w-4" />
            Tutup (Esc)
          </button>
        </div>

        {onlyLow && (
          <div className="flex items-center gap-2 rounded-xl border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-4 py-3 text-sm font-medium text-[var(--warning)]">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              Catatan: data ini hanya berisi rating 1–2, sehingga rata-ratanya bukan skor CSAT
              keseluruhan.
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h3 className="mb-2 text-sm font-bold text-[var(--text)]">Rata-rata CSAT</h3>
            <CsatGauge ratings={list} target={target} />
          </div>
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6">
            <h3 className="mb-2 text-sm font-bold text-[var(--text)]">Sebaran rating</h3>
            <RatingDistribution ratings={list} />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'Total tiket', val: n },
            { label: 'Rating ≤ 2', val: lowCount },
            { label: 'Sudah dihubungi', val: `${contacted} / ${n}` },
            { label: 'Selesai', val: `${doneCount} / ${n}` },
          ].map((c) => (
            <div
              key={c.label}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-center"
            >
              <div className="font-mono-num text-3xl font-extrabold text-[var(--accent)] sm:text-4xl">
                {c.val}
              </div>
              <div className="mt-1.5 text-sm font-medium text-[var(--muted)]">{c.label}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ===== 5. In-App Confirm / Notice Dialog (Replaces native confirm/alert) ===== */
interface ConfirmDialogProps {
  state: ConfirmState | null;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ state, onCancel }) => {
  if (!state) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="border-b border-[var(--border)] px-5 py-4">
          <h3 className="text-base font-bold text-[var(--text)]">{state.title}</h3>
        </div>
        <div className="px-5 py-4 text-sm leading-relaxed text-[var(--muted)] whitespace-pre-line">
          {state.message}
        </div>
        <div className="flex justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3">
          {state.cancelLabel !== '' && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--text)]"
            >
              {state.cancelLabel || 'Batal'}
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              const fn = state.onConfirm;
              onCancel();
              fn();
            }}
            className={`rounded-lg px-4 py-2 text-xs font-semibold text-white transition-colors ${
              state.destructive
                ? 'bg-[var(--danger)] hover:opacity-90'
                : 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
            }`}
          >
            {state.confirmLabel || 'Lanjutkan'}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===== 6. Toast Stack ===== */
export const ToastBar: React.FC<{ toasts: ToastMessage[] }> = ({ toasts }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="pointer-events-none fixed bottom-5 left-1/2 z-[70] flex -translate-x-1/2 flex-col items-center gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className="anim-toast rounded-lg border border-slate-700/60 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
};

/* ===== 7. Ticket Activity History & SLA Modal ===== */
interface TicketHistoryModalProps {
  row: TicketRow | null;
  entries: TicketActivityEntry[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  via: Record<string, string>;
  notes: Record<string, string>;
  names: Record<string, string>;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly?: boolean;
  slaHolidays?: string[];
  clientContacts?: Record<string, ClientContactOverride>;
  onClose: () => void;
}

const ACTIVITY_META: Record<
  TicketActivityType,
  {
    label: string;
    badgeClass: string;
    Icon: React.ComponentType<{ className?: string }>;
  }
> = {
  phone_call: {
    label: 'Panggilan Telepon',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    Icon: PhoneCall,
  },
  wa_sent: {
    label: 'WA Terkirim',
    badgeClass: 'bg-[var(--success-soft)] text-[var(--success)]',
    Icon: Send,
  },
  wa_followup: {
    label: 'Follow-up WA',
    badgeClass: 'bg-[var(--warning-soft)] text-[var(--warning)]',
    Icon: Clock,
  },
  wa_reminder: {
    label: 'Reminder WA',
    badgeClass: 'bg-[var(--warning-soft)] text-[var(--warning)]',
    Icon: BellRing,
  },
  email_sent: {
    label: 'Email Terkirim',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    Icon: Mail,
  },
  status_changed: {
    label: 'Ubah Status',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    Icon: CheckCircle2,
  },
  note_updated: {
    label: 'Catatan Diperbarui',
    badgeClass: 'bg-[var(--surface-subtle)] text-[var(--text)]',
    Icon: FileText,
  },
  bulk_status: {
    label: 'Status Massal',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    Icon: Layers,
  },
  bulk_note: {
    label: 'Catatan Massal',
    badgeClass: 'bg-[var(--surface-subtle)] text-[var(--text)]',
    Icon: Layers,
  },
  assigned: {
    label: 'Penugasan PIC',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    Icon: UserCheck,
  },
  escalated: {
    label: 'Eskalasi L2/Spv',
    badgeClass: 'bg-[var(--danger-soft)] text-[var(--danger)]',
    Icon: ShieldAlert,
  },
  optout_changed: {
    label: 'Status Opt-Out',
    badgeClass: 'bg-[var(--warning-soft)] text-[var(--warning)]',
    Icon: Ban,
  },
  root_cause_updated: {
    label: 'Root Cause & Action Plan',
    badgeClass: 'bg-[var(--accent-soft)] text-[var(--accent)]',
    Icon: Tags,
  },
};

export const TicketHistoryModal: React.FC<TicketHistoryModalProps> = ({
  row,
  entries,
  statuses,
  sent,
  via,
  notes,
  names,
  slaHoursThreshold,
  slaRating1Hours,
  slaWorkingHoursOnly = true,
  slaHolidays = [],
  clientContacts,
  onClose,
}) => {
  if (!row) return null;
  const k = row['Ticket No'];
  const st = statusOf(row, statuses, sent);
  const sla = getTicketSlaInfo(
    row,
    statuses,
    sent,
    slaHoursThreshold,
    slaWorkingHoursOnly,
    slaHolidays,
    slaRating1Hours
  );
  const n = ratingOf(row);
  const reqName = nameOf(row, names, clientContacts);
  const curNote = notes[k] || '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <History className="h-4 w-4 text-[var(--accent)] shrink-0" />
              <h2 className="text-base font-bold text-[var(--text)]">
                Riwayat Aktivitas · <span className="font-mono-num">{k}</span>
              </h2>
              {sla.breached && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--danger-soft)] px-2 py-0.5 text-[11px] font-bold text-[var(--danger)]">
                  <AlertTriangle className="h-3 w-3" />
                  Prioritas SLA (&gt; {sla.thresholdUsed} jam)
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[var(--muted)]">
              Ka {reqName} · {row['Client Code']} – {row['Client Name']} · Agent:{' '}
              <strong className="text-[var(--text)]">{row['Resolver'] || '–'}</strong>
              {n !== null ? ` · Rating ${n}★` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup riwayat"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)] shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {/* Status & SLA Summary */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Status Saat Ini
              </div>
              <div className="mt-1 text-sm font-bold text-[var(--text)]">{st}</div>
              {sent[k] && (
                <div className="mt-0.5 font-mono-num text-[11px] text-[var(--muted)]">
                  Kirim {sent[k]} {via[k] ? '· Email' : '· WA'}
                </div>
              )}
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Tanggal Tiket / Aktivitas
              </div>
              <div className="mt-1 font-mono-num text-xs font-semibold text-[var(--text)]">
                {row['Date'] || '–'}
              </div>
              {row['Latest Activity Date'] && (
                <div className="mt-0.5 font-mono-num text-[11px] text-[var(--muted)]">
                  Update: {row['Latest Activity Date']}
                </div>
              )}
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Evaluasi SLA
              </div>
              <div
                className={`mt-1 text-xs font-bold ${
                  sla.breached
                    ? 'text-[var(--danger)]'
                    : sla.isLowRating && !sla.isPending
                      ? 'text-[var(--success)]'
                      : 'text-[var(--text)]'
                }`}
              >
                {sla.breached
                  ? `Melewati SLA (${sla.elapsedLabel})`
                  : sla.isLowRating && !sla.isPending
                    ? 'Sudah Ditindaklanjuti'
                    : sla.isLowRating
                      ? `Dalam batas SLA (${sla.elapsedLabel || '–'})`
                      : 'Normal (Rating ≥ 3)'}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--muted)]">
                Batas SLA: {sla.thresholdUsed} jam{n === 1 ? ' (Khusus Rating 1)' : ''} ·{' '}
                {slaWorkingHoursOnly ? 'jam kerja Sen–Sab 08–20 WIB' : 'kalender 24 jam'}
              </div>
            </div>
          </div>

          {curNote && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Catatan Terakhir
              </div>
              <div className="mt-1 whitespace-pre-wrap text-xs text-[var(--text)]">{curNote}</div>
            </div>
          )}

          {/* Timeline */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                Jejak Waktu Tindakan ({entries.length})
              </h3>
            </div>

            {entries.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-8 text-center text-xs text-[var(--muted)]">
                Belum ada aktivitas tercatat untuk tiket ini. Pengiriman WA, follow-up, email,
                perubahan status, dan pembaruan catatan akan tercatat otomatis di sini.
              </div>
            ) : (
              <div className="space-y-2">
                {entries.map((item) => {
                  const meta = ACTIVITY_META[item.type] || ACTIVITY_META.status_changed;
                  const Icon = meta.Icon;
                  return (
                    <div
                      key={item.id}
                      className="flex items-start gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5"
                    >
                      <span
                        className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        <Icon className="h-3 w-3" />
                        {meta.label}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-[var(--text)] whitespace-pre-wrap break-words">
                          {item.detail}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 font-mono-num text-[11px] text-[var(--muted)]">
                          <span>{item.at}</span>
                          {item.actorName && (
                            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-sans text-[10px] font-semibold text-[var(--accent)]">
                              oleh {item.actorName}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== 8. Form Response Filled Notification Modal ===== */
interface FormResponseNotificationModalProps {
  open: boolean;
  items: FormResponse[];
  unseenKeys: Set<string>;
  rows: TicketRow[];
  respMap: RespColMap;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  autoMarkResponded?: boolean;
  onToggleAutoMark?: (next: boolean) => void;
  onMarkSeenAndClose: () => void;
  onRemindLater: () => void;
  onGoToRespTab: () => void;
  onOpenDetail: (item: FormResponse) => void;
  onMarkTicketsStatus: (tickets: TicketRow[], status: TicketStatus) => void;
}

export const FormResponseNotificationModal: React.FC<FormResponseNotificationModalProps> = ({
  open,
  items,
  unseenKeys,
  rows,
  respMap,
  statuses,
  sent,
  autoMarkResponded = true,
  onToggleAutoMark,
  onMarkSeenAndClose,
  onRemindLater,
  onGoToRespTab,
  onOpenDetail,
  onMarkTicketsStatus,
}) => {
  if (!open || items.length === 0) return null;

  const enriched = items
    .map((item) => {
      const fp = respFingerprint(item, respMap);
      const isNew = unseenKeys.has(fp);
      const matchedTickets = findMatchedTicketsForResp(item, rows, respMap);
      const pendingTickets = matchedTickets.filter((t) => {
        const st = statusOf(t, statuses, sent);
        return st === 'Belum' || st === 'Dikirim';
      });
      return { item, fp, isNew, matchedTickets, pendingTickets };
    })
    .sort((a, b) => {
      if (a.isNew !== b.isNew) return a.isNew ? -1 : 1;
      if (a.matchedTickets.length !== b.matchedTickets.length) {
        return b.matchedTickets.length - a.matchedTickets.length;
      }
      return (b.item.d?.getTime() || 0) - (a.item.d?.getTime() || 0);
    });

  const newCount = enriched.filter((e) => e.isNew).length;
  const matchedEntries = enriched.filter((e) => e.matchedTickets.length > 0);
  const allPendingMatchedTickets = Array.from(
    new Map(
      matchedEntries
        .flatMap((e) => e.pendingTickets)
        .map((t) => [t['Ticket No'], t] as const)
    ).values()
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onRemindLater();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Notifikasi Respons Form Sudah Isi"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] bg-[var(--accent-soft)]/45 px-5 py-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-sm">
              <BellRing className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-extrabold text-[var(--text)]">
                {newCount > 0
                  ? `${newCount} Respons Form Baru Terdeteksi`
                  : `${items.length} Respons Form Sudah Mengisi`}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Total <strong className="text-[var(--text)]">{items.length}</strong> respons form
                masuk ·{' '}
                <strong className="text-[var(--success)]">{matchedEntries.length}</strong> cocok
                dengan tiket CSAT aktif
                {allPendingMatchedTickets.length > 0 && (
                  <>
                    {' '}
                    ·{' '}
                    <strong className="text-[var(--warning)]">
                      {allPendingMatchedTickets.length} tiket belum ditandai Dibalas/Selesai
                    </strong>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRemindLater}
            aria-label="Tutup popup notifikasi"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)] shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {allPendingMatchedTickets.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--warning-soft)]/50 px-5 py-2.5 text-xs">
            <span className="font-medium text-[var(--text)]">
              Ada <strong>{allPendingMatchedTickets.length}</strong> tiket yang sudah mengisi form
              tetapi statusnya masih <em>Belum</em> / <em>Dikirim</em>.
            </span>
            <button
              type="button"
              onClick={() => onMarkTicketsStatus(allPendingMatchedTickets, 'Dibalas')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
            >
              <Check className="h-3.5 w-3.5" />
              Tandai Semua Sudah Dibalas ({allPendingMatchedTickets.length})
            </button>
          </div>
        )}

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {enriched.map(({ item, fp, isNew, matchedTickets, pendingTickets }) => {
            const kode = gVal(item, respMap, 'kode') || '–';
            const nama = gVal(item, respMap, 'nama');
            const alasan = gVal(item, respMap, 'alasan');
            const tahaps = splitTahap(gVal(item, respMap, 'tahap'));
            const ts = respMap.ts >= 0 ? item.v[respMap.ts] : '';
            const shortAlasan =
              alasan.length > 160 ? alasan.slice(0, 160).replace(/\s+\S*$/, '') + ' …' : alasan;

            return (
              <div
                key={fp}
                className={`rounded-xl border p-3.5 space-y-2 transition-colors ${
                  isNew
                    ? 'border-[var(--accent)]/50 bg-[var(--accent-soft)]/25'
                    : 'border-[var(--border)] bg-[var(--surface-subtle)]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {isNew && (
                        <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--accent-fg)]">
                          Baru
                        </span>
                      )}
                      <span className="font-mono-num text-xs font-bold text-[var(--text)]">
                        {kode}
                      </span>
                      {nama && (
                        <span className="text-xs font-semibold text-[var(--text)]">– {nama}</span>
                      )}
                      {ts && (
                        <span className="font-mono-num text-[11px] text-[var(--muted)]">
                          · {ts}
                        </span>
                      )}
                    </div>

                    {matchedTickets.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {matchedTickets.map((t) => {
                          const st = statusOf(t, statuses, sent);
                          return (
                            <span
                              key={t['Ticket No']}
                              className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono-num text-[11px] font-semibold ${
                                st === 'Selesai' || st === 'Dibalas'
                                  ? 'bg-[var(--success-soft)] text-[var(--success)]'
                                  : 'bg-[var(--warning-soft)] text-[var(--warning)]'
                              }`}
                            >
                              <CheckCircle2 className="h-3 w-3" />
                              {t['Ticket No']} ({st})
                            </span>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="text-[11px] text-[var(--muted)]">
                        Belum cocok dengan tiket di dataset aktif
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {pendingTickets.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onMarkTicketsStatus(pendingTickets, 'Dibalas')}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--success)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-90"
                      >
                        <Check className="h-3 w-3" />
                        Tandai Dibalas
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenDetail(item)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <FileText className="h-3 w-3" />
                      Detail
                    </button>
                  </div>
                </div>

                {shortAlasan && (
                  <p className="text-xs text-[var(--text)] leading-relaxed">“{shortAlasan}”</p>
                )}

                {tahaps.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {tahaps.map((t, idx) => (
                      <span
                        key={idx}
                        className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[10px] font-medium text-[var(--warning)]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onRemindLater}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
            >
              Ingatkan nanti
            </button>
            {onToggleAutoMark && (
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--text)]">
                <input
                  type="checkbox"
                  checked={autoMarkResponded}
                  onChange={(e) => onToggleAutoMark(e.target.checked)}
                  className="rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
                />
                <span>Auto-ubah ke Dibalas saat form terisi</span>
              </label>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onGoToRespTab}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              Buka Tab Respons Form
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onMarkSeenAndClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Tandai Sudah Dibaca
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== 9. Call Result Quick Logger Modal ===== */
const CALL_OUTCOME_PRESETS: Array<{
  id: string;
  label: string;
  suggestedStatus: TicketStatus | null;
  defaultNote: string;
  openFormSuggested?: boolean;
}> = [
  {
    id: 'promised',
    label: 'Terhubung – Janji Isi Form',
    suggestedStatus: 'Dikirim',
    defaultNote: 'Dihubungi via telepon — distributor bersedia & berjanji mengisi form evaluasi CSAT.',
  },
  {
    id: 'assisted',
    label: 'Terhubung – Dibantu Isi Form',
    suggestedStatus: 'Dibalas',
    defaultNote: 'Dihubungi via telepon & dibantu pengisian form evaluasi CSAT secara langsung.',
    openFormSuggested: true,
  },
  {
    id: 'resolved',
    label: 'Terhubung – Selesai Dijelaskan',
    suggestedStatus: 'Selesai',
    defaultNote: 'Dihubungi via telepon — penjelasan kendala selesai disampaikan & diterima baik.',
  },
  {
    id: 'no_answer',
    label: 'Tidak Diangkat / Sibuk',
    suggestedStatus: null,
    defaultNote: 'Dihubungi via telepon — belum terhubung / tidak diangkat.',
  },
  {
    id: 'invalid',
    label: 'Nomor Tidak Aktif / Salah Sambung',
    suggestedStatus: null,
    defaultNote: 'Dihubungi via telepon — nomor tidak aktif / perlu verifikasi nomor penerima.',
  },
];

interface CallResultModalProps {
  row: TicketRow | null;
  phone: string;
  reqName: string;
  currentStatus: TicketStatus;
  currentNote: string;
  currentFollowUpDue?: string;
  onClose: () => void;
  onSaveResult: (payload: {
    outcomeLabel: string;
    noteText: string;
    appendNote: boolean;
    nextStatus: TicketStatus | null;
    openFormAfter: boolean;
    followUpAt?: string;
  }) => void;
}

export const CallResultModal: React.FC<CallResultModalProps> = ({
  row,
  phone,
  reqName,
  currentStatus,
  currentNote,
  currentFollowUpDue = '',
  onClose,
  onSaveResult,
}) => {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('promised');
  const [noteText, setNoteText] = useState<string>(CALL_OUTCOME_PRESETS[0].defaultNote);
  const [nextStatus, setNextStatus] = useState<TicketStatus | ''>('Dikirim');
  const [appendNote, setAppendNote] = useState<boolean>(true);
  const [followUpAt, setFollowUpAt] = useState<string>(currentFollowUpDue);

  useEffect(() => {
    if (!row) return;
    const first = CALL_OUTCOME_PRESETS[0];
    setSelectedPresetId(first.id);
    setNoteText(first.defaultNote);
    setNextStatus(
      currentStatus === 'Belum' ? 'Dikirim' : ''
    );
    setAppendNote(true);
    setFollowUpAt(currentFollowUpDue || '');
  }, [row, currentStatus, currentFollowUpDue]);

  useEffect(() => {
    if (!row) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [row, onClose]);

  if (!row) return null;

  const activePreset =
    CALL_OUTCOME_PRESETS.find((p) => p.id === selectedPresetId) || CALL_OUTCOME_PRESETS[0];

  const handleSelectPreset = (preset: (typeof CALL_OUTCOME_PRESETS)[number]) => {
    setSelectedPresetId(preset.id);
    setNoteText(preset.defaultNote);
    if (preset.suggestedStatus) {
      if (currentStatus === 'Selesai' && preset.suggestedStatus !== 'Selesai') {
        setNextStatus('');
      } else {
        setNextStatus(preset.suggestedStatus);
      }
    } else {
      setNextStatus('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Catat Hasil Panggilan Telepon"
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <PhoneCall className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text)]">
                Catat Hasil Panggilan · {row['Ticket No']}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Ka {reqName} · +{phone} · {row['Client Code']} ({row['Client Name']})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal hasil call"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <div className="mb-2 text-xs font-semibold text-[var(--text)]">
              Pilih Hasil Panggilan
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {CALL_OUTCOME_PRESETS.map((preset) => {
                const selected = preset.id === selectedPresetId;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                      selected
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]/60'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[var(--text)]">
              Catatan Hasil Panggilan
            </label>
            <textarea
              rows={3}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Tulis detail percakapan atau kendala yang disampaikan distributor…"
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
            {currentNote.trim() && (
              <label className="mt-1.5 inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--muted)]">
                <input
                  type="checkbox"
                  checked={appendNote}
                  onChange={(e) => setAppendNote(e.target.checked)}
                  className="rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
                />
                <span>Tambahkan di bawah catatan lama (tidak menimpa catatan sebelumnya)</span>
              </label>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
            <div className="text-xs">
              <div className="font-semibold text-[var(--text)]">Perbarui Status Tiket</div>
              <div className="text-[11px] text-[var(--muted)]">
                Status saat ini: <strong className="text-[var(--text)]">{currentStatus}</strong>
              </div>
            </div>
            <select
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value as TicketStatus | '')}
              aria-label="Ubah status setelah call"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="">Biarkan tetap ({currentStatus})</option>
              {STATUSES.map((st) => (
                <option key={st} value={st}>
                  Ubah ke {st}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text)]">
                <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Jadwal Follow-up / Telepon Ulang (Opsional)</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setFollowUpAt(getDefaultFollowUpSlotIso(1, 9, 0))}
                  className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Besok 09:00
                </button>
                <button
                  type="button"
                  onClick={() => setFollowUpAt(getDefaultFollowUpSlotIso(2, 9, 0))}
                  className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  +2 Hari
                </button>
                {followUpAt && (
                  <button
                    type="button"
                    onClick={() => setFollowUpAt('')}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>
            <input
              type="datetime-local"
              value={followUpAt}
              onChange={(e) => setFollowUpAt(e.target.value)}
              aria-label="Jadwal follow-up atau telepon ulang"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            Lewati
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onSaveResult({
                  outcomeLabel: activePreset.label,
                  noteText,
                  appendNote,
                  nextStatus: nextStatus || null,
                  openFormAfter: true,
                  followUpAt,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/60 bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
            >
              <ClipboardList className="h-3.5 w-3.5" />
              Simpan &amp; Buka Form
            </button>
            <button
              type="button"
              onClick={() =>
                onSaveResult({
                  outcomeLabel: activePreset.label,
                  noteText,
                  appendNote,
                  nextStatus: nextStatus || null,
                  openFormAfter: false,
                  followUpAt,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan Hasil Call
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== 10. Pre-filled Embedded Google Form Modal ===== */
interface FormEmbedModalProps {
  row: TicketRow | null;
  formUrl?: string;
  hasResponded: boolean;
  isLoadingSheet: boolean;
  onRefreshResponses: () => void;
  onNotify?: (msg: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  onClose: () => void;
}

export const FormEmbedModal: React.FC<FormEmbedModalProps> = ({
  row,
  formUrl,
  hasResponded,
  isLoadingSheet,
  onRefreshResponses,
  onNotify,
  onClose,
}) => {
  const [showQr, setShowQr] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState('');

  const externalUrl = row ? buildPrefilledFormUrl(row, false, formUrl) : '';
  const embedUrl = row ? buildPrefilledFormUrl(row, true, formUrl) : '';

  useEffect(() => {
    setShowQr(false);
    setQrDataUrl('');
  }, [row]);

  useEffect(() => {
    if (!row || !showQr || !externalUrl) return;
    let cancelled = false;
    QRCode.toDataURL(externalUrl, {
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [row, showQr, externalUrl]);

  useEffect(() => {
    if (!row) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [row, onClose]);

  if (!row) return null;

  const handleCopyFormUrl = async () => {
    try {
      await navigator.clipboard.writeText(externalUrl);
      onNotify?.('Link Google Form pre-fill disalin', 'success');
    } catch {
      onNotify?.('Gagal menyalin tautan form', 'warning');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Isi Google Form Evaluasi CSAT"
        className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-[var(--text)]">
                Google Form Evaluasi CSAT · {row['Ticket No']}
              </h2>
              {hasResponded && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--success-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--success)]">
                  <CheckCircle2 className="h-3 w-3" />
                  Sudah ada respons tercatat
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Pre-fill otomatis: <strong className="text-[var(--text)]">{row['Client Code']}</strong>{' '}
              – {row['Client Name']}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQr((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                showQr
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
              }`}
            >
              <QrCode className="h-3.5 w-3.5" />
              QR Code Form
            </button>
            <button
              type="button"
              onClick={onRefreshResponses}
              disabled={isLoadingSheet}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50 whitespace-nowrap"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isLoadingSheet ? 'animate-spin' : ''}`} />
              Muat Ulang Respons
            </button>
            <button
              type="button"
              onClick={() => openExternalLink(externalUrl)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Buka di Tab Baru
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup form"
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {showQr && (
          <div className="flex flex-wrap items-center gap-4 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code Form CSAT ${row['Client Code']}`}
                className="h-32 w-32 shrink-0 rounded-xl border border-[var(--border)] bg-white p-1.5"
              />
            ) : (
              <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--muted)]">
                Membuat QR…
              </div>
            )}
            <div className="min-w-0 flex-1 space-y-2 text-xs">
              <div className="font-bold text-[var(--text)]">
                QR Code Google Form Pre-fill ({row['Client Code']} – {row['Client Name']})
              </div>
              <p className="text-[11px] leading-relaxed text-[var(--muted)]">
                Distributor dapat langsung memindai QR Code ini dengan kamera HP saat video call,
                telepon, atau kunjungan lapangan tanpa perlu mengetik ulang tautan.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {qrDataUrl && (
                  <a
                    href={qrDataUrl}
                    download={`qr-csat-${(row['Client Code'] || 'form').replace(/[^a-zA-Z0-9_-]/g, '')}.png`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Unduh QR (.png)
                  </a>
                )}
                <button
                  type="button"
                  onClick={handleCopyFormUrl}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Salin Link Form
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-2 text-[11px] text-[var(--muted)]">
          Kode &amp; Nama Distributor sudah terisi otomatis pada formulir di bawah (cocok untuk pengisian langsung saat menelepon distributor). Jika form meminta login Google dan halaman di bawah tampak kosong, klik <strong className="text-[var(--text)]">Buka di Tab Baru</strong>.
        </div>

        <div className="flex-1 overflow-hidden bg-white">
          <iframe
            src={embedUrl}
            title={`Google Form CSAT ${row['Ticket No']}`}
            className="h-[68vh] w-full border-0"
          />
        </div>
      </div>
    </div>
  );
};

/* ===== 11. Distributor Repeat Case Modal ===== */
interface RepeatCaseModalProps {
  data: { clientCode: string; clientName: string; tickets: TicketRow[] } | null;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  notes: Record<string, string>;
  names: Record<string, string>;
  resp: FormResponse[];
  respMap: RespColMap;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly?: boolean;
  slaHolidays?: string[];
  clientContacts?: Record<string, ClientContactOverride>;
  onFilterClient: (clientCode: string) => void;
  onOpenHistory: (row: TicketRow) => void;
  onOpenRespDetail: (item: FormResponse) => void;
  onClose: () => void;
}

export const RepeatCaseModal: React.FC<RepeatCaseModalProps> = ({
  data,
  statuses,
  sent,
  notes,
  names,
  resp,
  respMap,
  slaHoursThreshold,
  slaRating1Hours,
  slaWorkingHoursOnly = true,
  slaHolidays = [],
  clientContacts,
  onFilterClient,
  onOpenHistory,
  onOpenRespDetail,
  onClose,
}) => {
  useEffect(() => {
    if (!data) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [data, onClose]);

  if (!data) return null;

  const sortedTickets = data.tickets.slice().sort((a, b) => {
    const da = parseTicketDate(a['Date'])?.getTime() || 0;
    const db = parseTicketDate(b['Date'])?.getTime() || 0;
    return db - da;
  });

  const ratedNums = sortedTickets
    .map((t) => ratingOf(t))
    .filter((n): n is number => n !== null);
  const lowCount = ratedNums.filter((n) => n <= 2).length;
  const avgStr = ratedNums.length
    ? (ratedNums.reduce((s, n) => s + n, 0) / ratedNums.length).toFixed(2)
    : '–';
  const filledCount = sortedTickets.filter((t) => findMatches(t, resp, respMap).length > 0).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Riwayat Kasus Berulang Distributor"
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--warning-soft)] text-[var(--warning)]">
              <Repeat className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Kasus Berulang · {data.clientCode}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">{data.clientName || 'Distributor'}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal repeat case"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3 sm:grid-cols-4">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
            <div className="text-[11px] text-[var(--muted)]">Total Tiket</div>
            <div className="font-mono-num text-base font-bold text-[var(--text)]">
              {sortedTickets.length}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
            <div className="text-[11px] text-[var(--muted)]">Rating ≤ 2</div>
            <div className="font-mono-num text-base font-bold text-[var(--danger)]">
              {lowCount}
            </div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
            <div className="text-[11px] text-[var(--muted)]">Rata-rata CSAT</div>
            <div className="font-mono-num text-base font-bold text-[var(--accent)]">{avgStr}</div>
          </div>
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
            <div className="text-[11px] text-[var(--muted)]">Isi Form</div>
            <div className="font-mono-num text-base font-bold text-[var(--success)]">
              {filledCount}
            </div>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {sortedTickets.map((t) => {
            const k = t['Ticket No'];
            const st = statusOf(t, statuses, sent);
            const n = ratingOf(t);
            const sla = getTicketSlaInfo(
              t,
              statuses,
              sent,
              slaHoursThreshold,
              slaWorkingHoursOnly,
              slaHolidays,
              slaRating1Hours
            );
            const matches = findMatches(t, resp, respMap);
            const note = notes[k] || '';

            return (
              <div
                key={k}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num text-xs font-bold text-[var(--text)]">{k}</span>
                    <span className="font-mono-num text-[11px] text-[var(--muted)]">
                      {t['Date']}
                    </span>
                    {n !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-mono-num text-[11px] font-bold ${
                          n <= 2
                            ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                            : n === 3
                              ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                              : 'bg-[var(--success-soft)] text-[var(--success)]'
                        }`}
                      >
                        {n}
                        <Star className="h-3 w-3 fill-current" />
                      </span>
                    )}
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                        st === 'Belum'
                          ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                          : 'bg-[var(--success-soft)] text-[var(--success)]'
                      }`}
                    >
                      {st}
                    </span>
                    {sla.breached && (
                      <span className="rounded bg-[var(--danger-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--danger)]">
                        Lewat SLA · {sla.elapsedLabel}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {matches.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenRespDetail(matches[0]);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--success)]/40 bg-[var(--success-soft)] px-2 py-1 text-[11px] font-semibold text-[var(--success)] hover:opacity-90"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        Form Terisi
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onOpenHistory(t);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                    >
                      <History className="h-3 w-3" />
                      Riwayat
                    </button>
                  </div>
                </div>

                <div className="text-[11px] text-[var(--muted)]">
                  Requestor: <strong className="text-[var(--text)]">{nameOf(t, names, clientContacts)}</strong> ·
                  Agent L1: <strong className="text-[var(--text)]">{t['Resolver'] || '–'}</strong>
                </div>

                {t['CSAT Answer'] && (
                  <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text)]">
                    “{t['CSAT Answer']}”
                  </div>
                )}

                {note.trim() && (
                  <div className="text-[11px] text-[var(--muted)]">
                    <span className="font-semibold text-[var(--text)]">Catatan tim:</span> {note}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => {
              onFilterClient(data.clientCode);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/60 bg-[var(--accent-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
          >
            Filter Tabel ke {data.clientCode}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===== 12. Daily & Weekly WhatsApp Digest Modal ===== */
interface DailyDigestModalProps {
  open: boolean;
  buildDigest: (mode: DigestPeriodMode) => string;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  onClose: () => void;
}

export const DailyDigestModal: React.FC<DailyDigestModalProps> = ({
  open,
  buildDigest,
  onNotify,
  onClose,
}) => {
  const [periodMode, setPeriodMode] = useState<DigestPeriodMode>('daily');
  const [text, setText] = useState('');

  useEffect(() => {
    if (open) {
      setText(buildDigest(periodMode));
    }
  }, [open, periodMode, buildDigest]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify(
        periodMode === 'weekly'
          ? 'Rekap mingguan disalin ke clipboard — siap ditempel ke grup WA Leader'
          : 'Rekap harian disalin ke clipboard — siap ditempel ke grup WA Leader',
        'success'
      );
    } catch {
      onNotify('Gagal menyalin otomatis, silakan salin manual dari kotak teks', 'warning');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Rekap Evaluasi WhatsApp Leader"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Share2 className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                {periodMode === 'weekly'
                  ? 'Rekap Mingguan (7 Hari) Siap Kirim ke WhatsApp'
                  : 'Rekap Harian Siap Kirim ke WhatsApp'}
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {periodMode === 'weekly'
                  ? 'Perbandingan performa 7 hari terakhir, Pareto root cause & top antrean per agent.'
                  : 'Ringkasan skor CSAT, progres tindak lanjut, lewat SLA, dan topik keluhan teratas.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setPeriodMode('daily')}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  periodMode === 'daily'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Harian
              </button>
              <button
                type="button"
                onClick={() => setPeriodMode('weekly')}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  periodMode === 'weekly'
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Mingguan (7 Hari)
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal rekap"
              className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          <div className="flex items-center justify-between text-xs text-[var(--muted)]">
            <span>Anda dapat menyunting teks sebelum menyalin atau mengirim ke grup WA.</span>
            <span className="font-mono-num">{text.length} karakter</span>
          </div>
          <textarea
            rows={15}
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-label="Teks rekap WhatsApp"
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 font-mono-num text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={() => setText(buildDigest(periodMode))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Muat Ulang Ringkasan
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Copy className="h-3.5 w-3.5" />
              Salin Rekap
            </button>
            <button
              type="button"
              onClick={() => openExternalLink(`https://wa.me/?text=${encodeURIComponent(text)}`)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <Send className="h-3.5 w-3.5" />
              Kirim ke WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== 13. Escalation to L2 / Supervisor Modal ===== */
interface EscalationModalProps {
  row: TicketRow | null;
  existing: TicketEscalation | null;
  note: string;
  reqName: string;
  reqPhone: string;
  onSave: (payload: {
    level: EscalationLevel;
    reason: string;
    l2Ticket: string;
    resolved: boolean;
  }) => void;
  onRemove?: () => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  onClose: () => void;
}

export const EscalationModal: React.FC<EscalationModalProps> = ({
  row,
  existing,
  note,
  reqName,
  reqPhone,
  onSave,
  onRemove,
  onNotify,
  onClose,
}) => {
  const [level, setLevel] = useState<EscalationLevel>('L2 DMS');
  const [l2Ticket, setL2Ticket] = useState('');
  const [reason, setReason] = useState('');
  const [resolved, setResolved] = useState(false);

  useEffect(() => {
    if (!row) return;
    if (existing) {
      setLevel(existing.level);
      setL2Ticket(existing.l2Ticket || '');
      setReason(existing.reason || '');
      setResolved(Boolean(existing.resolved));
    } else {
      setLevel('L2 DMS');
      const rawL2 = String(row['L2 Ticket'] || '').trim();
      setL2Ticket(rawL2 && rawL2 !== '-' ? rawL2 : '');
      const seedParts = [
        row['CSAT Answer'] ? `Keluhan CSAT: "${row['CSAT Answer']}"` : '',
        note.trim() ? `Catatan L1: ${note.trim()}` : '',
        !row['CSAT Answer'] && !note.trim() && row['Description']
          ? `Detail case: ${String(row['Description']).slice(0, 200)}`
          : '',
      ].filter(Boolean);
      setReason(seedParts.join('\n'));
      setResolved(false);
    }
  }, [row, existing, note]);

  useEffect(() => {
    if (!row) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [row, onClose]);

  if (!row) return null;

  const k = row['Ticket No'];
  const n = ratingOf(row);
  const briefText = [
    `*ESKALASI KASUS CSAT (${level.toUpperCase()})*`,
    `Ticket No: ${k}`,
    `Tanggal Tiket: ${row['Date'] || '–'}`,
    `Distributor: ${row['Client Code'] || '–'} – ${row['Client Name'] || '–'}`,
    `Requestor: ${reqName}${reqPhone ? ` (+${reqPhone})` : ''}`,
    `Agent L1: ${row['Resolver'] || '–'}`,
    `Rating CSAT: ${n !== null ? `${n}★` : '–'}`,
    ...(l2Ticket.trim() ? [`Referensi Tiket L2: ${l2Ticket.trim()}`] : []),
    '',
    '*Kronologi & Alasan Eskalasi:*',
    reason.trim() || '(Belum diisi)',
  ].join('\n');

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(briefText);
      onNotify('Kronologi eskalasi disalin — siap kirim ke L2 / Supervisor', 'success');
    } catch {
      onNotify('Gagal menyalin otomatis, silakan salin manual', 'warning');
    }
  };

  const handleSaveSubmit = (markResolved?: boolean) => {
    if (!reason.trim()) {
      onNotify('Isi alasan atau kronologi eskalasi terlebih dahulu', 'warning');
      return;
    }
    onSave({
      level,
      reason: reason.trim(),
      l2Ticket: l2Ticket.trim(),
      resolved: markResolved !== undefined ? markResolved : resolved,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Eskalasi Kasus ke L2 atau Supervisor"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Eskalasi Kasus Kritis · <span className="font-mono-num">{k}</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {row['Client Code']} – {row['Client Name']} · Requestor: {reqName}
                {n !== null ? ` · Rating ${n}★` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal eskalasi"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[var(--text)]">Tujuan Eskalasi</span>
              <div className="grid grid-cols-2 gap-2">
                {(['L2 DMS', 'Supervisor'] as EscalationLevel[]).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setLevel(opt)}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                      level === opt
                        ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                        : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--danger)]/50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </label>

            <label className="block space-y-1 text-xs">
              <span className="font-semibold text-[var(--text)]">
                Nomor Tiket L2 / Referensi (Opsional)
              </span>
              <input
                type="text"
                value={l2Ticket}
                onChange={(e) => setL2Ticket(e.target.value)}
                placeholder="Mis. L2-2026-0891 / INC-..."
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-[var(--text)]">
              Kronologi &amp; Alasan Eskalasi
            </span>
            <textarea
              rows={4}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tuliskan inti keluhan distributor, kendala sistem, atau tindakan lanjutan yang dibutuhkan dari tim L2 / Supervisor…"
              className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </label>

          {existing && (
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={resolved}
                onChange={(e) => setResolved(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>Tandai eskalasi ini sudah selesai ditangani L2 / Supervisor</span>
            </label>
          )}

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[var(--text)]">
                Format Brief Siap Kirim (WA / Email)
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyBrief}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Copy className="h-3 w-3" />
                  Salin Brief
                </button>
                <button
                  type="button"
                  onClick={() => openExternalLink(`https://wa.me/?text=${encodeURIComponent(briefText)}`)}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--success)]/45 bg-[var(--success-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--success)] hover:opacity-90"
                >
                  <Send className="h-3 w-3" />
                  Kirim WA
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const subject = `[Eskalasi ${level}] ${k} - ${row['Client Code']} ${row['Client Name']}`;
                    window.location.href = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(briefText)}`;
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <Mail className="h-3 w-3" />
                  Email
                </button>
              </div>
            </div>
            <pre className="max-h-44 overflow-y-auto whitespace-pre-wrap rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 font-mono-num text-[11px] leading-relaxed text-[var(--text)]">
              {briefText}
            </pre>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <div className="flex items-center gap-2">
            {existing && onRemove && (
              <button
                type="button"
                onClick={onRemove}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Status Eskalasi
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
            >
              Batal
            </button>
            {existing && !existing.resolved && (
              <button
                type="button"
                onClick={() => handleSaveSubmit(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--success)]/50 bg-[var(--success-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--success)] hover:opacity-90"
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Tandai Selesai Eskalasi
              </button>
            )}
            <button
              type="button"
              onClick={() => handleSaveSubmit()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--danger)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
            >
              <Save className="h-3.5 w-3.5" />
              {existing ? 'Perbarui Eskalasi' : 'Simpan Eskalasi'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== 14. Incremental Upload Merge Modal ===== */
interface UploadMergeModalProps {
  analysis: UploadMergeAnalysis | null;
  currentCount: number;
  onConfirmMerge: (opts: { updateExisting: boolean; prependNew: boolean }) => void;
  onConfirmReplace: () => void;
  onClose: () => void;
}

export const UploadMergeModal: React.FC<UploadMergeModalProps> = ({
  analysis,
  currentCount,
  onConfirmMerge,
  onConfirmReplace,
  onClose,
}) => {
  const [updateExisting, setUpdateExisting] = useState(true);
  const [prependNew, setPrependNew] = useState(true);

  useEffect(() => {
    if (!analysis) return;
    setUpdateExisting(true);
    setPrependNew(true);
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [analysis, onClose]);

  if (!analysis) return null;

  const mergedTotal = currentCount + analysis.newRows.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pilih Mode Upload Dataset Excel"
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <GitMerge className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Mode Upload File Excel / CSV
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                File: <strong className="text-[var(--text)]">{analysis.fileName}</strong> (
                <span className="font-mono-num">{analysis.incomingRows.length}</span> baris)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal mode upload"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-[var(--success)]/40 bg-[var(--success-soft)] px-3 py-2.5">
              <div className="text-[11px] font-medium text-[var(--success)]">Tiket Baru</div>
              <div className="mt-0.5 font-mono-num text-xl font-bold text-[var(--success)]">
                +{analysis.newRows.length}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5">
              <div className="text-[11px] font-medium text-[var(--muted)]">Sama (Cocok)</div>
              <div className="mt-0.5 font-mono-num text-xl font-bold text-[var(--text)]">
                {analysis.matchedCount}
              </div>
            </div>
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2.5">
              <div className="text-[11px] font-medium text-[var(--muted)]">Data Lama Saja</div>
              <div className="mt-0.5 font-mono-num text-xl font-bold text-[var(--muted)]">
                {analysis.existingOnlyCount}
              </div>
            </div>
          </div>

          {analysis.newRows.length > 0 && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs">
              <div className="font-semibold text-[var(--text)]">
                Contoh Tiket Baru yang Akan Ditambahkan:
              </div>
              <div className="mt-1.5 flex flex-wrap gap-1.5 font-mono-num text-[11px] text-[var(--accent)]">
                {analysis.newRows.slice(0, 6).map((r) => (
                  <span
                    key={r['Ticket No']}
                    className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5"
                  >
                    {r['Ticket No']}
                  </span>
                ))}
                {analysis.newRows.length > 6 && (
                  <span className="px-1 py-0.5 text-[var(--muted)]">
                    +{analysis.newRows.length - 6} lainnya
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
            <div className="font-semibold text-[var(--text)]">Opsi Mode Gabung:</div>
            <label className="flex cursor-pointer items-start gap-2 text-[var(--text)]">
              <input
                type="checkbox"
                checked={updateExisting}
                onChange={(e) => setUpdateExisting(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>
                Perbarui kolom detail (rating, jawaban CSAT, status DMS) untuk{' '}
                <strong className="font-mono-num">{analysis.matchedCount}</strong> tiket yang sama
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-2 text-[var(--text)]">
              <input
                type="checkbox"
                checked={prependNew}
                onChange={(e) => setPrependNew(e.target.checked)}
                className="mt-0.5 h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>Taruh tiket baru di urutan paling atas agar langsung terlihat</span>
            </label>
            <p className="pt-1 text-[11px] text-[var(--muted)]">
              Status WA, catatan, jadwal follow-up, PIC, eskalasi, opt-out, riwayat aktivitas, dan
              Master Kontak Distributor tetap dipertahankan penuh pada kedua mode.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            Batal
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onConfirmReplace}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--warning)] hover:text-[var(--warning)]"
            >
              <Replace className="h-3.5 w-3.5" />
              Ganti Semua ({analysis.incomingRows.length})
            </button>
            <button
              type="button"
              onClick={() => onConfirmMerge({ updateExisting, prependNew })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <GitMerge className="h-3.5 w-3.5" />
              Gabungkan ({mergedTotal} tiket)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== 15. Auto-Distribute PIC Round-Robin Modal ===== */
interface AutoDistributeModalProps {
  open: boolean;
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  assignees: Record<string, string>;
  optOuts: Record<string, TicketOptOut>;
  currentActorName: string;
  teamMemberNames: string[];
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays: string[];
  onConfirmDistribute: (assignments: Array<{ row: TicketRow; pic: string }>) => void;
  onClose: () => void;
}

export const AutoDistributeModal: React.FC<AutoDistributeModalProps> = ({
  open,
  rows,
  statuses,
  sent,
  assignees,
  optOuts,
  currentActorName,
  teamMemberNames,
  slaHoursThreshold,
  slaRating1Hours,
  slaWorkingHoursOnly,
  slaHolidays,
  onConfirmDistribute,
  onClose,
}) => {
  const availablePool = React.useMemo(() => {
    const set = new Set<string>();
    if (currentActorName.trim()) set.add(currentActorName.trim());
    teamMemberNames.forEach((n) => {
      if (n.trim()) set.add(n.trim());
    });
    Object.values(assignees).forEach((n) => {
      if (n.trim()) set.add(n.trim());
    });
    return [...set].sort((a, b) => a.localeCompare(b, 'id'));
  }, [currentActorName, teamMemberNames, assignees]);

  const [selectedPics, setSelectedPics] = useState<string[]>([]);
  const [customPics, setCustomPics] = useState<string[]>([]);
  const [newPicInput, setNewPicInput] = useState('');
  const [onlyUnassigned, setOnlyUnassigned] = useState(true);
  const [prioritizeLowAndSla, setPrioritizeLowAndSla] = useState(true);

  useEffect(() => {
    if (!open) return;
    setSelectedPics(availablePool.slice());
    setNewPicInput('');
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, availablePool, onClose]);

  const allChoices = React.useMemo(
    () => Array.from(new Set([...availablePool, ...customPics])).sort((a, b) => a.localeCompare(b, 'id')),
    [availablePool, customPics]
  );

  const plan = React.useMemo(
    () =>
      autoDistributePicPlan({
        rows,
        statuses,
        sent,
        assignees,
        optOuts,
        pics: selectedPics,
        onlyUnassigned,
        prioritizeLowAndSla,
        slaHoursThreshold,
        slaRating1Hours,
        slaWorkingHoursOnly,
        slaHolidays,
      }),
    [
      rows,
      statuses,
      sent,
      assignees,
      optOuts,
      selectedPics,
      onlyUnassigned,
      prioritizeLowAndSla,
      slaHoursThreshold,
      slaRating1Hours,
      slaWorkingHoursOnly,
      slaHolidays,
    ]
  );

  if (!open) return null;

  const handleAddPic = () => {
    const name = newPicInput.trim();
    if (!name) return;
    if (!allChoices.includes(name)) {
      setCustomPics((prev) => [...prev, name]);
    }
    if (!selectedPics.includes(name)) {
      setSelectedPics((prev) => [...prev, name]);
    }
    setNewPicInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Bagi Tugas PIC Otomatis"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <UserCog className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Bagi Tugas PIC Otomatis (Round-Robin Seimbang)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Bagikan tiket terbuka (non-Opt-Out) secara merata sesuai beban aktif tiap anggota tim.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal bagi tugas"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
            <div className="font-semibold text-[var(--text)]">Pilih Anggota PIC Penerima Tugas</div>
            <div className="flex flex-wrap gap-2">
              {allChoices.map((pic) => {
                const active = selectedPics.includes(pic);
                return (
                  <button
                    key={pic}
                    type="button"
                    onClick={() =>
                      setSelectedPics((prev) =>
                        active ? prev.filter((p) => p !== pic) : [...prev, pic]
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {pic}
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={newPicInput}
                onChange={(e) => setNewPicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddPic();
                  }
                }}
                placeholder="Tambah nama PIC tim (mis. Yuswan, Rina)…"
                className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddPic}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah
              </button>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
            <label className="flex cursor-pointer items-center gap-2 font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={onlyUnassigned}
                onChange={(e) => setOnlyUnassigned(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>Hanya tiket Belum Diklaim PIC (tidak menimpa tugas yang sudah ada PIC-nya)</span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={prioritizeLowAndSla}
                onChange={(e) => setPrioritizeLowAndSla(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>Prioritaskan distribusi tiket Lewat SLA &amp; Rating ≤ 2 terlebih dahulu</span>
            </label>
          </div>

          <div className="overflow-hidden rounded-xl border border-[var(--border)]">
            <div className="border-b border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text)]">
              Simulasi Pembagian:{' '}
              <span className="font-mono-num text-[var(--accent)]">{plan.eligibleCount}</span> tiket siap
              dibagikan ke <span className="font-mono-num">{selectedPics.length}</span> PIC
            </div>
            {selectedPics.length === 0 ? (
              <div className="px-4 py-6 text-center text-xs text-[var(--muted)]">
                Pilih minimal 1 PIC untuk melihat simulasi pembagian tugas.
              </div>
            ) : (
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[10px] uppercase tracking-wider text-[var(--muted)]">
                    <th className="px-3.5 py-2">Nama PIC</th>
                    <th className="px-3.5 py-2 text-right">Tugas Baru</th>
                    <th className="px-3.5 py-2 text-right">Total Beban Aktif Setelahnya</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedPics.map((pic) => (
                    <tr
                      key={pic}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="px-3.5 py-2 font-semibold text-[var(--text)]">{pic}</td>
                      <td className="px-3.5 py-2 text-right font-mono-num font-bold text-[var(--success)]">
                        +{plan.perPicAdded[pic] || 0}
                      </td>
                      <td className="px-3.5 py-2 text-right font-mono-num text-[var(--text)]">
                        {plan.perPicAfterTotal[pic] || 0} tiket
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={plan.assignments.length === 0}
            onClick={() => {
              onConfirmDistribute(plan.assignments.map((a) => ({ row: a.row, pic: a.pic })));
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <UserCheck className="h-3.5 w-3.5" />
            Bagikan {plan.assignments.length} Tiket Sekarang
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===== 16. Distributor Health Watchlist Modal ===== */
interface DistributorHealthModalProps {
  open: boolean;
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  escalations: Record<string, TicketEscalation>;
  optOuts: Record<string, TicketOptOut>;
  resp: FormResponse[];
  respMap: RespColMap;
  slaHoursThreshold: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays: string[];
  onFilterClient: (clientCode: string) => void;
  onOpenRepeatCase: (clientCode: string, clientName: string, list: TicketRow[]) => void;
  onClose: () => void;
}

export const DistributorHealthModal: React.FC<DistributorHealthModalProps> = ({
  open,
  rows,
  statuses,
  sent,
  escalations,
  optOuts,
  resp,
  respMap,
  slaHoursThreshold,
  slaRating1Hours,
  slaWorkingHoursOnly,
  slaHolidays,
  onFilterClient,
  onOpenRepeatCase,
  onClose,
}) => {
  const [tierFilter, setTierFilter] = useState<'all' | 'kritis' | 'perhatian' | 'repeat'>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [tierFilter, q, open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const list = React.useMemo(
    () =>
      computeDistributorHealth({
        rows,
        statuses,
        sent,
        escalations,
        optOuts,
        resp,
        respMap,
        slaHoursThreshold,
        slaRating1Hours,
        slaWorkingHoursOnly,
        slaHolidays,
      }),
    [rows, statuses, sent, escalations, optOuts, resp, respMap, slaHoursThreshold, slaRating1Hours, slaWorkingHoursOnly, slaHolidays]
  );

  const filtered = React.useMemo(() => {
    const query = q.trim().toLowerCase();
    return list.filter((item) => {
      if (tierFilter === 'kritis' && item.riskTier !== 'kritis') return false;
      if (tierFilter === 'perhatian' && item.riskTier !== 'perhatian') return false;
      if (tierFilter === 'repeat' && item.totalTickets < 2) return false;
      if (query) {
        const hay = `${item.clientCode} ${item.clientName}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [list, tierFilter, q]);

  const healthPageSize = 8;
  const safeHealthPage = Math.min(
    Math.max(1, page),
    Math.max(1, Math.ceil(filtered.length / healthPageSize))
  );
  const pagedHealth = filtered.slice(
    (safeHealthPage - 1) * healthPageSize,
    safeHealthPage * healthPageSize
  );

  if (!open) return null;

  const kritisCount = list.filter((x) => x.riskTier === 'kritis').length;
  const perhatianCount = list.filter((x) => x.riskTier === 'perhatian').length;
  const repeatCount = list.filter((x) => x.totalTickets >= 2).length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Watchlist Kesehatan Distributor"
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
              <Activity className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Watchlist Kesehatan Distributor ({list.length} Distributor)
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Urutan otomatis berdasarkan skor risiko: Lewat SLA, Eskalasi L2 aktif, Rating ≤ 2,
                tunggakan tindak lanjut &amp; kasus berulang.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup watchlist distributor"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all' as const, label: `Semua (${list.length})` },
              { id: 'kritis' as const, label: `Kritis (${kritisCount})` },
              { id: 'perhatian' as const, label: `Perhatian (${perhatianCount})` },
              { id: 'repeat' as const, label: `Repeat Case ≥2x (${repeatCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setTierFilter(tab.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tierFilter === tab.id
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari kode / nama distributor…"
            className="w-60 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="flex-1 overflow-auto p-5">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-10 text-center text-xs text-[var(--muted)]">
              Tidak ada distributor yang cocok dengan filter watchlist.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-[var(--border)]">
              <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    <th className="px-3.5 py-2.5">Distributor</th>
                    <th className="px-3 py-2.5 text-center">Tier</th>
                    <th className="px-3 py-2.5 text-right">Tiket</th>
                    <th className="px-3 py-2.5 text-right">Rating ≤ 2</th>
                    <th className="px-3 py-2.5 text-right">Avg CSAT</th>
                    <th className="px-3 py-2.5 text-right">Belum/Dikirim</th>
                    <th className="px-3 py-2.5 text-right">Lewat SLA</th>
                    <th className="px-3 py-2.5 text-right">L2 Aktif</th>
                    <th className="px-3.5 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedHealth.map((item) => (
                    <tr
                      key={item.clientCode}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="px-3.5 py-2.5">
                        <div className="font-mono-num font-bold text-[var(--text)]">
                          {item.clientCode}
                        </div>
                        <div className="text-[11px] text-[var(--muted)]">{item.clientName}</div>
                      </td>
                      <td className="px-3 py-2.5 text-center">
                        <span
                          className={`inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            item.riskTier === 'kritis'
                              ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                              : item.riskTier === 'perhatian'
                                ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                                : 'bg-[var(--surface-subtle)] text-[var(--muted)]'
                          }`}
                        >
                          {item.riskTier}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-[var(--text)]">
                        {item.totalTickets}x
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono-num font-semibold ${
                          item.lowRatingCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {item.lowRatingCount}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num font-semibold text-[var(--text)]">
                        {item.avgRating !== null ? `${item.avgRating.toFixed(2)}★` : '–'}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono-num font-semibold ${
                          item.unresolvedCount > 0 ? 'text-[var(--warning)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {item.unresolvedCount}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono-num font-bold ${
                          item.slaBreachCount > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {item.slaBreachCount}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono-num font-bold ${
                          item.activeEscalationCount > 0
                            ? 'text-[var(--danger)]'
                            : 'text-[var(--muted)]'
                        }`}
                      >
                        {item.activeEscalationCount}
                      </td>
                      <td className="px-3.5 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {item.totalTickets >= 2 && (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenRepeatCase(item.clientCode, item.clientName, item.tickets);
                              }}
                              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--warning)] hover:text-[var(--warning)] whitespace-nowrap"
                            >
                              <Repeat className="h-3 w-3" />
                              Repeat
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => {
                              onFilterClient(item.clientCode);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 rounded-md bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
                          >
                            Filter Tabel
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filtered.length > healthPageSize && (
                <PaginationBar
                  compact
                  className="px-4 py-2.5"
                  page={safeHealthPage}
                  totalItems={filtered.length}
                  pageSize={healthPageSize}
                  onPageChange={setPage}
                  itemLabel="distributor"
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ===== 17. SLA Configuration & National Holidays Modal ===== */
interface SlaHolidaysModalProps {
  open: boolean;
  slaHoursThreshold: number;
  slaRating1Hours: number;
  fuDaysThreshold: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays: string[];
  onSave: (patch: {
    slaHoursThreshold: number;
    slaRating1Hours: number;
    fuDaysThreshold: number;
    slaWorkingHoursOnly: boolean;
    slaHolidays: string[];
  }) => void;
  onClose: () => void;
}

export const SlaHolidaysModal: React.FC<SlaHolidaysModalProps> = ({
  open,
  slaHoursThreshold,
  slaRating1Hours,
  fuDaysThreshold,
  slaWorkingHoursOnly,
  slaHolidays,
  onSave,
  onClose,
}) => {
  const [hours, setHours] = useState(slaHoursThreshold);
  const [r1Hours, setR1Hours] = useState(slaRating1Hours);
  const [fuDays, setFuDays] = useState(fuDaysThreshold);
  const [workOnly, setWorkOnly] = useState(slaWorkingHoursOnly);
  const [holidays, setHolidays] = useState<string[]>(slaHolidays);
  const [customDate, setCustomDate] = useState('');

  useEffect(() => {
    if (!open) return;
    setHours(slaHoursThreshold);
    setR1Hours(slaRating1Hours);
    setFuDays(fuDaysThreshold);
    setWorkOnly(slaWorkingHoursOnly);
    setHolidays(slaHolidays);
    setCustomDate('');
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, slaHoursThreshold, slaRating1Hours, fuDaysThreshold, slaWorkingHoursOnly, slaHolidays, onClose]);

  if (!open) return null;

  const toggleDate = (iso: string) => {
    setHolidays((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()
    );
  };

  const handleAddCustom = () => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(customDate)) return;
    if (!holidays.includes(customDate)) {
      setHolidays((prev) => [...prev, customDate].sort());
    }
    setCustomDate('');
  };

  const presetLabelsMap = new Map(DEFAULT_SLA_HOLIDAY_PRESETS_2026.map((p) => [p.date, p.label]));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pengaturan SLA & Kalender Libur Nasional"
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <CalendarOff className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Kalender Libur Nasional &amp; Aturan SLA Berjenjang L1
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Atur batas SLA lebih ketat untuk Rating 1★ vs Rating 2★; tanggal libur otomatis dikecualikan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan SLA"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
            <label className="space-y-1">
              <span className="font-semibold text-[var(--danger)]">SLA Rating 1★ (Jam)</span>
              <input
                type="number"
                min={1}
                max={168}
                value={r1Hours}
                onChange={(e) => setR1Hours(Math.min(168, Math.max(1, Number(e.target.value) || 8)))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--text)]">SLA Rating 2★ (Jam)</span>
              <input
                type="number"
                min={1}
                max={168}
                value={hours}
                onChange={(e) => setHours(Math.min(168, Math.max(1, Number(e.target.value) || 24)))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="space-y-1">
              <span className="font-semibold text-[var(--text)]">Follow-up Ulang (Hari)</span>
              <input
                type="number"
                min={1}
                max={30}
                value={fuDays}
                onChange={(e) => setFuDays(Math.min(30, Math.max(1, Number(e.target.value) || 2)))}
                className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
            </label>
            <label className="sm:col-span-3 flex cursor-pointer items-center gap-2 pt-1 font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={workOnly}
                onChange={(e) => setWorkOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>Hitung SLA hanya selama jam kerja L1 (Sen–Sab 08:00–20:00 WIB &amp; lewati tanggal libur)</span>
            </label>
          </div>

          <div className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-[var(--text)]">
                Preset Hari Libur Nasional Indonesia 2026
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setHolidays(
                      Array.from(
                        new Set([
                          ...holidays,
                          ...DEFAULT_SLA_HOLIDAY_PRESETS_2026.map((p) => p.date),
                        ])
                      ).sort()
                    )
                  }
                  className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                >
                  Pilih Semua 2026
                </button>
                {holidays.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setHolidays([])}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                  >
                    Kosongkan
                  </button>
                )}
              </div>
            </div>
            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {DEFAULT_SLA_HOLIDAY_PRESETS_2026.map((p) => {
                const checked = holidays.includes(p.date);
                return (
                  <label
                    key={p.date}
                    className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                      checked
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]/50 text-[var(--text)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--accent)]/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDate(p.date)}
                      className="h-3.5 w-3.5 rounded border-[var(--border)]"
                    />
                    <span className="font-mono-num text-[11px] font-bold">{p.date}</span>
                    <span className="truncate text-[11px]">{p.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 text-xs">
            <div className="font-semibold text-[var(--text)]">
              Tambah Tanggal Libur / Cuti Bersama Lainnya
            </div>
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={customDate}
                onChange={(e) => setCustomDate(e.target.value)}
                aria-label="Tambah tanggal libur manual"
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="button"
                disabled={!customDate}
                onClick={handleAddCustom}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-45"
              >
                <Plus className="h-3.5 w-3.5" />
                Tambah Tanggal
              </button>
            </div>
            {holidays.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {holidays.map((d) => (
                  <span
                    key={d}
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 font-mono-num text-[11px] font-semibold text-[var(--text)]"
                  >
                    {d}
                    {presetLabelsMap.get(d) ? (
                      <span className="font-sans text-[10px] font-normal text-[var(--muted)]">
                        ({presetLabelsMap.get(d)})
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => toggleDate(d)}
                      aria-label={`Hapus libur ${d}`}
                      className="text-[var(--muted)] hover:text-[var(--danger)]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={() => {
              onSave({
                slaHoursThreshold: hours,
                slaRating1Hours: r1Hours,
                fuDaysThreshold: fuDays,
                slaWorkingHoursOnly: workOnly,
                slaHolidays: holidays,
              });
              onClose();
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Pengaturan ({holidays.length} libur)
          </button>
        </div>
      </div>
    </div>
  );
};

/* ===== 18. Structured Root Cause & Action Plan Modal ===== */
interface RootCauseModalProps {
  row: TicketRow | null;
  existing: TicketRootCause | null;
  onSave: (payload: {
    category: RootCauseCategory;
    actionPlan: string;
    internalStatus: RootCauseInternalStatus;
  }) => void;
  onRemove?: () => void;
  onClose: () => void;
}

export const RootCauseModal: React.FC<RootCauseModalProps> = ({
  row,
  existing,
  onSave,
  onRemove,
  onClose,
}) => {
  const [category, setCategory] = useState<RootCauseCategory>('Respon Lambat');
  const [internalStatus, setInternalStatus] = useState<RootCauseInternalStatus>('Terbuka');
  const [actionPlan, setActionPlan] = useState('');

  const suggestion = React.useMemo(
    () => (row ? suggestRootCauseCategory(row) : null),
    [row]
  );

  useEffect(() => {
    if (!row) return;
    if (existing) {
      setCategory(existing.category);
      setInternalStatus(existing.internalStatus);
      setActionPlan(existing.actionPlan || '');
    } else {
      setCategory(suggestion ? suggestion.category : 'Respon Lambat');
      setInternalStatus('Terbuka');
      setActionPlan('');
    }
  }, [row, existing, suggestion]);

  useEffect(() => {
    if (!row) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [row, onClose]);

  if (!row) return null;

  const n = ratingOf(row);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Tagging Root Cause & Action Plan"
        className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Tags className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Kategori Masalah &amp; Action Plan · <span className="font-mono-num">{row['Ticket No']}</span>
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                {row['Client Code']} – {row['Client Name']} · Agent: {row['Resolver'] || '–'}
                {n !== null ? ` · Rating ${n}★` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal root cause"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {row['CSAT Answer'] && (
            <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--text)]">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Keluhan Distributor (CSAT Answer)
              </div>
              <div className="mt-1 leading-relaxed">“{row['CSAT Answer']}”</div>
            </div>
          )}

          {suggestion && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs">
              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="inline-flex items-center gap-1.5 font-bold text-[var(--accent)]">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>Saran Otomatis: {suggestion.category}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-[var(--text)]">{suggestion.reason}</p>
              </div>
              {category !== suggestion.category && (
                <button
                  type="button"
                  onClick={() => setCategory(suggestion.category)}
                  className="rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                >
                  Terapkan Saran
                </button>
              )}
            </div>
          )}

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-[var(--text)]">Pilih Kategori Masalah Terstruktur</div>
            <div className="flex flex-wrap gap-1.5">
              {ROOT_CAUSE_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    category === cat
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]/60'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-semibold text-[var(--text)]">Progres Perbaikan Internal</div>
            <div className="grid grid-cols-3 gap-2">
              {ROOT_CAUSE_INTERNAL_STATUSES.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setInternalStatus(st)}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors ${
                    internalStatus === st
                      ? st === 'Selesai'
                        ? 'border-[var(--success)] bg-[var(--success-soft)] text-[var(--success)]'
                        : st === 'Dalam Perbaikan'
                          ? 'border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]'
                          : 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                      : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]/50'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-[var(--text)]">
              Rencana Tindakan / Pencegahan (Action Plan Internal)
            </span>
            <textarea
              rows={4}
              value={actionPlan}
              onChange={(e) => setActionPlan(e.target.value)}
              placeholder="Mis. Coaching agent untuk SLA respon < 30 menit, eskalasi perbaikan sinkronisasi stok ke tim L2, atau buat panduan singkat ke distributor…"
              className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3.5">
          <div>
            {existing && onRemove && (
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--danger)]/40 bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Hapus Tag
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onSave({
                  category,
                  actionPlan: actionPlan.trim(),
                  internalStatus,
                });
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            >
              <Save className="h-3.5 w-3.5" />
              Simpan Root Cause
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ===== 19. Scheduled Follow-up Agenda & Quick Reschedule Modal (v3.1) ===== */
interface FollowUpAgendaModalProps {
  open: boolean;
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  followUpDue: Record<string, string>;
  optOuts: Record<string, TicketOptOut>;
  names: Record<string, string>;
  phones: Record<string, string>;
  clientContacts: Record<string, ClientContactOverride>;
  assignees: Record<string, string>;
  currentActorName: string;
  onCallRow: (row: TicketRow) => void;
  onSendReminderWaRow: (row: TicketRow) => void;
  onReschedule: (row: TicketRow, nextDueIso: string, detail?: string) => void;
  onMarkDone: (row: TicketRow) => void;
  onClose: () => void;
}

export const FollowUpAgendaModal: React.FC<FollowUpAgendaModalProps> = ({
  open,
  rows,
  statuses,
  sent,
  followUpDue,
  optOuts,
  names,
  phones,
  clientContacts,
  assignees,
  currentActorName,
  onCallRow,
  onSendReminderWaRow,
  onReschedule,
  onMarkDone,
  onClose,
}) => {
  const [bucketFilter, setBucketFilter] = useState<'all' | FollowUpAgendaBucket>('all');
  const [picFilter, setPicFilter] = useState<string>('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [bucketFilter, picFilter, q, open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const agenda = React.useMemo(
    () =>
      getFollowUpAgendaItems({
        rows,
        statuses,
        sent,
        followUpDue,
        optOuts,
        names,
        phones,
        clientContacts,
        assignees,
      }),
    [rows, statuses, sent, followUpDue, optOuts, names, phones, clientContacts, assignees]
  );

  const picChoices = React.useMemo(() => {
    const s = new Set<string>();
    agenda.all.forEach((item) => {
      if (item.assignee) s.add(item.assignee);
    });
    return [...s].sort((a, b) => a.localeCompare(b, 'id'));
  }, [agenda.all]);

  const filtered = React.useMemo(() => {
    const baseList =
      bucketFilter === 'all'
        ? agenda.all
        : bucketFilter === 'overdue'
          ? agenda.overdue
          : bucketFilter === 'today'
            ? agenda.today
            : bucketFilter === 'tomorrow'
              ? agenda.tomorrow
              : agenda.upcoming;
    const query = q.trim().toLowerCase();
    return baseList.filter((item) => {
      if (picFilter === '__mine') {
        if (item.assignee.toLowerCase() !== currentActorName.trim().toLowerCase()) return false;
      } else if (picFilter === '__unassigned') {
        if (item.assignee) return false;
      } else if (picFilter !== 'all') {
        if (item.assignee !== picFilter) return false;
      }
      if (query) {
        const hay = `${item.ticketNo} ${item.clientCode} ${item.clientName} ${item.reqName} ${item.assignee}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [agenda, bucketFilter, picFilter, currentActorName, q]);

  const agendaPageSize = 8;
  const safeAgendaPage = Math.min(
    Math.max(1, page),
    Math.max(1, Math.ceil(filtered.length / agendaPageSize))
  );
  const pagedAgenda = filtered.slice(
    (safeAgendaPage - 1) * agendaPageSize,
    safeAgendaPage * agendaPageSize
  );

  if (!open) return null;

  const bucketBadge = (bucket: FollowUpAgendaBucket) => {
    if (bucket === 'overdue') {
      return {
        label: 'Terlewat',
        cls: 'bg-[var(--danger-soft)] text-[var(--danger)] border-[var(--danger)]/35',
      };
    }
    if (bucket === 'today') {
      return {
        label: 'Hari Ini',
        cls: 'bg-[var(--warning-soft)] text-[var(--warning)] border-[var(--warning)]/35',
      };
    }
    if (bucket === 'tomorrow') {
      return {
        label: 'Besok',
        cls: 'bg-[var(--accent-soft)] text-[var(--accent)] border-[var(--accent)]/35',
      };
    }
    return {
      label: 'Mendatang',
      cls: 'bg-[var(--surface-subtle)] text-[var(--muted)] border-[var(--border)]',
    };
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Agenda Jadwal Follow-up & Telepon Ulang"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--warning-soft)] text-[var(--warning)]">
              <CalendarClock className="h-4.5 w-4.5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-[var(--text)]">
                Agenda Jadwal Follow-up &amp; Telepon Ulang ({agenda.all.length})
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Kelompokkan janji follow-up aktif per waktu, hubungi langsung, atau geser jadwal dalam 1 klik.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup agenda follow-up"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all' as const, label: `Semua (${agenda.all.length})` },
              { id: 'overdue' as const, label: `Terlewat (${agenda.overdue.length})` },
              { id: 'today' as const, label: `Hari Ini (${agenda.today.length})` },
              { id: 'tomorrow' as const, label: `Besok (${agenda.tomorrow.length})` },
              { id: 'upcoming' as const, label: `Mendatang (${agenda.upcoming.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBucketFilter(tab.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  bucketFilter === tab.id
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={picFilter}
              onChange={(e) => setPicFilter(e.target.value)}
              aria-label="Filter agenda berdasarkan PIC"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">Semua PIC</option>
              <option value="__mine">PIC Saya ({currentActorName})</option>
              <option value="__unassigned">Belum Diklaim</option>
              {picChoices.map((pic) => (
                <option key={pic} value={pic}>
                  {pic}
                </option>
              ))}
            </select>
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Cari tiket / DT / PIC…"
              className="w-44 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-12 text-center text-xs text-[var(--muted)]">
              Tidak ada jadwal follow-up aktif pada filter ini.
            </div>
          ) : (
            pagedAgenda.map((item) => {
              const badge = bucketBadge(item.bucket);
              const phoneReady = validPhone(item.phone);
              return (
                <div
                  key={item.ticketNo}
                  className="flex flex-col gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-bold uppercase ${badge.cls}`}
                      >
                        {badge.label} · {item.dueLabel}
                      </span>
                      <span className="font-mono-num text-xs font-bold text-[var(--text)]">
                        {item.ticketNo}
                      </span>
                      {item.rating !== null && (
                        <span className="inline-flex items-center gap-0.5 rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono-num text-[11px] font-bold text-[var(--text)]">
                          {item.rating}
                          <Star className="h-3 w-3 fill-current text-[var(--warning)]" />
                        </span>
                      )}
                      <span className="rounded bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text)]">
                        {item.status}
                      </span>
                      {item.assignee && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                          <UserCheck className="h-3 w-3" />
                          {item.assignee}
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-[var(--text)]">
                      <strong>Ka {item.reqName}</strong>
                      {phoneReady ? (
                        <span className="font-mono-num text-[var(--muted)]"> (+{item.phone})</span>
                      ) : (
                        <span className="text-[var(--danger)]"> (No HP belum valid)</span>
                      )}{' '}
                      · <span className="font-mono-num">{item.clientCode}</span> – {item.clientName}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={!phoneReady}
                      onClick={() => onCallRow(item.row)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-40 whitespace-nowrap"
                    >
                      <PhoneCall className="h-3 w-3" />
                      Call
                    </button>
                    <button
                      type="button"
                      disabled={!phoneReady}
                      onClick={() => onSendReminderWaRow(item.row)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--warning)]/50 bg-[var(--warning-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--warning)] hover:bg-[var(--warning)] hover:text-white disabled:opacity-40 whitespace-nowrap"
                    >
                      <BellRing className="h-3 w-3" />
                      Reminder WA
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onReschedule(
                          item.row,
                          shiftFollowUpIso(item.dueStr, { addHours: 1 }),
                          'Geser jadwal follow-up +1 jam'
                        )
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 font-mono-num text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      +1 Jam
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onReschedule(
                          item.row,
                          shiftFollowUpIso(item.dueStr, { tomorrowHour: 9 }),
                          'Geser jadwal follow-up ke besok 09:00'
                        )
                      }
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      Besok 09:00
                    </button>
                    <button
                      type="button"
                      onClick={() => onMarkDone(item.row)}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--success)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 whitespace-nowrap"
                    >
                      <Check className="h-3 w-3" />
                      Selesai
                    </button>
                    <button
                      type="button"
                      onClick={() => onReschedule(item.row, '', 'Hapus jadwal follow-up dari agenda')}
                      title="Hapus jadwal follow-up"
                      aria-label={`Hapus jadwal ${item.ticketNo}`}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
          {filtered.length > agendaPageSize && (
            <PaginationBar
              compact
              className="mt-2"
              page={safeAgendaPage}
              totalItems={filtered.length}
              pageSize={agendaPageSize}
              onPageChange={setPage}
              itemLabel="agenda"
            />
          )}
        </div>
      </div>
    </div>
  );
};

/* ===== 20. Centralized L2 / Supervisor Escalation Monitor Modal (v3.2) ===== */
interface EscalationMonitorModalProps {
  open: boolean;
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  escalations: Record<string, TicketEscalation>;
  names: Record<string, string>;
  clientContacts: Record<string, ClientContactOverride>;
  assignees: Record<string, string>;
  onToggleResolve: (row: TicketRow) => void;
  onEditEscalation: (row: TicketRow) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
  onClose: () => void;
}

export const EscalationMonitorModal: React.FC<EscalationMonitorModalProps> = ({
  open,
  rows,
  statuses,
  sent,
  escalations,
  names,
  clientContacts,
  assignees,
  onToggleResolve,
  onEditEscalation,
  onNotify,
  onClose,
}) => {
  const [filterStatus, setFilterStatus] = useState<'active' | 'resolved' | 'all'>('active');
  const [filterPic, setFilterPic] = useState('');
  const [searchText, setSearchText] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filterStatus, filterPic, searchText, open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  const items = React.useMemo(
    () =>
      getEscalationMonitorItems({
        rows,
        statuses,
        sent,
        escalations,
        names,
        clientContacts,
        assignees,
      }),
    [rows, statuses, sent, escalations, names, clientContacts, assignees]
  );

  const pics = React.useMemo(() => {
    const s = new Set<string>();
    items.forEach((it) => {
      if (it.assignee) s.add(it.assignee);
    });
    return [...s].sort();
  }, [items]);

  const counts = React.useMemo(() => {
    const active = items.filter((it) => !it.escalation.resolved).length;
    const resolved = items.filter((it) => Boolean(it.escalation.resolved)).length;
    const over24h = items.filter((it) => it.isOver24h).length;
    return { active, resolved, all: items.length, over24h };
  }, [items]);

  const filtered = React.useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return items.filter((it) => {
      if (filterStatus === 'active' && it.escalation.resolved) return false;
      if (filterStatus === 'resolved' && !it.escalation.resolved) return false;
      if (filterPic === '__unassigned__' && it.assignee) return false;
      if (filterPic && filterPic !== '__unassigned__' && it.assignee !== filterPic) return false;
      if (q) {
        const hay = `${it.ticketNo} ${it.clientCode} ${it.clientName} ${it.reqName} ${
          it.escalation.l2Ticket || ''
        } ${it.escalation.reason} ${it.escalation.level}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterStatus, filterPic, searchText]);

  const escPageSize = 8;
  const safeEscPage = Math.min(
    Math.max(1, page),
    Math.max(1, Math.ceil(filtered.length / escPageSize))
  );
  const pagedEsc = filtered.slice(
    (safeEscPage - 1) * escPageSize,
    safeEscPage * escPageSize
  );

  if (!open) return null;

  const copyEscalationBrief = async (it: (typeof items)[number]) => {
    const brief = [
      `Mohon update eskalasi tiket *${it.ticketNo}* (${it.clientCode} - ${it.clientName})`,
      `• Level Tujuan: ${it.escalation.level}${
        it.escalation.l2Ticket ? ` · Ref L2: ${it.escalation.l2Ticket}` : ''
      }`,
      `• Requestor: Ka ${it.reqName}${it.rating !== null ? ` · Rating ${it.rating}★` : ''}`,
      `• Dieskalasi sejak: ${it.escalation.escalatedAt} (${it.elapsedLabel} lalu)`,
      `• Ringkasan Kendala: ${it.escalation.reason}`,
    ].join('\n');
    try {
      await navigator.clipboard.writeText(brief);
      onNotify(`Brief reminder ${it.ticketNo} disalin`, 'success');
    } catch {
      onNotify('Gagal menyalin brief eskalasi', 'error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Monitor Eskalasi L2 & Supervisor"
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[var(--text)]">
                  Monitor Eskalasi L2 &amp; Aging Terpusat
                </h2>
                {counts.over24h > 0 && (
                  <span className="rounded bg-[var(--danger-soft)] px-2 py-0.5 font-mono-num text-[11px] font-bold text-[var(--danger)]">
                    {counts.over24h} aktif ≥ 24 jam
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Pantau seluruh kasus yang diteruskan ke L2 DMS / Supervisor, salin brief pengingat, atau tandai selesai dalam 1 klik.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup monitor eskalasi"
            className="rounded-lg border border-[var(--border)] p-1.5 text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-5 py-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ['active', 'Aktif', counts.active],
                ['resolved', 'Selesai L2', counts.resolved],
                ['all', 'Semua', counts.all],
              ] as const
            ).map(([key, label, count]) => {
              const isAct = filterStatus === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterStatus(key)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    isAct
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--text)]'
                  }`}
                >
                  <span>{label}</span>
                  <span className="rounded bg-[var(--surface-subtle)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Cari tiket, L2 ref, distributor..."
              className="w-52 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <select
              value={filterPic}
              onChange={(e) => setFilterPic(e.target.value)}
              aria-label="Filter PIC eskalasi"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="">Semua PIC</option>
              <option value="__unassigned__">(Tanpa PIC)</option>
              {pics.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Escalated Items List */}
        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] py-12 text-center text-xs text-[var(--muted)]">
              {items.length === 0
                ? 'Belum ada tiket yang dieskalasikan ke L2 DMS atau Supervisor.'
                : 'Tidak ada eskalasi yang cocok dengan filter saat ini.'}
            </div>
          ) : (
            pagedEsc.map((it) => {
              const isResolved = Boolean(it.escalation.resolved);
              const agingTone = isResolved
                ? 'bg-[var(--success-soft)] text-[var(--success)]'
                : it.isOver48h
                  ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                  : it.isOver24h
                    ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                    : 'bg-[var(--surface)] text-[var(--muted)] border border-[var(--border)]';

              return (
                <div
                  key={it.ticketNo}
                  className="flex flex-col gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 sm:flex-row sm:items-start sm:justify-between"
                >
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono-num text-xs font-bold text-[var(--text)]">
                        {it.ticketNo}
                      </span>
                      <span className="rounded bg-[var(--danger-soft)] px-2 py-0.5 text-[10px] font-bold text-[var(--danger)]">
                        {it.escalation.level}
                      </span>
                      {it.escalation.l2Ticket && (
                        <span className="rounded border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--text)]">
                          Ref: {it.escalation.l2Ticket}
                        </span>
                      )}
                      <span className={`rounded px-2 py-0.5 font-mono-num text-[10px] font-bold ${agingTone}`}>
                        {isResolved ? `Selesai ${it.escalation.resolvedAt || ''}` : `Aging ${it.elapsedLabel}`}
                      </span>
                      {it.rating !== null && (
                        <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--muted)]">
                          {it.rating}★
                        </span>
                      )}
                      {it.assignee && (
                        <span className="inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                          <UserCheck className="h-3 w-3" />
                          {it.assignee}
                        </span>
                      )}
                    </div>

                    <div className="text-xs text-[var(--text)]">
                      <strong>Ka {it.reqName}</strong> ·{' '}
                      <span className="font-mono-num">{it.clientCode}</span> – {it.clientName}
                    </div>

                    <p className="text-xs leading-relaxed text-[var(--muted)]">
                      {it.escalation.reason}
                    </p>

                    <div className="font-mono-num text-[10px] text-[var(--muted)]">
                      Dieskalasi pada {it.escalation.escalatedAt}
                      {it.escalation.escalatedBy ? ` oleh ${it.escalation.escalatedBy}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => copyEscalationBrief(it)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      <Copy className="h-3 w-3" />
                      Salin Brief
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onEditEscalation(it.row);
                      }}
                      className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      Detail / Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleResolve(it.row)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold whitespace-nowrap ${
                        isResolved
                          ? 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--warning)] hover:text-[var(--warning)]'
                          : 'bg-[var(--success)] text-white hover:opacity-90'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {isResolved ? 'Buka Lagi' : 'Tandai L2 Selesai'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
          {filtered.length > escPageSize && (
            <PaginationBar
              compact
              className="mt-2"
              page={safeEscPage}
              totalItems={filtered.length}
              pageSize={escPageSize}
              onPageChange={setPage}
              itemLabel="eskalasi"
            />
          )}
        </div>
      </div>
    </div>
  );
};

/* ===== Command Palette Modal (Ctrl+K) ===== */
export interface CommandPaletteActionItem {
  id: string;
  group: 'Tab' | 'Aksi Cepat';
  label: string;
  subtitle?: string;
  keywords?: string;
  onSelect: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  rows: TicketRow[];
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  names: Record<string, string>;
  clientContacts: Record<string, ClientContactOverride>;
  actions: CommandPaletteActionItem[];
  onSelectTicket: (ticketNo: string) => void;
  onClose: () => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  rows,
  statuses,
  sent,
  names,
  clientContacts,
  actions,
  onSelectTicket,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    return () => window.clearTimeout(timer);
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const matchedActions = actions
      .filter((item) => {
        if (!q) return true;
        return `${item.label} ${item.subtitle || ''} ${item.keywords || ''}`
          .toLowerCase()
          .includes(q);
      })
      .map((item) => ({
        key: `act:${item.id}`,
        kind: item.group as 'Tab' | 'Aksi Cepat',
        label: item.label,
        subtitle: item.subtitle || '',
        badge: item.group,
        run: () => {
          onClose();
          item.onSelect();
        },
      }));

    const matchedTickets = rows
      .filter((r) => {
        if (!q) return false;
        const reqName = nameOf(r, names, clientContacts);
        return [
          r['Ticket No'],
          r['Client Code'],
          r['Client Name'],
          reqName,
          r['Resolver'],
        ]
          .join(' ')
          .toLowerCase()
          .includes(q);
      })
      .slice(0, 10)
      .map((r) => {
        const rating = ratingOf(r);
        const st = statusOf(r, statuses, sent);
        const reqName = nameOf(r, names, clientContacts);
        return {
          key: `tkt:${r['Ticket No']}`,
          kind: 'Tiket' as const,
          label: `${r['Ticket No']} · ${r['Client Name'] || r['Client Code'] || 'Distributor'}`,
          subtitle: `${reqName || '–'} · Agent ${r['Resolver'] || '–'} · ${
            rating ? `${rating}★` : 'Tanpa rating'
          }`,
          badge: st,
          run: () => {
            onClose();
            onSelectTicket(r['Ticket No']);
          },
        };
      });

    return [...matchedActions.slice(0, q ? 10 : 12), ...matchedTickets];
  }, [query, actions, rows, statuses, sent, names, clientContacts, onSelectTicket, onClose]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLButtonElement>(
      `[data-cmd-idx="${activeIdx}"]`
    );
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIdx, open]);

  if (!open) return null;

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIdx((i) => (results.length > 0 ? (i + 1) % results.length : 0));
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIdx((i) =>
        results.length > 0 ? (i - 1 + results.length) % results.length : 0
      );
      return;
    }
    if (e.key === 'Enter') {
      const target = results[activeIdx];
      if (target) {
        e.preventDefault();
        target.run();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/60 px-4 pt-16 sm:pt-24 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command Palette Navigasi Cepat"
        onKeyDown={handleKeyDown}
        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl"
      >
        <div className="flex items-center gap-2.5 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ketik perintah, nama tab, nomor tiket, kode DT, distributor, atau agent…"
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Command Palette"
            className="rounded-md border border-[var(--border)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--muted)] hover:text-[var(--text)]"
          >
            ESC
          </button>
        </div>

        <div ref={listRef} className="max-h-[58vh] overflow-y-auto p-2 space-y-1">
          {results.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[var(--muted)]">
              Tidak ada tab, aksi cepat, atau tiket yang cocok dengan “{query}”.
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIdx;
              return (
                <button
                  key={item.key}
                  type="button"
                  data-cmd-idx={idx}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={item.run}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                    isSelected
                      ? 'bg-[var(--accent-soft)] text-[var(--text)]'
                      : 'text-[var(--text)] hover:bg-[var(--surface-subtle)]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    {item.kind === 'Tiket' ? (
                      <Ticket className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    ) : item.kind === 'Tab' ? (
                      <Layers className="h-4 w-4 shrink-0 text-[var(--muted)]" />
                    ) : (
                      <Zap className="h-4 w-4 shrink-0 text-[var(--accent)]" />
                    )}
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold text-[var(--text)]">
                        {item.label}
                      </div>
                      {item.subtitle && (
                        <div className="truncate text-[11px] text-[var(--muted)]">
                          {item.subtitle}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--muted)] whitespace-nowrap">
                    {item.badge}
                  </span>
                </button>
              );
            })
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2 text-[11px] text-[var(--muted)]">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1">
              <ArrowUp className="h-3 w-3" />
              <ArrowDown className="h-3 w-3" />
              Pilih
            </span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft className="h-3 w-3" />
              Buka
            </span>
          </div>
          <span className="inline-flex items-center gap-1 font-mono-num">
            <Command className="h-3 w-3" />
            {query.trim()
              ? `${results.length} hasil cocok`
              : `${rows.length} tiket siap dicari · ketik nomor tiket/DT`}
          </span>
        </div>
      </div>
    </div>
  );
};


