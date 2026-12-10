import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Search,
  RotateCcw,
  Check,
  Info,
  Filter,
  X,
  Download,
  Upload,
  AlertTriangle,
  CheckCircle2,
  BookmarkCheck,
  ChevronDown,
  Trash2,
  Wand2,
  CopyCheck,
} from 'lucide-react';
import type { ClientContactOverride, TicketRow } from '../types/csat';
import {
  getContactOverrideSource,
  nameOf,
  niceName,
  normalizeClientCodeKey,
  normPhone,
  parseCSV,
  phoneOf,
  toCSV,
  validPhone,
} from '../utils/csatHelpers';
import { PaginationBar } from './PaginationBar';

interface PhonesTabProps {
  rows: TicketRow[];
  totalRowCount: number;
  activeFilterLabels: string[];
  phones: Record<string, string>;
  names: Record<string, string>;
  clientContacts: Record<string, ClientContactOverride>;
  onClearTicketFilters: () => void;
  onSaveRow: (
    row: TicketRow,
    newName: string,
    newPhone: string,
    saveToMaster?: boolean
  ) => boolean;
  onBatchSaveContacts: (
    updates: Array<{ row: TicketRow; name?: string; phone?: string }>,
    saveToMaster?: boolean
  ) => { updated: number; unchanged: number; invalidPhones: number };
  onResetRow: (row: TicketRow) => void;
  onResetAll: () => void;
  onDeleteMasterContact: (clientCode: string) => void;
  onResetAllMasterContacts: () => void;
}

interface PhoneRowDraftProps {
  row: TicketRow;
  savedName: string;
  savedPhone: string;
  overrideSource: 'ticket' | 'master' | 'file';
  onSave: (name: string, phone: string, saveToMaster: boolean) => void;
  onReset: () => void;
}

const PhoneRowItem: React.FC<PhoneRowDraftProps> = ({
  row,
  savedName,
  savedPhone,
  overrideSource,
  onSave,
  onReset,
}) => {
  const clientCode = normalizeClientCodeKey(row['Client Code']);
  const canSaveMaster = Boolean(clientCode && clientCode !== '15000432');
  const [draftName, setDraftName] = useState(savedName);
  const [draftPhone, setDraftPhone] = useState(savedPhone);
  const [saveToMaster, setSaveToMaster] = useState(canSaveMaster);

  useEffect(() => {
    setDraftName(savedName);
  }, [savedName]);

  useEffect(() => {
    setDraftPhone(savedPhone);
  }, [savedPhone]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSave(draftName, draftPhone, saveToMaster);
    }
  };

  const normalizedDraft = normPhone(draftPhone);
  const phoneInvalid = Boolean(draftPhone.trim()) && !validPhone(normalizedDraft);
  const dirty = draftName !== savedName || draftPhone !== savedPhone;
  const origName = niceName(row['Request For Name']);
  const isNameChanged = savedName !== origName;

  return (
    <tr className="border-b border-[var(--border)] transition-colors hover:bg-[var(--surface-subtle)] last:border-b-0">
      <td className="px-4 py-3 align-top">
        <div className="font-mono-num text-xs font-bold text-[var(--text)]">
          {row['Ticket No']}
        </div>
        <div className="mt-0.5 text-xs text-[var(--muted)]">
          {row['Client Code'] ? (
            <span className="font-mono-num font-semibold text-[var(--text)]">
              {row['Client Code']}
            </span>
          ) : null}{' '}
          {row['Client Name']}
        </div>
      </td>
      <td className="px-4 py-3 align-top">
        <input
          type="text"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          onKeyDown={handleKeyDown}
          aria-label={`Nama requestor ${row['Ticket No']}`}
          className="w-full min-w-[170px] rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
        />
        {isNameChanged && (
          <div className="mt-1 text-[11px] text-[var(--muted)]">
            Asli: <span className="font-medium">{origName || '–'}</span>
          </div>
        )}
      </td>
      <td className="px-4 py-3 align-top font-mono-num text-xs text-[var(--muted)]">
        {row['Client Employee Phone Number'] || '–'}
      </td>
      <td className="px-4 py-3 align-top">
        <div className="flex flex-col gap-1">
          <input
            type="tel"
            value={draftPhone}
            onChange={(e) => setDraftPhone(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="08xxxxxxxxxx"
            aria-label={`Nomor penerima ${row['Ticket No']}`}
            className={`w-full min-w-[160px] rounded-lg border px-3 py-1.5 font-mono-num text-sm text-[var(--text)] focus:outline-none focus:ring-1 ${
              phoneInvalid
                ? 'border-[var(--danger)] bg-[var(--danger-soft)] focus:ring-[var(--danger)]'
                : 'border-[var(--border)] bg-[var(--surface)] focus:border-[var(--accent)] focus:ring-[var(--accent)]'
            }`}
          />
          {overrideSource === 'ticket' && (
            <span className="text-[11px] font-medium text-[var(--warning)]">
              Disesuaikan khusus tiket ini
            </span>
          )}
          {overrideSource === 'master' && (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)]">
              <BookmarkCheck className="h-3 w-3 shrink-0" />
              Otomatis dari Master DT {row['Client Code']}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 align-top">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onSave(draftName, draftPhone, saveToMaster)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                dirty
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                  : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
              }`}
            >
              <Check className="h-3.5 w-3.5" />
              Simpan
            </button>
            {overrideSource === 'ticket' && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Data asli
              </button>
            )}
          </div>
          {canSaveMaster && (
            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--muted)] hover:text-[var(--text)]">
              <input
                type="checkbox"
                checked={saveToMaster}
                onChange={(e) => setSaveToMaster(e.target.checked)}
                className="h-3 w-3 rounded border-[var(--border)]"
              />
              <span>Simpan ke Master DT {row['Client Code']}</span>
            </label>
          )}
        </div>
      </td>
    </tr>
  );
};

export const PhonesTab: React.FC<PhonesTabProps> = ({
  rows,
  totalRowCount,
  activeFilterLabels,
  phones,
  names,
  clientContacts,
  onClearTicketFilters,
  onSaveRow,
  onBatchSaveContacts,
  onResetRow,
  onResetAll,
  onDeleteMasterContact,
  onResetAllMasterContacts,
}) => {
  const [query, setQuery] = useState('');
  const [showMasterPanel, setShowMasterPanel] = useState(false);
  const [showDuplicatePanel, setShowDuplicatePanel] = useState(false);
  const [importSaveToMaster, setImportSaveToMaster] = useState(true);
  const [importNotice, setImportNotice] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const [dupPage, setDupPage] = useState(1);
  const [masterPage, setMasterPage] = useState(1);
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const tableWrapRef = useRef<HTMLDivElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (!q) return true;
      return [
        r['Ticket No'],
        r['Request For Name'],
        nameOf(r, names, clientContacts),
        r['Client Code'],
        r['Client Name'],
        r['Client Employee Phone Number'],
        phoneOf(r, phones, clientContacts),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [rows, query, names, phones, clientContacts]);

  const invalidRows = useMemo(
    () => filtered.filter((r) => !validPhone(phoneOf(r, phones, clientContacts))),
    [filtered, phones, clientContacts]
  );

  const masterEntries = useMemo(
    () =>
      Object.entries(clientContacts)
        .filter(([, v]) => Boolean(v?.name || v?.phone))
        .sort((a, b) => a[0].localeCompare(b[0])),
    [clientContacts]
  );

  useEffect(() => {
    setPage(1);
  }, [query, rows]);

  useEffect(() => {
    setMasterPage(1);
  }, [masterEntries.length]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageItems = useMemo(
    () => filtered.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filtered, safePage, pageSize]
  );

  const goPage = (nextPage: number) => {
    setPage(nextPage);
    tableWrapRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const masterPageSize = 10;
  const safeMasterPage = Math.min(
    Math.max(1, masterPage),
    Math.max(1, Math.ceil(masterEntries.length / masterPageSize))
  );
  const pagedMasterEntries = useMemo(
    () =>
      masterEntries.slice((safeMasterPage - 1) * masterPageSize, safeMasterPage * masterPageSize),
    [masterEntries, safeMasterPage]
  );

  const modifiedCount = Object.keys(phones).length + Object.keys(names).length;

  const nonStandardPhoneUpdates = useMemo(() => {
    const out: Array<{ row: TicketRow; phone: string }> = [];
    rows.forEach((r) => {
      const k = r['Ticket No'];
      const codeKey = normalizeClientCodeKey(r['Client Code']);
      const rawVal = String(
        phones[k] ||
          (codeKey ? clientContacts[codeKey]?.phone : '') ||
          r['Client Employee Phone Number'] ||
          ''
      ).trim();
      if (!rawVal) return;
      const normalized = normPhone(rawVal);
      if (normalized && rawVal !== normalized && validPhone(normalized)) {
        out.push({ row: r, phone: normalized });
      }
    });
    return out;
  }, [rows, phones, clientContacts]);

  const duplicatePhoneGroups = useMemo(() => {
    const map = new Map<
      string,
      {
        phone: string;
        ticketCount: number;
        clients: Map<string, { code: string; name: string }>;
      }
    >();
    rows.forEach((r) => {
      const resolvedPhone = phoneOf(r, phones, clientContacts);
      if (!validPhone(resolvedPhone)) return;
      const code = normalizeClientCodeKey(r['Client Code']);
      const clientName = String(r['Client Name'] || '').trim() || 'Tanpa Nama DT';
      const clientKey = code || clientName.toUpperCase();
      let entry = map.get(resolvedPhone);
      if (!entry) {
        entry = { phone: resolvedPhone, ticketCount: 0, clients: new Map() };
        map.set(resolvedPhone, entry);
      }
      entry.ticketCount += 1;
      if (!entry.clients.has(clientKey)) {
        entry.clients.set(clientKey, { code: code || '–', name: clientName });
      }
    });
    return [...map.values()]
      .filter((g) => g.clients.size >= 2)
      .map((g) => ({
        phone: g.phone,
        ticketCount: g.ticketCount,
        clientList: [...g.clients.values()].sort((a, b) => a.code.localeCompare(b.code)),
      }))
      .sort((a, b) => b.clientList.length - a.clientList.length || b.ticketCount - a.ticketCount);
  }, [rows, phones, clientContacts]);

  const handleNormalizeAllPhones = () => {
    if (!nonStandardPhoneUpdates.length) return;
    const res = onBatchSaveContacts(nonStandardPhoneUpdates, importSaveToMaster);
    setImportNotice({
      tone: 'success',
      text: `Perapian format selesai: ${res.updated} tiket dinormalisasi ke format standar 628…${
        importSaveToMaster ? ' (dan tersimpan ke Master DT)' : ''
      }.`,
    });
  };

  const handleExportContacts = (onlyProblematic: boolean) => {
    const targetRows = onlyProblematic ? invalidRows : filtered;
    if (!targetRows.length) return;
    const header = [
      'Ticket No',
      'Client Code',
      'Client Name',
      'Nama Asli',
      'Nomor Asli',
      'Nama Penerima (Edit)',
      'Nomor WA (Edit)',
      'Sumber Nomor',
      'Status Nomor',
    ];
    const table = [header].concat(
      targetRows.map((r) => {
        const curPhone = phoneOf(r, phones, clientContacts);
        const src = getContactOverrideSource(r, phones, names, clientContacts);
        return [
          r['Ticket No'],
          r['Client Code'] || '',
          r['Client Name'] || '',
          r['Request For Name'] || '',
          r['Client Employee Phone Number'] || '',
          nameOf(r, names, clientContacts),
          curPhone,
          src === 'master' ? 'Master DT' : src === 'ticket' ? 'Diubah per Tiket' : 'File Asli',
          validPhone(curPhone) ? 'Valid' : curPhone ? 'Format Tidak Valid' : 'Kosong',
        ];
      })
    );
    const stamp = new Date().toISOString().slice(0, 10);
    const fileName = onlyProblematic
      ? `koreksi-nomor-bermasalah-${stamp}`
      : `daftar-kontak-csat-${stamp}`;
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(table), 'Kontak Penerima');
      XLSX.writeFile(wb, `${fileName}.xlsx`);
      setImportNotice({
        tone: 'success',
        text: `Berhasil export ${targetRows.length} baris kontak ke Excel (${fileName}.xlsx). Edit kolom "Nama Penerima (Edit)" atau "Nomor WA (Edit)" lalu import kembali.`,
      });
    } catch {
      const blob = new Blob(['\uFEFF' + toCSV(table)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${fileName}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      setImportNotice({
        tone: 'success',
        text: `Berhasil export ${targetRows.length} baris kontak ke CSV.`,
      });
    }
  };

  const handleImportFile = async (file: File) => {
    try {
      let objects: Array<Record<string, string>> = [];
      if (/\.csv$/i.test(file.name)) {
        const table = parseCSV((await file.text()).replace(/^\uFEFF/, ''));
        if (table.length < 2) {
          setImportNotice({ tone: 'warning', text: 'File CSV kosong atau tidak memiliki baris data.' });
          return;
        }
        const headers = table[0].map((h) => String(h || '').trim());
        objects = table.slice(1).map((cols) => {
          const obj: Record<string, string> = {};
          headers.forEach((h, i) => {
            obj[h] = String(cols[i] ?? '').trim();
          });
          return obj;
        });
      } else {
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
          defval: '',
          raw: false,
        });
        objects = raw.map((o) => {
          const obj: Record<string, string> = {};
          Object.keys(o).forEach((k) => {
            obj[k.trim()] = String(o[k] ?? '').trim();
          });
          return obj;
        });
      }

      const rowByTicket = new Map<string, TicketRow>();
      rows.forEach((r) => {
        rowByTicket.set(String(r['Ticket No'] || '').trim().toUpperCase(), r);
      });

      const pickField = (obj: Record<string, string>, patterns: RegExp[]): string | undefined => {
        const entry = Object.entries(obj).find(([key]) => patterns.some((re) => re.test(key)));
        return entry ? entry[1] : undefined;
      };

      const updates: Array<{ row: TicketRow; name?: string; phone?: string }> = [];
      let notMatched = 0;

      objects.forEach((obj) => {
        const ticketVal = pickField(obj, [/^ticket\s*no$/i, /^nomor\s*tiket$/i]);
        if (!ticketVal) return;
        const matchedRow = rowByTicket.get(ticketVal.trim().toUpperCase());
        if (!matchedRow) {
          notMatched += 1;
          return;
        }
        const newName = pickField(obj, [
          /^nama\s*penerima\s*\(edit\)$/i,
          /^nama\s*requestor$/i,
          /^nama\s*penerima$/i,
          /^nama$/i,
        ]);
        const newPhone = pickField(obj, [
          /^nomor\s*wa\s*\(edit\)$/i,
          /^nomor\s*penerima\s*wa$/i,
          /^nomor\s*wa$/i,
          /^no\s*hp$/i,
          /^nomor$/i,
        ]);
        updates.push({
          row: matchedRow,
          ...(newName !== undefined ? { name: newName } : {}),
          ...(newPhone !== undefined ? { phone: newPhone } : {}),
        });
      });

      if (!updates.length) {
        setImportNotice({
          tone: 'warning',
          text: 'Tidak ada baris dengan "Ticket No" yang cocok ditemukan di file import.',
        });
        return;
      }

      const res = onBatchSaveContacts(updates, importSaveToMaster);
      setImportNotice({
        tone: res.invalidPhones > 0 ? 'warning' : 'success',
        text: `Import selesai: ${res.updated} tiket diperbarui, ${res.unchanged} sama/tidak berubah${
          res.invalidPhones > 0 ? `, ${res.invalidPhones} nomor tidak valid dilewati` : ''
        }${notMatched > 0 ? `, ${notMatched} tiket tidak ditemukan` : ''}${
          importSaveToMaster ? ' (otomatis disimpan ke Master DT)' : ''
        }.`,
      });
    } catch (err) {
      setImportNotice({
        tone: 'warning',
        text: `Gagal membaca file koreksi: ${err instanceof Error ? err.message : String(err)}`,
      });
    }
  };

  return (
    <div className="space-y-4">
      <input
        ref={importInputRef}
        type="file"
        accept=".xls,.xlsx,.csv"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportFile(f);
          e.target.value = '';
        }}
      />

      <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari tiket, nama, kode DT, distributor, nomor…"
              aria-label="Cari penerima"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] py-2 pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={filtered.length === 0}
              onClick={() => handleExportContacts(false)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export Kontak (.xlsx)
            </button>
            <button
              type="button"
              disabled={invalidRows.length === 0}
              onClick={() => handleExportContacts(true)}
              title="Export khusus baris yang nomornya kosong atau belum valid"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--warning)]/60 bg-[var(--warning-soft)] px-3 py-2 text-xs font-semibold text-[var(--warning)] transition-colors hover:border-[var(--warning)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Export Bermasalah ({invalidRows.length})
            </button>
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              Import Koreksi (Excel/CSV)
            </button>
            <button
              type="button"
              onClick={handleNormalizeAllPhones}
              disabled={nonStandardPhoneUpdates.length === 0}
              title="Ubah semua nomor valid berformat 08… / spasi / tanda strip menjadi format standar 628… dalam 1 klik"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Wand2 className="h-3.5 w-3.5 text-[var(--accent)]" />
              Rapikan Format ({nonStandardPhoneUpdates.length})
            </button>
            <button
              type="button"
              onClick={onResetAll}
              disabled={modifiedCount === 0}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Tiket ({modifiedCount})
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2.5 text-xs">
          <label className="inline-flex cursor-pointer items-center gap-2 text-[var(--muted)]">
            <input
              type="checkbox"
              checked={importSaveToMaster}
              onChange={(e) => setImportSaveToMaster(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-[var(--border)]"
            />
            <span>
              Saat import / rapikan massal, simpan juga ke{' '}
              <strong className="text-[var(--text)]">Master Kontak per Kode Distributor</strong>
            </span>
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowDuplicatePanel((o) => !o)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                duplicatePhoneGroups.length > 0
                  ? 'border-[var(--warning)]/60 bg-[var(--warning-soft)] text-[var(--warning)] hover:border-[var(--warning)]'
                  : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]'
              }`}
            >
              <CopyCheck className="h-3.5 w-3.5" />
              <span>Cek Duplikat Lintas DT ({duplicatePhoneGroups.length})</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showDuplicatePanel ? 'rotate-180' : ''}`}
              />
            </button>
            <button
              type="button"
              onClick={() => setShowMasterPanel((o) => !o)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <BookmarkCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Master Kontak Distributor ({masterEntries.length})</span>
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showMasterPanel ? 'rotate-180' : ''}`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Collapsible Duplicate Phone Detector across Distinct Distributors */}
      {showDuplicatePanel && (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3">
            <div>
              <h3 className="text-xs font-bold text-[var(--text)]">
                Detektor Nomor WA Sama di Lebih dari Satu Distributor ({duplicatePhoneGroups.length})
              </h3>
              <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                Membantu menemukan nomor PIC yang terpakai lintas beberapa Kode Distributor agar pengiriman WA tetap akurat. Klik tombol filter untuk memeriksa tiket terkait.
              </p>
            </div>
          </div>
          {duplicatePhoneGroups.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-[var(--muted)]">
              Tidak ada nomor WhatsApp valid yang terdeteksi ganda antar distributor berbeda.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    <th className="px-4 py-2">Nomor WA</th>
                    <th className="px-4 py-2">Dipakai oleh Distributor</th>
                    <th className="px-4 py-2 text-right">Tiket</th>
                    <th className="px-4 py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {duplicatePhoneGroups
                    .slice(
                      (Math.min(Math.max(1, dupPage), Math.max(1, Math.ceil(duplicatePhoneGroups.length / 8))) -
                        1) *
                        8,
                      Math.min(Math.max(1, dupPage), Math.max(1, Math.ceil(duplicatePhoneGroups.length / 8))) *
                        8
                    )
                    .map((g) => (
                    <tr
                      key={g.phone}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="px-4 py-2.5 font-mono-num font-bold text-[var(--warning)] whitespace-nowrap">
                        {g.phone}
                      </td>
                      <td className="px-4 py-2.5 text-[var(--text)]">
                        <div className="flex flex-wrap gap-1.5">
                          {g.clientList.map((cl) => (
                            <span
                              key={`${g.phone}-${cl.code}-${cl.name}`}
                              className="rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px]"
                            >
                              <strong className="font-mono-num">{cl.code}</strong> · {cl.name}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono-num font-semibold text-[var(--text)]">
                        {g.ticketCount}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <button
                          type="button"
                          onClick={() => setQuery(g.phone)}
                          className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                        >
                          <Filter className="h-3 w-3" />
                          Filter Nomor Ini
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {duplicatePhoneGroups.length > 8 && (
                <PaginationBar
                  compact
                  className="px-4 py-2.5"
                  page={dupPage}
                  totalItems={duplicatePhoneGroups.length}
                  pageSize={8}
                  onPageChange={setDupPage}
                  itemLabel="grup nomor"
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Collapsible Master Kontak per Client Code */}
      {showMasterPanel && (
        <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-3">
            <div>
              <h3 className="text-xs font-bold text-[var(--text)]">
                Daftar Master Kontak per Kode Distributor ({masterEntries.length} DT)
              </h3>
              <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                Kontak master otomatis diterapkan ke semua tiket distributor yang sama serta saat
                upload Excel baru di masa mendatang.
              </p>
            </div>
            {masterEntries.length > 0 && (
              <button
                type="button"
                onClick={onResetAllMasterContacts}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--danger)]/40 bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              >
                <Trash2 className="h-3 w-3" />
                Hapus Semua Master
              </button>
            )}
          </div>
          {masterEntries.length === 0 ? (
            <div className="px-4 py-6 text-center text-xs text-[var(--muted)]">
              Belum ada Master Kontak Distributor tersimpan. Centang{' '}
              <strong className="text-[var(--text)]">Simpan ke Master DT</strong> saat mengubah
              nama/nomor pada tabel di bawah.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    <th className="px-4 py-2">Kode DT</th>
                    <th className="px-4 py-2">Nama Distributor</th>
                    <th className="px-4 py-2">Nama Master</th>
                    <th className="px-4 py-2">Nomor WA Master</th>
                    <th className="px-4 py-2 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedMasterEntries.map(([code, item]) => (
                    <tr
                      key={code}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="px-4 py-2 font-mono-num font-bold text-[var(--accent)]">
                        {code}
                      </td>
                      <td className="px-4 py-2 text-[var(--text)]">{item.clientName || '–'}</td>
                      <td className="px-4 py-2 font-medium text-[var(--text)]">
                        {item.name || '–'}
                      </td>
                      <td className="px-4 py-2 font-mono-num text-[var(--text)]">
                        {item.phone ? `+${item.phone}` : '–'}
                      </td>
                      <td className="px-4 py-2 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteMasterContact(code)}
                          className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--danger)] hover:border-[var(--danger)]"
                        >
                          <Trash2 className="h-3 w-3" />
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {masterEntries.length > masterPageSize && (
                <PaginationBar
                  compact
                  className="px-4 py-2.5"
                  page={safeMasterPage}
                  totalItems={masterEntries.length}
                  pageSize={masterPageSize}
                  onPageChange={setMasterPage}
                  itemLabel="distributor"
                />
              )}
            </div>
          )}
        </div>
      )}

      {importNotice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            importNotice.tone === 'success'
              ? 'border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--success)]'
              : 'border-[var(--warning)]/50 bg-[var(--warning-soft)] text-[var(--warning)]'
          }`}
        >
          <div className="flex items-center gap-2 font-medium">
            {importNotice.tone === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            )}
            <span>{importNotice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setImportNotice(null)}
            aria-label="Tutup pesan import"
            className="rounded p-0.5 hover:opacity-75"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {activeFilterLabels.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-[var(--text)]">
            <Filter className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span className="font-semibold text-[var(--accent)]">
              Mengikuti filter Tiket &amp; Kirim WA ({rows.length} dari {totalRowCount} tiket):
            </span>
            <span className="text-[var(--text)]">{activeFilterLabels.join(' · ')}</span>
          </div>
          <button
            type="button"
            onClick={onClearTicketFilters}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
          >
            <X className="h-3 w-3" />
            Tampilkan semua tiket
          </button>
        </div>
      )}

      <div
        ref={tableWrapRef}
        className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                <th className="px-4 py-3">Ticket &amp; Distributor</th>
                <th className="px-4 py-3">Nama Requestor</th>
                <th className="px-4 py-3">Nomor di File</th>
                <th className="px-4 py-3">Nomor Penerima WA</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((r) => {
                const k = r['Ticket No'];
                return (
                  <PhoneRowItem
                    key={k}
                    row={r}
                    savedName={nameOf(r, names, clientContacts)}
                    savedPhone={phoneOf(r, phones, clientContacts)}
                    overrideSource={getContactOverrideSource(r, phones, names, clientContacts)}
                    onSave={(nm, ph, toMaster) => onSaveRow(r, nm, ph, toMaster)}
                    onReset={() => onResetRow(r)}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
            {activeFilterLabels.length > 0 && rows.length === 0
              ? 'Tidak ada tiket yang cocok dengan filter aktif dari menu Tiket & Kirim WA.'
              : 'Tidak ada data penerima yang cocok dengan pencarian.'}
          </div>
        )}
      </div>

      <PaginationBar
        page={safePage}
        totalItems={filtered.length}
        pageSize={pageSize}
        onPageChange={goPage}
        pageSizeOptions={[10, 15, 25, 50]}
        onPageSizeChange={(n) => {
          setPageSize(n);
          setPage(1);
        }}
        itemLabel="kontak"
      />

      <div className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
        <span>
          Nama dipakai pada sapaan dan data requestor di pesan WhatsApp/Email. Nomor boleh diawali
          0, 62, atau +62. Centang &ldquo;Simpan ke Master DT&rdquo; agar koreksi otomatis berlaku
          di seluruh tiket distributor tersebut dan upload Excel berikutnya.
        </span>
      </div>
    </div>
  );
};

