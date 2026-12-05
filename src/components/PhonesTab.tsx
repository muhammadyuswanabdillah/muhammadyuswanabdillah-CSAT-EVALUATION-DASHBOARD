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
} from 'lucide-react';
import type { TicketRow } from '../types/csat';
import {
  nameOf,
  niceName,
  normPhone,
  parseCSV,
  phoneOf,
  toCSV,
  validPhone,
} from '../utils/csatHelpers';

interface PhonesTabProps {
  rows: TicketRow[];
  totalRowCount: number;
  activeFilterLabels: string[];
  phones: Record<string, string>;
  names: Record<string, string>;
  onClearTicketFilters: () => void;
  onSaveRow: (row: TicketRow, newName: string, newPhone: string) => boolean;
  onBatchSaveContacts: (
    updates: Array<{ row: TicketRow; name?: string; phone?: string }>
  ) => { updated: number; unchanged: number; invalidPhones: number };
  onResetRow: (row: TicketRow) => void;
  onResetAll: () => void;
}

interface PhoneRowDraftProps {
  row: TicketRow;
  savedName: string;
  savedPhone: string;
  isNameModified: boolean;
  isPhoneModified: boolean;
  onSave: (name: string, phone: string) => void;
  onReset: () => void;
}

const PhoneRowItem: React.FC<PhoneRowDraftProps> = ({
  row,
  savedName,
  savedPhone,
  isNameModified,
  isPhoneModified,
  onSave,
  onReset,
}) => {
  const [draftName, setDraftName] = useState(savedName);
  const [draftPhone, setDraftPhone] = useState(savedPhone);

  useEffect(() => {
    setDraftName(savedName);
  }, [savedName]);

  useEffect(() => {
    setDraftPhone(savedPhone);
  }, [savedPhone]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      onSave(draftName, draftPhone);
    }
  };

  const normalizedDraft = normPhone(draftPhone);
  const phoneInvalid = Boolean(draftPhone.trim()) && !validPhone(normalizedDraft);
  const dirty = draftName !== savedName || draftPhone !== savedPhone;

  return (
    <tr className="border-b border-[var(--border)] transition-colors hover:bg-[var(--surface-subtle)] last:border-b-0">
      <td className="px-4 py-3 align-top">
        <div className="font-mono-num text-xs font-bold text-[var(--text)]">
          {row['Ticket No']}
        </div>
        <div className="mt-0.5 text-xs text-[var(--muted)]">{row['Client Name']}</div>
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
        {isNameModified && (
          <div className="mt-1 text-[11px] text-[var(--muted)]">
            Asli: <span className="font-medium">{niceName(row['Request For Name'])}</span>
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
          {isPhoneModified && (
            <span className="text-[11px] font-medium text-[var(--warning)]">
              Nomor disesuaikan secara lokal
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-3 align-top">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSave(draftName, draftPhone)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              dirty
                ? 'bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]'
                : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
            }`}
          >
            <Check className="h-3.5 w-3.5" />
            Simpan
          </button>
          {(isPhoneModified || isNameModified) && (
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
  onClearTicketFilters,
  onSaveRow,
  onBatchSaveContacts,
  onResetRow,
  onResetAll,
}) => {
  const [query, setQuery] = useState('');
  const [importNotice, setImportNotice] = useState<{
    tone: 'success' | 'warning';
    text: string;
  } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((r) => {
      if (!q) return true;
      return [
        r['Ticket No'],
        r['Request For Name'],
        nameOf(r, names),
        r['Client Code'],
        r['Client Name'],
        r['Client Employee Phone Number'],
        phoneOf(r, phones),
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [rows, query, names, phones]);

  const invalidRows = useMemo(
    () => filtered.filter((r) => !validPhone(phoneOf(r, phones))),
    [filtered, phones]
  );

  const modifiedCount = Object.keys(phones).length + Object.keys(names).length;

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
      'Status Nomor',
    ];
    const table = [header].concat(
      targetRows.map((r) => {
        const curPhone = phoneOf(r, phones);
        return [
          r['Ticket No'],
          r['Client Code'] || '',
          r['Client Name'] || '',
          r['Request For Name'] || '',
          r['Client Employee Phone Number'] || '',
          nameOf(r, names),
          curPhone,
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

      const res = onBatchSaveContacts(updates);
      setImportNotice({
        tone: res.invalidPhones > 0 ? 'warning' : 'success',
        text: `Import selesai: ${res.updated} tiket diperbarui, ${res.unchanged} sama/tidak berubah${
          res.invalidPhones > 0 ? `, ${res.invalidPhones} nomor tidak valid dilewati` : ''
        }${notMatched > 0 ? `, ${notMatched} tiket tidak ditemukan` : ''}.`,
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

      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari tiket, nama, distributor, nomor…"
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
            onClick={onResetAll}
            disabled={modifiedCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Semua ({modifiedCount})
          </button>
        </div>
      </div>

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

      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]">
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
              {filtered.map((r) => {
                const k = r['Ticket No'];
                return (
                  <PhoneRowItem
                    key={k}
                    row={r}
                    savedName={nameOf(r, names)}
                    savedPhone={phoneOf(r, phones)}
                    isNameModified={Boolean(names[k])}
                    isPhoneModified={Boolean(phones[k])}
                    onSave={(nm, ph) => onSaveRow(r, nm, ph)}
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

      <div className="flex items-start gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
        <span>
          Nama dipakai pada sapaan dan data requestor di pesan WhatsApp/Email. Nomor boleh diawali
          0, 62, atau +62. Tekan Enter atau klik Simpan. File Excel sumber tidak ikut berubah.
        </span>
      </div>
    </div>
  );
};
