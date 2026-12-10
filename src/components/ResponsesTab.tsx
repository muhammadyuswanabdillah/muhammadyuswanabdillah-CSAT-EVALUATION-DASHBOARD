import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  RefreshCw,
  Upload,
  Download,
  Search,
  Check,
  Calendar,
  FileText,
  RotateCcw,
} from 'lucide-react';
import type {
  FormResponse,
  PeriodPreset,
  RespColMap,
  RespPollIntervalSec,
  TicketRow,
} from '../types/csat';
import { RESP_DEFAULT_URL } from '../data/defaults';
import {
  findMatchedTicketsForResp,
  fmtDate,
  fromIso,
  gVal,
  isoD,
  respMatchesTicket,
  splitTahap,
} from '../utils/csatHelpers';
import { PaginationBar } from './PaginationBar';

interface ResponsesTabProps {
  rows: TicketRow[];
  resp: FormResponse[];
  respCols: string[];
  respMap: RespColMap;
  respUrl: string;
  respStatusMsg: string;
  isLoadingSheet: boolean;
  respPollSec: RespPollIntervalSec;
  lastSheetSyncAt: string;
  autoMarkResponded: boolean;
  onChangeRespPollSec: (sec: RespPollIntervalSec) => void;
  onToggleAutoMarkResponded: (next: boolean) => void;
  onChangeRespUrl: (url: string) => void;
  onLoadSheet: (urlOverride?: string) => void;
  onUploadRespFile: (file: File) => void;
  onExportResp: (list: FormResponse[]) => void;
  onOpenDetail: (item: FormResponse) => void;
}

export const ResponsesTab: React.FC<ResponsesTabProps> = ({
  rows,
  resp,
  respMap,
  respUrl,
  respStatusMsg,
  isLoadingSheet,
  respPollSec,
  lastSheetSyncAt,
  autoMarkResponded,
  onChangeRespPollSec,
  onToggleAutoMarkResponded,
  onChangeRespUrl,
  onLoadSheet,
  onUploadRespFile,
  onExportResp,
  onOpenDetail,
}) => {
  const [preset, setPreset] = useState<PeriodPreset>('all');
  const [fromStr, setFromStr] = useState('');
  const [toStr, setToStr] = useState('');
  const [search, setSearch] = useState('');
  const [tahapFilter, setTahapFilter] = useState('');
  const [matchFilter, setMatchFilter] = useState<'' | 'match'>('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const tableWrapRef = useRef<HTMLDivElement | null>(null);

  const dateRange = useMemo(() => {
    const a = fromIso(fromStr);
    const b = fromIso(toStr);
    if (!a && !b) return null;
    const range = {
      a: a || new Date(1970, 0, 1),
      b: b || new Date(2999, 11, 31),
    };
    return range.a <= range.b ? range : null;
  }, [fromStr, toStr]);

  const invalidDateOrder = useMemo(() => {
    const a = fromIso(fromStr);
    const b = fromIso(toStr);
    return Boolean(a && b && a > b);
  }, [fromStr, toStr]);

  const base = useMemo(() => {
    if (!dateRange) return resp;
    const end = new Date(
      dateRange.b.getFullYear(),
      dateRange.b.getMonth(),
      dateRange.b.getDate() + 1
    );
    return resp.filter((x) => x.d && x.d >= dateRange.a && x.d < end);
  }, [resp, dateRange]);

  const allTahapOptions = useMemo(() => {
    const set = new Set<string>();
    resp.forEach((x) => splitTahap(gVal(x, respMap, 'tahap')).forEach((t) => set.add(t)));
    return [...set];
  }, [resp, respMap]);

  const filteredList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return base
      .slice()
      .sort((a, b) => (b.d?.getTime() || 0) - (a.d?.getTime() || 0))
      .filter((x) => {
        if (q && !x.v.join(' ').toLowerCase().includes(q)) return false;
        if (tahapFilter && !splitTahap(gVal(x, respMap, 'tahap')).includes(tahapFilter)) {
          return false;
        }
        if (matchFilter === 'match' && !respMatchesTicket(x, rows, respMap)) {
          return false;
        }
        return true;
      });
  }, [base, search, tahapFilter, matchFilter, rows, respMap]);

  useEffect(() => {
    setPage(1);
  }, [search, tahapFilter, matchFilter, fromStr, toStr, resp]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageItems = useMemo(
    () => filteredList.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredList, safePage, pageSize]
  );

  const goPage = (nextPage: number) => {
    setPage(nextPage);
    tableWrapRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const matchCount = useMemo(
    () => (resp.length ? base.filter((x) => respMatchesTicket(x, rows, respMap)).length : null),
    [resp.length, base, rows, respMap]
  );

  const latestDated = useMemo(() => {
    const dated = base.filter((x) => x.d).sort((a, b) => b.d!.getTime() - a.d!.getTime());
    return dated[0]?.d ? fmtDate(dated[0].d) : '–';
  }, [base]);

  const stageCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    base.forEach((x) =>
      splitTahap(gVal(x, respMap, 'tahap')).forEach((t) => {
        counts[t] = (counts[t] || 0) + 1;
      })
    );
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const max = entries.length ? entries[0][1] : 1;
    return { entries, max };
  }, [base, respMap]);

  const handlePresetChange = (v: PeriodPreset) => {
    setPreset(v);
    if (v === 'custom') return;
    if (v === 'all') {
      setFromStr('');
      setToStr('');
      return;
    }
    const ds = resp.map((x) => x.d).filter((d): d is Date => Boolean(d));
    if (!ds.length) {
      setPreset('all');
      return;
    }
    const mx = new Date(Math.max(...ds.map((d) => d.getTime())));
    const b = new Date(mx.getFullYear(), mx.getMonth(), mx.getDate());
    const a =
      v === 'month'
        ? new Date(b.getFullYear(), b.getMonth(), 1)
        : new Date(b.getFullYear(), b.getMonth(), b.getDate() - (+v - 1));
    setFromStr(isoD(a));
    setToStr(isoD(b));
  };

  const resetDate = () => {
    setPreset('all');
    setFromStr('');
    setToStr('');
  };

  return (
    <div className="space-y-4">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs font-medium text-[var(--muted)]">Total respons form</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[var(--text)]">
            {resp.length ? base.length : '–'}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs font-medium text-[var(--muted)]">Cocok dengan tiket di file</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[var(--accent)]">
            {matchCount !== null ? matchCount : '–'}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
          <div className="text-xs font-medium text-[var(--muted)]">Respons terakhir</div>
          <div className="mt-1 font-mono-num text-2xl font-bold text-[var(--text)]">{latestDated}</div>
        </div>
      </div>

      {/* Sheet source controls */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={respUrl}
            onChange={(e) => onChangeRespUrl(e.target.value)}
            placeholder="Link Google Sheet respons"
            aria-label="Link Google Sheet respons"
            className="min-w-[240px] flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => onLoadSheet()}
            disabled={isLoadingSheet}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isLoadingSheet ? 'animate-spin' : ''}`} />
            {isLoadingSheet ? 'Memuat…' : 'Muat dari Google Sheet'}
          </button>
          {respUrl.trim() !== RESP_DEFAULT_URL && (
            <button
              type="button"
              onClick={() => {
                onChangeRespUrl(RESP_DEFAULT_URL);
                onLoadSheet(RESP_DEFAULT_URL);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Sheet bawaan
            </button>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload CSV/Excel respons
          </button>
          <button
            type="button"
            onClick={() => onExportResp(filteredList)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            Export respons
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.xls,.xlsx"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onUploadRespFile(file);
              e.target.value = '';
            }}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-0.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--text)]">
              <input
                type="checkbox"
                checked={autoMarkResponded}
                onChange={(e) => onToggleAutoMarkResponded(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)] text-[var(--accent)] focus:ring-[var(--accent)]"
              />
              <span>
                Otomatis ubah status tiket ke <strong>Dibalas</strong> saat respons Google Form cocok
              </span>
            </label>
            <label className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)]">
              <span>Auto-Sync:</span>
              <select
                value={respPollSec}
                onChange={(e) => onChangeRespPollSec(Number(e.target.value) as RespPollIntervalSec)}
                aria-label="Interval auto-sync Google Sheet respons"
                className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value={0}>Mati (Manual)</option>
                <option value={120}>Setiap 2 Menit</option>
                <option value={180}>Setiap 3 Menit</option>
                <option value={300}>Setiap 5 Menit</option>
                <option value={600}>Setiap 10 Menit</option>
              </select>
            </label>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--muted)]">
            {lastSheetSyncAt && (
              <span className="font-mono-num">
                Sync Sheet: <strong className="text-[var(--text)]">{lastSheetSyncAt}</strong>
              </span>
            )}
            {respStatusMsg && <span>{respStatusMsg}</span>}
          </div>
        </div>
      </div>

      {/* Stages breakdown */}
      {stageCounts.entries.length > 0 && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="text-sm font-bold text-[var(--text)]">
            Tahap yang dinilai belum sesuai harapan
          </h3>
          <div className="mt-3 space-y-2.5">
            {stageCounts.entries.map(([stage, count]) => (
              <div
                key={stage}
                className="grid grid-cols-1 items-center gap-2 text-xs sm:grid-cols-[minmax(160px,340px)_1fr_40px]"
              >
                <span className="truncate font-medium text-[var(--text)]" title={stage}>
                  {stage}
                </span>
                <div className="h-2.5 overflow-hidden rounded bg-[var(--surface-subtle)]">
                  <div
                    className="h-full rounded bg-[var(--accent)] transition-all duration-300"
                    style={{ width: `${Math.round((count / stageCounts.max) * 100)}%` }}
                  />
                </div>
                <span className="text-right font-mono-num font-bold text-[var(--text)]">
                  {count}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter bars */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Periode:</span>
          </div>
          <select
            value={preset}
            onChange={(e) => handlePresetChange(e.target.value as PeriodPreset)}
            aria-label="Periode respons"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">Semua tanggal</option>
            <option value="7">7 hari terakhir (data)</option>
            <option value="30">30 hari terakhir (data)</option>
            <option value="month">Bulan respons terakhir</option>
            <option value="custom">Rentang kustom</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
            Dari
            <input
              type="date"
              value={fromStr}
              onChange={(e) => {
                setPreset('custom');
                setFromStr(e.target.value);
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-mono-num text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
            Sampai
            <input
              type="date"
              value={toStr}
              onChange={(e) => {
                setPreset('custom');
                setToStr(e.target.value);
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-mono-num text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
          <button
            type="button"
            onClick={resetDate}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
          >
            <RotateCcw className="h-3 w-3" />
            Reset tanggal
          </button>
        </div>

        {(dateRange || invalidDateOrder) && (
          <div className="text-xs text-[var(--muted)]">
            {invalidDateOrder ? (
              <span className="text-[var(--danger)]">
                Tanggal awal setelah tanggal akhir; filter tanggal diabaikan.
              </span>
            ) : (
              <span>
                {base.length} dari {resp.length} respons berada di rentang tanggal ini
                {resp.some((x) => !x.d) ? ' (respons tanpa tanggal tidak ikut)' : ''}.
              </span>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5 border-t border-[var(--border)] pt-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, nama distributor, email, isi jawaban…"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] py-2 pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>
          <select
            value={tahapFilter}
            onChange={(e) => setTahapFilter(e.target.value)}
            aria-label="Filter tahap"
            className="max-w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Semua tahap</option>
            {allTahapOptions.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={matchFilter}
            onChange={(e) => setMatchFilter(e.target.value as '' | 'match')}
            aria-label="Filter kecocokan tiket"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-medium text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="">Semua respons</option>
            <option value="match">Hanya yang cocok tiket</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div
        ref={tableWrapRef}
        className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                <th className="px-4 py-3">Waktu</th>
                <th className="px-4 py-3">Distributor</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Alasan Rating 1/2</th>
                <th className="px-4 py-3">Tahap Belum Sesuai</th>
                <th className="px-4 py-3">Tiket</th>
                <th className="px-4 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map((x) => {
                const tahaps = splitTahap(gVal(x, respMap, 'tahap'));
                const alasan = gVal(x, respMap, 'alasan');
                const shortAlasan =
                  alasan.length > 180
                    ? alasan.slice(0, 180).replace(/\s+\S*$/, '') + ' …'
                    : alasan;
                const matchedTickets = findMatchedTicketsForResp(x, rows, respMap);
                const sheetTicketNo = gVal(x, respMap, 'ticketNo');
                const matched = matchedTickets.length > 0;
                return (
                  <tr
                    key={x.i}
                    className="border-b border-[var(--border)] transition-colors hover:bg-[var(--surface-subtle)] last:border-b-0"
                  >
                    <td className="px-4 py-3 align-top font-mono-num text-xs text-[var(--muted)] whitespace-nowrap">
                      {x.v[respMap.ts] || '–'}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <div className="font-mono-num text-xs font-bold text-[var(--text)]">
                        {gVal(x, respMap, 'kode') || '–'}
                      </div>
                      <div className="mt-0.5 text-xs text-[var(--muted)]">
                        {gVal(x, respMap, 'nama')}
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-xs text-[var(--muted)]">
                      {gVal(x, respMap, 'email') || '–'}
                    </td>
                    <td className="max-w-[260px] px-4 py-3 align-top text-xs leading-relaxed text-[var(--text)] break-words whitespace-pre-wrap">
                      {shortAlasan || '–'}
                    </td>
                    <td className="px-4 py-3 align-top">
                      {tahaps.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {tahaps.map((t, idx) => (
                            <span
                              key={idx}
                              className="inline-block rounded border border-[var(--border)] bg-[var(--warning-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--warning)]"
                            >
                              {t}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--muted)]">–</span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top whitespace-nowrap">
                      {matched ? (
                        <div className="space-y-0.5">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--success)]">
                            <Check className="h-3.5 w-3.5" />
                            Cocok
                          </span>
                          <div className="font-mono-num text-[11px] font-medium text-[var(--text)]">
                            {matchedTickets.map((t) => t['Ticket No']).join(', ')}
                          </div>
                        </div>
                      ) : sheetTicketNo ? (
                        <div className="space-y-0.5">
                          <span className="font-mono-num text-[11px] font-semibold text-[var(--text)]">
                            {sheetTicketNo}
                          </span>
                          <div className="text-[11px] text-[var(--muted)]">Tidak di tabel aktif</div>
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--muted)]">–</span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <button
                        type="button"
                        onClick={() => onOpenDetail(x)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Detail
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredList.length === 0 && (
          <div className="px-6 py-12 text-center text-sm text-[var(--muted)]">
            {resp.length
              ? 'Tidak ada respons yang cocok dengan filter.'
              : 'Belum ada respons dimuat.'}
          </div>
        )}
      </div>

      <PaginationBar
        page={safePage}
        totalItems={filteredList.length}
        pageSize={pageSize}
        onPageChange={goPage}
        pageSizeOptions={[10, 15, 25, 50]}
        onPageSizeChange={(n) => {
          setPageSize(n);
          setPage(1);
        }}
        itemLabel="respons"
      />
    </div>
  );
};
