import React, { useEffect, useState } from 'react';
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
} from 'lucide-react';
import { STORE_LABELS } from '../data/defaults';
import type {
  ConfirmState,
  DateRange,
  FormResponse,
  RespColMap,
  TicketActivityEntry,
  TicketActivityType,
  TicketRow,
  TicketStatus,
  ToastMessage,
} from '../types/csat';
import {
  findMatchedTicketsForResp,
  fmtDate,
  formatKB,
  getStorageStats,
  getTicketSlaInfo,
  gVal,
  inRange,
  nameOf,
  normPhone,
  phoneOf,
  ratingOf,
  respFingerprint,
  splitTahap,
  statusOf,
  validPhone,
} from '../utils/csatHelpers';
import { CsatGauge } from './CsatGauge';
import { RatingDistribution } from './RatingDistribution';

/* ===== 1. Message Preview / Sequential Queue Modal ===== */
interface PreviewQueueModalProps {
  row: TicketRow | null;
  queueInfo: { pos: number; total: number } | null;
  mode?: 'initial' | 'followup' | 'reminder';
  initialText: string;
  initialPhone: string;
  onClose: () => void;
  onSavePhone: (row: TicketRow, phone: string) => boolean;
  onResetTemplate: (row: TicketRow) => string;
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
  onClose,
  onSavePhone,
  onResetTemplate,
  onSendWA,
  onSkip,
  onNotify,
}) => {
  const [phone, setPhone] = useState(initialPhone);
  const [text, setText] = useState(initialText);

  useEffect(() => {
    setPhone(initialPhone);
    setText(initialText);
  }, [row, initialPhone, initialText]);

  if (!row) return null;

  const isPhoneValid = validPhone(normPhone(phone));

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

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            spellCheck={false}
            rows={15}
            className="w-full resize-y rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 font-mono-num text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
          />

          <p className="text-xs text-[var(--muted)]">
            Perubahan teks hanya berlaku untuk pengiriman pesan ini. Untuk mengubah semua pesan,
            buka menu <strong>Template WA &amp; Email</strong>.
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
          className="rounded-lg border border-slate-700/60 bg-slate-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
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
  onClose,
}) => {
  if (!row) return null;
  const k = row['Ticket No'];
  const st = statusOf(row, statuses, sent);
  const sla = getTicketSlaInfo(row, statuses, sent, slaHoursThreshold);
  const n = ratingOf(row);
  const reqName = nameOf(row, names);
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
                  Prioritas SLA (&gt; {slaHoursThreshold} jam)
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
                Batas SLA: {slaHoursThreshold} jam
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
          <button
            type="button"
            onClick={onRemindLater}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            Ingatkan nanti
          </button>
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
