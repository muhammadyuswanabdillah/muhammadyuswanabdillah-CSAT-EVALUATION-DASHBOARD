import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Save,
  RotateCcw,
  Copy,
  AlertCircle,
  CheckCircle2,
  Eye,
  Mail,
  MessageSquare,
  BellRing,
  Link2,
  ExternalLink,
  Zap,
  Plus,
  Trash2,
  Pencil,
} from 'lucide-react';
import {
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_FOLLOWUP_TEMPLATE,
  DEFAULT_REMINDER_TEMPLATE,
  DEFAULT_TEMPLATE,
  FORM_URL,
  GROUP_LABELS,
  QUICK_WA_SNIPPETS,
  TEMPLATE_VARS,
  isValidFormUrl,
  normalizeFormUrl,
} from '../data/defaults';
import type {
  ClientContactOverride,
  EmailTemplateSettings,
  QuickWaSnippet,
  TemplateGroup,
  TemplateRatings,
  TicketRow,
  TicketStatus,
} from '../types/csat';
import {
  ageDays,
  fillTemplate,
  groupLabel,
  msgValues,
  nameOf,
  openExternalLink,
} from '../utils/csatHelpers';

interface TemplateTabProps {
  rows: TicketRow[];
  names: Record<string, string>;
  clientContacts?: Record<string, ClientContactOverride>;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  template: string;
  tplR: TemplateRatings;
  tplFollowup: string;
  tplReminder: string;
  tplEmail: EmailTemplateSettings;
  quickSnippets: QuickWaSnippet[];
  formUrl: string;
  truncateCase: boolean;
  maxCaseLen: number;
  onSaveTemplate: (group: TemplateGroup, text: string, emailSubject?: string) => void;
  onSaveQuickSnippets: (next: QuickWaSnippet[]) => void;
  onSaveFormUrl: (nextUrl: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const TemplateTab: React.FC<TemplateTabProps> = ({
  rows,
  names,
  clientContacts,
  statuses,
  sent,
  template,
  tplR,
  tplFollowup,
  tplReminder,
  tplEmail,
  quickSnippets,
  formUrl,
  truncateCase,
  maxCaseLen,
  onSaveTemplate,
  onSaveQuickSnippets,
  onSaveFormUrl,
  onNotify,
}) => {
  const [group, setGroup] = useState<TemplateGroup>('all');

  const savedBodyFor = (g: TemplateGroup): string => {
    if (g === 'all') return template;
    if (g === 'followup') return tplFollowup;
    if (g === 'reminder') return tplReminder;
    if (g === 'email') return tplEmail.body;
    return tplR[g] || '';
  };

  const [draft, setDraft] = useState<string>(() => savedBodyFor('all'));
  const [subjectDraft, setSubjectDraft] = useState<string>(() => tplEmail.subject);
  const [formUrlDraft, setFormUrlDraft] = useState<string>(() => formUrl);
  const [activeField, setActiveField] = useState<'subject' | 'body'>('body');
  const [sampleIdx, setSampleIdx] = useState<number>(0);

  // Custom Quick WA Snippets state
  const [editingSnippetId, setEditingSnippetId] = useState<string | null>(null);
  const [snipLabelDraft, setSnipLabelDraft] = useState('');
  const [snipTextDraft, setSnipTextDraft] = useState('');

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setFormUrlDraft(formUrl);
  }, [formUrl]);

  useEffect(() => {
    setDraft(savedBodyFor(group));
    if (group === 'email') {
      setSubjectDraft(tplEmail.subject);
    } else {
      setActiveField('body');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group, template, tplR.low, tplR.mid, tplFollowup, tplReminder, tplEmail.subject, tplEmail.body]);

  useEffect(() => {
    if (sampleIdx >= rows.length && rows.length > 0) {
      setSampleIdx(0);
    }
  }, [rows.length, sampleIdx]);

  const sampleRow = rows[sampleIdx];

  const sampleExtra = useMemo(() => {
    if (!sampleRow) return { sentAt: 'sebelumnya', ageDays: 0, formUrl, clientContacts };
    const k = sampleRow['Ticket No'];
    return {
      sentAt: sent[k] || '10/11 09:30',
      ageDays: ageDays(sampleRow, statuses, sent) ?? 2,
      formUrl,
      clientContacts,
    };
  }, [sampleRow, sent, statuses, formUrl, clientContacts]);

  const unknownVars = useMemo(() => {
    if (!rows[0]) return [];
    const known = msgValues(rows[0], names, truncateCase, maxCaseLen, sampleExtra);
    const combined = group === 'email' ? `${subjectDraft}\n${draft}` : draft;
    const matches = combined.match(/\{\w+\}/g) || [];
    return [
      ...new Set(
        matches.filter((m) => !Object.prototype.hasOwnProperty.call(known, m.slice(1, -1)))
      ),
    ];
  }, [draft, subjectDraft, group, rows, names, truncateCase, maxCaseLen, sampleExtra]);

  const previewSubject = useMemo(() => {
    if (!sampleRow || group !== 'email') return '';
    return fillTemplate(subjectDraft, sampleRow, names, truncateCase, maxCaseLen, sampleExtra);
  }, [group, subjectDraft, sampleRow, names, truncateCase, maxCaseLen, sampleExtra]);

  const previewText = useMemo(() => {
    if (!sampleRow) return 'Tidak ada data tiket.';
    return fillTemplate(draft, sampleRow, names, truncateCase, maxCaseLen, sampleExtra);
  }, [draft, sampleRow, names, truncateCase, maxCaseLen, sampleExtra]);

  const isSaved =
    group === 'email'
      ? draft === tplEmail.body && subjectDraft === tplEmail.subject
      : draft === savedBodyFor(group);

  const isFormUrlDirty = normalizeFormUrl(formUrlDraft) !== normalizeFormUrl(formUrl);

  const handleSaveFormLink = () => {
    const raw = formUrlDraft.trim();
    if (!raw) {
      onSaveFormUrl(FORM_URL);
      setFormUrlDraft(FORM_URL);
      return;
    }
    if (!isValidFormUrl(raw)) {
      onNotify('Link Google Form tidak valid (contoh: https://docs.google.com/forms/...)', 'warning');
      return;
    }
    const normalized = normalizeFormUrl(raw);
    setFormUrlDraft(normalized);
    onSaveFormUrl(normalized);
  };

  const insertVar = (k: string) => {
    const token = `{${k}}`;
    if (group === 'email' && activeField === 'subject') {
      const el = subjectInputRef.current;
      if (!el) {
        setSubjectDraft((prev) => prev + token);
        return;
      }
      const start = el.selectionStart ?? subjectDraft.length;
      const end = el.selectionEnd ?? subjectDraft.length;
      const next = subjectDraft.slice(0, start) + token + subjectDraft.slice(end);
      setSubjectDraft(next);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + token.length;
        el.setSelectionRange(pos, pos);
      });
      return;
    }

    const el = textareaRef.current;
    if (!el) {
      setDraft((prev) => prev + token);
      return;
    }
    const start = el.selectionStart ?? draft.length;
    const end = el.selectionEnd ?? draft.length;
    const next = draft.slice(0, start) + token + draft.slice(end);
    setDraft(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  };

  const handleDefault = () => {
    if (group === 'all') {
      setDraft(DEFAULT_TEMPLATE);
      onNotify('Template bawaan dimuat, klik Simpan untuk menerapkan');
    } else if (group === 'followup') {
      setDraft(DEFAULT_FOLLOWUP_TEMPLATE);
      onNotify('Template pengingat follow-up bawaan dimuat, klik Simpan');
    } else if (group === 'reminder') {
      setDraft(DEFAULT_REMINDER_TEMPLATE);
      onNotify('Template Reminder Follow-up WA bawaan dimuat, klik Simpan');
    } else if (group === 'email') {
      setSubjectDraft(DEFAULT_EMAIL_SUBJECT);
      setDraft(DEFAULT_EMAIL_BODY);
      onNotify('Template email follow-up bawaan dimuat, klik Simpan');
    } else {
      setDraft('');
      onNotify('Dikosongkan, klik Simpan untuk kembali memakai template umum');
    }
  };

  const handleCopyFromAll = () => {
    setDraft(template);
    onNotify('Isi pesan disalin dari template umum, klik Simpan');
  };

  const handleSave = () => {
    if (group === 'all' && !draft.trim()) {
      onNotify('Template umum tidak boleh kosong', 'warning');
      return;
    }
    if (group === 'followup' && !draft.trim()) {
      onNotify('Template pengingat follow-up tidak boleh kosong', 'warning');
      return;
    }
    if (group === 'reminder' && !draft.trim()) {
      onNotify('Template Reminder Follow-up WA tidak boleh kosong', 'warning');
      return;
    }
    if (group === 'email' && (!subjectDraft.trim() || !draft.trim())) {
      onNotify('Subjek dan isi email follow-up tidak boleh kosong', 'warning');
      return;
    }
    onSaveTemplate(group, draft, group === 'email' ? subjectDraft : undefined);
  };

  const handleCancelChanges = () => {
    setDraft(savedBodyFor(group));
    if (group === 'email') {
      setSubjectDraft(tplEmail.subject);
    }
  };

  const groupDescription = () => {
    if (group === 'all') {
      return 'Dipakai untuk pengiriman awal semua rating, kecuali rating yang memiliki template khusus.';
    }
    if (group === 'followup') {
      return 'Dipakai otomatis saat mengirim pengingat Follow-up WA untuk tiket berstatus Dikirim yang melewati batas hari follow-up. Mendukung {kirim_terakhir} dan {umur_hari}.';
    }
    if (group === 'reminder') {
      return 'Dipakai saat menekan tombol Reminder WA di bawah tombol Kirim WA pada tabel Tiket & Kirim WA.';
    }
    if (group === 'email') {
      return 'Dipakai saat menekan tombol Follow-up Email (jika nomor WA bermasalah/kosong dan alamat email tersedia).';
    }
    return `Khusus ${GROUP_LABELS[group]}. Kosongkan lalu Simpan untuk kembali memakai template umum.`;
  };

  const handleStartNewSnippet = () => {
    setEditingSnippetId('__new__');
    setSnipLabelDraft('');
    setSnipTextDraft('');
  };

  const handleStartEditSnippet = (snip: QuickWaSnippet) => {
    setEditingSnippetId(snip.id);
    setSnipLabelDraft(snip.label);
    setSnipTextDraft(snip.text);
  };

  const handleCommitSnippet = () => {
    const cleanLabel = snipLabelDraft.trim().slice(0, 60);
    const cleanText = snipTextDraft.trim().slice(0, 2000);
    if (!cleanLabel || !cleanText) {
      onNotify('Nama dan isi cuplikan cepat tidak boleh kosong', 'warning');
      return;
    }
    if (editingSnippetId === '__new__') {
      if (quickSnippets.length >= 30) {
        onNotify('Maksimal 30 cuplikan cepat WA dalam pustaka', 'warning');
        return;
      }
      const next: QuickWaSnippet[] = [
        ...quickSnippets,
        {
          id: `custom_${Date.now().toString(36)}`,
          label: cleanLabel,
          text: cleanText,
        },
      ];
      onSaveQuickSnippets(next);
      onNotify(`Cuplikan "${cleanLabel}" ditambahkan`, 'success');
    } else if (editingSnippetId) {
      const next = quickSnippets.map((s) =>
        s.id === editingSnippetId ? { ...s, label: cleanLabel, text: cleanText } : s
      );
      onSaveQuickSnippets(next);
      onNotify(`Cuplikan "${cleanLabel}" diperbarui`, 'success');
    }
    setEditingSnippetId(null);
    setSnipLabelDraft('');
    setSnipTextDraft('');
  };

  const handleDeleteSnippet = (id: string, label: string) => {
    const next = quickSnippets.filter((s) => s.id !== id);
    onSaveQuickSnippets(next);
    if (editingSnippetId === id) {
      setEditingSnippetId(null);
      setSnipLabelDraft('');
      setSnipTextDraft('');
    }
    onNotify(`Cuplikan "${label}" dihapus`, 'info');
  };

  const handleResetSnippets = () => {
    onSaveQuickSnippets(QUICK_WA_SNIPPETS);
    setEditingSnippetId(null);
    onNotify('Pustaka balasan cepat WA dikembalikan ke bawaan', 'success');
  };

  return (
    <div className="space-y-4">
      {/* Link Google Form Settings Card */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Link2 className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-[var(--text)]">
                Link Google Form yang Dikirim ke User
              </h2>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Tautan ini otomatis menggantikan variabel{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--accent)]">
                  {'{link_form}'}
                </code>{' '}
                di seluruh pesan WhatsApp, Email, serta tombol <strong>Isi Form</strong>.
              </p>
            </div>
          </div>
          {normalizeFormUrl(formUrl) !== FORM_URL && (
            <button
              type="button"
              onClick={() => {
                setFormUrlDraft(FORM_URL);
                onSaveFormUrl(FORM_URL);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Kembalikan link bawaan
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="url"
            value={formUrlDraft}
            onChange={(e) => setFormUrlDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveFormLink();
              }
            }}
            placeholder="https://docs.google.com/forms/d/e/.../viewform atau https://forms.gle/..."
            aria-label="Link Google Form CSAT"
            className="min-w-[260px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
          />
          <button
            type="button"
            onClick={handleSaveFormLink}
            disabled={!isFormUrlDirty}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan Link Form
          </button>
          <button
            type="button"
            onClick={() => {
              const targetUrl = isValidFormUrl(formUrlDraft)
                ? normalizeFormUrl(formUrlDraft)
                : normalizeFormUrl(formUrl);
              openExternalLink(targetUrl);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Tes Buka Form
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]">
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              isFormUrlDirty ? 'text-[var(--warning)]' : 'text-[var(--success)]'
            }`}
          >
            {isFormUrlDirty ? (
              <AlertCircle className="h-3.5 w-3.5" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            {isFormUrlDirty
              ? 'Perubahan link form belum disimpan.'
              : 'Link form aktif dan dipakai di seluruh template.'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      {/* Editor */}
      <div className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div>
            <h2 className="text-sm font-bold text-[var(--text)]">Editor Template Pesan</h2>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Klik variabel untuk menyisipkannya di posisi kursor. Isinya otomatis mengikuti data tiket.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="tGroup" className="text-xs font-medium text-[var(--muted)]">
              Kelompok:
            </label>
            <select
              id="tGroup"
              value={group}
              onChange={(e) => setGroup(e.target.value as TemplateGroup)}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              <option value="all">Umum (semua rating)</option>
              <option value="low">Rating 1–2</option>
              <option value="mid">Rating 3</option>
              <option value="reminder">Template Reminder Follow-up WA</option>
              <option value="followup">Pengingat Follow-up (WA ulang)</option>
              <option value="email">Email Follow-up (Subjek &amp; Isi)</option>
            </select>
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[var(--muted)]">{groupDescription()}</p>

        <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="Variabel template">
          {TEMPLATE_VARS.map((k) => {
            const isFuVar = k === 'kirim_terakhir' || k === 'umur_hari';
            return (
              <button
                key={k}
                type="button"
                onClick={() => insertVar(k)}
                title={
                  isFuVar
                    ? 'Khusus untuk tiket yang sudah pernah dikirim (waktu kirim terakhir / umur hari)'
                    : undefined
                }
                className={`rounded-md border px-2 py-1 font-mono-num text-[11px] font-medium transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)] hover:text-[var(--accent)] ${
                  isFuVar && (group === 'followup' || group === 'reminder')
                    ? 'border-[var(--warning)]/50 bg-[var(--warning-soft)] text-[var(--warning)]'
                    : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
                }`}
              >
                {`{${k}}`}
              </button>
            );
          })}
        </div>

        {group === 'email' && (
          <div className="mt-3 space-y-1">
            <label
              htmlFor="emailSubjectInput"
              className="block text-[11px] font-semibold text-[var(--muted)]"
            >
              Subjek Email
            </label>
            <input
              ref={subjectInputRef}
              id="emailSubjectInput"
              type="text"
              value={subjectDraft}
              onFocus={() => setActiveField('subject')}
              onChange={(e) => setSubjectDraft(e.target.value)}
              placeholder="Contoh: Follow-up Evaluasi CSAT Ticket {tiket}"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>
        )}

        <div className="mt-3 flex flex-1 flex-col space-y-1">
          {group === 'email' && (
            <label
              htmlFor="tplBodyTextarea"
              className="block text-[11px] font-semibold text-[var(--muted)]"
            >
              Isi Email
            </label>
          )}
          <textarea
            id="tplBodyTextarea"
            ref={textareaRef}
            value={draft}
            onFocus={() => setActiveField('body')}
            onChange={(e) => setDraft(e.target.value)}
            spellCheck={false}
            aria-label={group === 'email' ? 'Isi template email' : 'Template pesan WA'}
            placeholder={
              group === 'all'
                ? 'Masukkan isi template WA...'
                : group === 'followup'
                  ? 'Masukkan isi pesan pengingat follow-up WA...'
                  : group === 'reminder'
                    ? 'Masukkan isi pesan Reminder Follow-up WA...'
                    : group === 'email'
                      ? 'Masukkan isi email follow-up...'
                      : 'Kosongkan untuk memakai template umum, atau tulis pesan khusus...'
            }
            className={`w-full flex-1 resize-y rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3 font-mono-num text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none ${
              group === 'email' ? 'min-h-[310px]' : 'min-h-[380px]'
            }`}
          />
        </div>

        <div role="status" className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              isSaved ? 'text-[var(--success)]' : 'text-[var(--warning)]'
            }`}
          >
            {isSaved ? (
              <CheckCircle2 className="h-3.5 w-3.5" />
            ) : (
              <AlertCircle className="h-3.5 w-3.5" />
            )}
            {isSaved ? 'Tersimpan.' : 'Ada perubahan yang belum disimpan.'}
          </span>
          {unknownVars.length > 0 && (
            <span className="font-mono-num font-medium text-[var(--danger)]">
              Variabel tidak dikenal: {unknownVars.join(' ')}
            </span>
          )}
          {sampleRow && (group === 'all' || group === 'low' || group === 'mid') && (
            <span className="text-[var(--muted)]">
              • Tiket contoh memakai template: <strong>{groupLabel(sampleRow, tplR)}</strong>
            </span>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-3">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)]"
          >
            <Save className="h-3.5 w-3.5" />
            Simpan template
          </button>
          <button
            type="button"
            onClick={handleCancelChanges}
            disabled={isSaved}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--text)] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Batalkan perubahan
          </button>
          <button
            type="button"
            onClick={handleDefault}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Kembalikan bawaan
          </button>
          {group !== 'all' && (
            <button
              type="button"
              onClick={handleCopyFromAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Copy className="h-3.5 w-3.5" />
              Salin dari template umum
            </button>
          )}
        </div>
      </div>

      {/* Live Preview */}
      <div className="flex flex-col rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
          <div className="flex items-center gap-2">
            {group === 'email' ? (
              <Mail className="h-4 w-4 text-[var(--accent)]" />
            ) : group === 'reminder' ? (
              <BellRing className="h-4 w-4 text-[var(--warning)]" />
            ) : group === 'followup' ? (
              <MessageSquare className="h-4 w-4 text-[var(--warning)]" />
            ) : (
              <Eye className="h-4 w-4 text-[var(--accent)]" />
            )}
            <h2 className="text-sm font-bold text-[var(--text)]">
              {group === 'email'
                ? 'Pratinjau Email'
                : group === 'reminder'
                  ? 'Pratinjau Reminder Follow-up WA'
                  : group === 'followup'
                    ? 'Pratinjau Pengingat Follow-up WA'
                    : 'Pratinjau Pesan'}
            </h2>
          </div>
          <select
            value={sampleIdx}
            onChange={(e) => setSampleIdx(Number(e.target.value))}
            aria-label="Tiket contoh"
            className="max-w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            {rows.map((r, i) => (
              <option key={r['Ticket No']} value={i}>
                {r['Ticket No']} – {nameOf(r, names, clientContacts)}
              </option>
            ))}
          </select>
        </div>

        {group === 'email' && (
          <div className="mt-3 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2.5">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Subjek Email
            </div>
            <div className="mt-0.5 text-xs font-semibold text-[var(--text)]">
              {previewSubject || '–'}
            </div>
          </div>
        )}

        <div className="mt-3 flex-1 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-4">
          <pre className="whitespace-pre-wrap break-words font-sans text-[13px] leading-relaxed text-[var(--text)]">
            {previewText}
          </pre>
        </div>
      </div>
      </div>

      {/* Pustaka Balasan Cepat WA Kustom (v3.2) */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
          <div className="flex items-start gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
              <Zap className="h-4 w-4" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[var(--text)]">
                  Pustaka Balasan Cepat WA (Quick Snippets)
                </h2>
                <span className="rounded bg-[var(--surface-subtle)] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--muted)]">
                  {quickSnippets.length} / 30
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Muncul sebagai tombol sisipan cepat di modal <strong>Preview &amp; Kirim WA</strong>. Mendukung variabel{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 font-mono-num text-[11px] text-[var(--accent)]">
                  {'{nama}'}
                </code>
                ,{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 font-mono-num text-[11px] text-[var(--accent)]">
                  {'{tiket}'}
                </code>
                ,{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 font-mono-num text-[11px] text-[var(--accent)]">
                  {'{dt_name}'}
                </code>
                , dan{' '}
                <code className="rounded bg-[var(--surface-subtle)] px-1 py-0.5 font-mono-num text-[11px] text-[var(--accent)]">
                  {'{link_form}'}
                </code>
                .
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetSnippets}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Bawaan
            </button>
            <button
              type="button"
              onClick={handleStartNewSnippet}
              disabled={quickSnippets.length >= 30}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 whitespace-nowrap"
            >
              <Plus className="h-3.5 w-3.5" />
              Tambah Cuplikan
            </button>
          </div>
        </div>

        {editingSnippetId !== null && (
          <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--surface-subtle)] p-4 space-y-3">
            <div className="text-xs font-bold text-[var(--accent)]">
              {editingSnippetId === '__new__' ? 'Tambah Cuplikan Baru' : 'Edit Cuplikan Cepat WA'}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-[var(--text)]">Nama Tombol (maks. 60 karakter)</span>
                <input
                  type="text"
                  maxLength={60}
                  value={snipLabelDraft}
                  onChange={(e) => setSnipLabelDraft(e.target.value)}
                  placeholder="Mis. Eskalasi L2 Sedang Diproses"
                  className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
              <label className="block space-y-1 text-xs sm:col-span-2">
                <span className="font-semibold text-[var(--text)]">Isi Teks Balasan Cepat (maks. 2000 karakter)</span>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={snipTextDraft}
                  onChange={(e) => setSnipTextDraft(e.target.value)}
                  placeholder="Mis. Halo Ka {nama}, kendala pada tiket {tiket} sedang ditangani tim L2 DMS kami..."
                  className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 font-mono-num text-xs leading-relaxed text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
              </label>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                <span className="text-[var(--muted)]">Sisipkan variabel:</span>
                {(['nama', 'tiket', 'dt_code', 'dt_name', 'link_form'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setSnipTextDraft((prev) => `${prev}{${v}}`)}
                    className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono-num text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    {`{${v}}`}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setEditingSnippetId(null);
                    setSnipLabelDraft('');
                    setSnipTextDraft('');
                  }}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--muted)] hover:text-[var(--text)]"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={handleCommitSnippet}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  <Save className="h-3.5 w-3.5" />
                  Simpan Cuplikan
                </button>
              </div>
            </div>
          </div>
        )}

        {quickSnippets.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] py-8 text-center text-xs text-[var(--muted)]">
            Belum ada cuplikan cepat tersimpan. Klik <strong>Tambah Cuplikan</strong> atau <strong>Reset Bawaan</strong>.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
            {quickSnippets.map((snip) => (
              <div
                key={snip.id}
                className="flex flex-col justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3"
              >
                <div className="space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-bold text-[var(--text)]">{snip.label}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEditSnippet(snip)}
                        title="Edit cuplikan"
                        aria-label={`Edit cuplikan ${snip.label}`}
                        className="rounded border border-[var(--border)] bg-[var(--surface)] p-1 text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSnippet(snip.id, snip.label)}
                        title="Hapus cuplikan"
                        aria-label={`Hapus cuplikan ${snip.label}`}
                        className="rounded border border-[var(--border)] bg-[var(--surface)] p-1 text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                  <p className="line-clamp-3 whitespace-pre-wrap break-words text-[11px] leading-relaxed text-[var(--muted)]">
                    {snip.text}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

