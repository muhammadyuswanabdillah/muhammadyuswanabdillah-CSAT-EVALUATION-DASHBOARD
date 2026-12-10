import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Printer,
  Calendar,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertTriangle,
  MessageSquareWarning,
  CheckCircle2,
  Camera,
  Trash2,
  ArrowRightLeft,
  GitMerge,
  Clock,
  Tags,
  Flame,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import type {
  DateRange,
  FormResponse,
  PeriodPreset,
  PeriodSnapshot,
  RespColMap,
  TicketActivityEntry,
  TicketOptOut,
  TicketRootCause,
  TicketRow,
  TicketStatus,
} from '../types/csat';
import {
  buildPeriodSnapshot,
  classifyComplaintTopics,
  computeAgentCsatTrends,
  computeChannelFunnelStats,
  computeRootCausePareto,
  computeTicketTimeHeatmap,
  escHtml,
  fmtAvg,
  fmtDate,
  getTicketSlaInfo,
  gVal,
  inRange,
  isoD,
  parseTicketDate,
  printReportViaIframe,
  ratingOf,
  splitTahap,
  stats,
  statusOf,
  summaryRows,
} from '../utils/csatHelpers';
import { CsatGauge } from './CsatGauge';
import { RatingDistribution } from './RatingDistribution';
import { PaginationBar } from './PaginationBar';

interface ChartsTabProps {
  rows: TicketRow[];
  sourceName: string;
  resp: FormResponse[];
  respMap: RespColMap;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  via?: Record<string, string>;
  notes: Record<string, string>;
  history?: Record<string, TicketActivityEntry[]>;
  optOuts?: Record<string, TicketOptOut>;
  rootCauses?: Record<string, TicketRootCause>;
  slaHoursThreshold?: number;
  slaRating1Hours?: number;
  slaWorkingHoursOnly?: boolean;
  slaHolidays?: string[];
  target: number;
  onChangeTarget: (t: number) => void;
  preset: PeriodPreset;
  fromStr: string;
  toStr: string;
  period: DateRange | null;
  onChangePreset: (p: PeriodPreset) => void;
  onChangeFrom: (v: string) => void;
  onChangeTo: (v: string) => void;
  periodSnapshots: PeriodSnapshot[];
  onSavePeriodSnapshot: (snapshot: PeriodSnapshot) => void;
  onDeletePeriodSnapshot: (id: string) => void;
  onNotify: (msg: string, tone?: 'info' | 'success' | 'warning' | 'error') => void;
}

export const ChartsTab: React.FC<ChartsTabProps> = ({
  rows,
  sourceName,
  resp,
  respMap,
  statuses,
  sent,
  via = {},
  notes,
  history = {},
  optOuts = {},
  rootCauses = {},
  slaHoursThreshold = 24,
  slaRating1Hours = 8,
  slaWorkingHoursOnly = true,
  slaHolidays = [],
  target,
  onChangeTarget,
  preset,
  fromStr,
  toStr,
  period,
  onChangePreset,
  onChangeFrom,
  onChangeTo,
  periodSnapshots,
  onSavePeriodSnapshot,
  onDeletePeriodSnapshot,
  onNotify,
}) => {
  const [topicSource, setTopicSource] = useState<'all' | 'resp' | 'ticket'>('all');
  const [snapshotLabelInput, setSnapshotLabelInput] = useState('');
  const [compareBaselineId, setCompareBaselineId] = useState<string>('');
  const [compareTargetId, setCompareTargetId] = useState<string>('__current');
  const [agentTrendSort, setAgentTrendSort] = useState<'decline' | 'volume'>('decline');
  const [agentTablePage, setAgentTablePage] = useState(1);
  const [agentProgressPage, setAgentProgressPage] = useState(1);
  const [verbatimPage, setVerbatimPage] = useState(1);
  const [ticketsPerAgentPage, setTicketsPerAgentPage] = useState(1);
  const [datePage, setDatePage] = useState(1);
  const [agentTrendPage, setAgentTrendPage] = useState(1);
  const [snapshotPage, setSnapshotPage] = useState(1);

  useEffect(() => {
    setAgentTablePage(1);
    setAgentProgressPage(1);
    setVerbatimPage(1);
    setTicketsPerAgentPage(1);
    setDatePage(1);
    setAgentTrendPage(1);
  }, [period, rows]);

  useEffect(() => {
    setVerbatimPage(1);
  }, [topicSource]);

  useEffect(() => {
    setAgentTrendPage(1);
  }, [agentTrendSort]);
  const base = useMemo(
    () => (period ? rows.filter((r) => inRange(r, period.a, period.b)) : rows),
    [rows, period]
  );

  const valid = useMemo(
    () =>
      base
        .map((r) => ({ r, n: ratingOf(r) }))
        .filter((x): x is { r: TicketRow; n: number } => x.n !== null),
    [base]
  );

  const validRatings = useMemo(() => valid.map((x) => x.n), [valid]);

  // Period-over-period comparison
  const comparison = useMemo(() => {
    if (!period) return null;
    const days = Math.round((period.b.getTime() - period.a.getTime()) / 864e5) + 1;
    const pb = new Date(period.a.getFullYear(), period.a.getMonth(), period.a.getDate() - 1);
    const pa = new Date(pb.getFullYear(), pb.getMonth(), pb.getDate() - days + 1);
    const cur = stats(rows.filter((r) => inRange(r, period.a, period.b)));
    const prev = stats(rows.filter((r) => inRange(r, pa, pb)));
    return { days, pa, pb, cur, prev };
  }, [period, rows]);

  // Weekly trend
  const trendPoints = useMemo(() => {
    const m = new Map<number, number[]>();
    valid.forEach((x) => {
      const d = parseTicketDate(x.r['Date']);
      if (!d) return;
      const k = new Date(
        d.getFullYear(),
        d.getMonth(),
        d.getDate() - ((d.getDay() + 6) % 7)
      ).getTime();
      if (!m.has(k)) m.set(k, []);
      m.get(k)!.push(x.n);
    });
    return [...m.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([k, n]) => ({
        k,
        c: n.length,
        avg: n.reduce((a, b) => a + b, 0) / n.length,
      }));
  }, [valid]);

  // Agent comparison & follow-up completion progress
  const agentTable = useMemo(() => {
    const m = new Map<string, TicketRow[]>();
    base.forEach((r) => {
      const a = String(r['Resolver'] || '').trim() || '(kosong)';
      if (!m.has(a)) m.set(a, []);
      m.get(a)!.push(r);
    });
    return [...m.entries()]
      .sort((x, y) => y[1].length - x[1].length || x[0].localeCompare(y[0]))
      .map(([agent, list]) => {
        const s = stats(list);
        let pending = 0;
        let inProgress = 0;
        let done = 0;
        let slaBreached = 0;
        list.forEach((r) => {
          const st = statusOf(r, statuses, sent);
          if (st === 'Belum') pending++;
          else if (st === 'Selesai') done++;
          else inProgress++;
          if (
            getTicketSlaInfo(
              r,
              statuses,
              sent,
              slaHoursThreshold,
              slaWorkingHoursOnly,
              slaHolidays,
              slaRating1Hours
            ).breached
          ) {
            slaBreached++;
          }
        });
        const contacted = inProgress + done;
        const donePct = s.tot > 0 ? Math.round((done / s.tot) * 100) : 0;
        const contactedPct = s.tot > 0 ? Math.round((contacted / s.tot) * 100) : 0;
        return { agent, s, pending, inProgress, done, contacted, slaBreached, donePct, contactedPct };
      });
  }, [base, statuses, sent, slaHoursThreshold, slaRating1Hours, slaWorkingHoursOnly, slaHolidays]);

  const channelFunnel = useMemo(
    () =>
      computeChannelFunnelStats({
        rows: base,
        statuses,
        sent,
        via,
        history,
        resp,
        respMap,
        optOuts,
      }),
    [base, statuses, sent, via, history, resp, respMap, optOuts]
  );

  const rootCausePareto = useMemo(
    () => computeRootCausePareto(base, rootCauses),
    [base, rootCauses]
  );

  const heatmapData = useMemo(() => computeTicketTimeHeatmap(base), [base]);

  const agentTrends = useMemo(
    () => computeAgentCsatTrends({ rows, period }),
    [rows, period]
  );

  const sortedAgentTrends = useMemo(() => {
    const list = agentTrends.rows.slice();
    if (agentTrendSort === 'volume') {
      list.sort(
        (a, b) =>
          b.currentCount - a.currentCount ||
          b.baselineCount - a.baselineCount ||
          a.agent.localeCompare(b.agent)
      );
    }
    return list;
  }, [agentTrends.rows, agentTrendSort]);

  const currentSnapshotPreview = useMemo(
    () =>
      buildPeriodSnapshot({
        label: 'Periode Aktif Saat Ini',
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
        slaHolidays,
      }),
    [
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
      slaHolidays,
    ]
  );

  const effectiveBaselineId =
    compareBaselineId && periodSnapshots.some((s) => s.id === compareBaselineId)
      ? compareBaselineId
      : periodSnapshots[1]?.id || periodSnapshots[0]?.id || '';

  const effectiveTargetId =
    compareTargetId === '__current' || periodSnapshots.some((s) => s.id === compareTargetId)
      ? compareTargetId
      : periodSnapshots.length >= 2
        ? periodSnapshots[0].id
        : '__current';

  const baselineSnap = periodSnapshots.find((s) => s.id === effectiveBaselineId) || null;
  const targetSnap =
    effectiveTargetId === '__current'
      ? currentSnapshotPreview
      : periodSnapshots.find((s) => s.id === effectiveTargetId) || currentSnapshotPreview;

  // Low rating distributors (Top 10)
  const lowDistributors = useMemo(() => {
    const m = new Map<string, { t: number; low: number }>();
    base.forEach((r) => {
      const n = ratingOf(r);
      if (n === null) return;
      const k = `${String(r['Client Code'] || '').trim()} – ${String(r['Client Name'] || '').trim()}`;
      if (!m.has(k)) m.set(k, { t: 0, low: 0 });
      const o = m.get(k)!;
      o.t++;
      if (n <= 2) o.low++;
    });
    const list = [...m.entries()]
      .filter(([, o]) => o.low > 0)
      .sort((a, b) => b[1].low - a[1].low || a[0].localeCompare(b[0]))
      .slice(0, 10)
      .map(([label, o]) => ({ label, count: o.low, extra: `dari ${o.t}` }));
    const max = Math.max(1, ...list.map((x) => x.count));
    return { list, max };
  }, [base]);

  // Filtered Form Responses for active period
  const periodResp = useMemo(() => {
    if (!resp.length) return [];
    if (!period) return resp;
    const end = new Date(period.b.getFullYear(), period.b.getMonth(), period.b.getDate() + 1);
    return resp.filter((x) => x.d && x.d >= period.a && x.d < end);
  }, [resp, period]);

  // Causes from form responses
  const lowCauses = useMemo(() => {
    if (!resp.length) return null;
    const t = new Map<string, number>();
    let withR = 0;
    periodResp.forEach((x) => {
      const parts = splitTahap(gVal(x, respMap, 'tahap'));
      if (parts.length) withR++;
      parts.forEach((p) => t.set(p, (t.get(p) || 0) + 1));
    });
    const list = [...t.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([label, count]) => ({ label, count }));
    const max = Math.max(1, ...list.map((x) => x.count));
    return { withR, total: periodResp.length, list, max };
  }, [resp.length, periodResp, respMap]);

  // Complaint topic & form sentiment analysis
  const complaintAnalysis = useMemo(() => {
    const topicMap = new Map<string, { total: number; fromResp: number; fromTicket: number }>();
    const addTopics = (text: string, source: 'resp' | 'ticket') => {
      const topics = classifyComplaintTopics(text);
      topics.forEach((tp) => {
        if (!topicMap.has(tp)) topicMap.set(tp, { total: 0, fromResp: 0, fromTicket: 0 });
        const entry = topicMap.get(tp)!;
        entry.total++;
        if (source === 'resp') entry.fromResp++;
        else entry.fromTicket++;
      });
    };

    let respTextCount = 0;
    let ticketTextCount = 0;
    let wantSwitchAgent = 0;

    const isAgentSwitchRequest = (val: string) =>
      Boolean(
        val &&
          (/^(ya|iya|yes|ingin|mau|perlu)/i.test(val) ||
            /\b(berganti|ganti[-\s]?ganti\s+agen|beda\s+agen|agen\s+(?:yang\s+)?berbeda)\b/i.test(val))
      );

    if (topicSource === 'all' || topicSource === 'resp') {
      periodResp.forEach((x) => {
        const alasan = gVal(x, respMap, 'alasan');
        const saran = gVal(x, respMap, 'saran');
        const combined = [alasan, saran].filter(Boolean).join(' ');
        if (combined) {
          respTextCount++;
          addTopics(combined, 'resp');
        }
        const beda = gVal(x, respMap, 'beda').toLowerCase();
        if (isAgentSwitchRequest(beda)) {
          wantSwitchAgent++;
        }
      });
    } else {
      periodResp.forEach((x) => {
        const beda = gVal(x, respMap, 'beda').toLowerCase();
        if (isAgentSwitchRequest(beda)) {
          wantSwitchAgent++;
        }
      });
    }

    const lowTicketVerbatims: Array<{
      ticketNo: string;
      client: string;
      agent: string;
      rating: number;
      answer: string;
      topics: string[];
    }> = [];

    base.forEach((r) => {
      const n = ratingOf(r);
      if (n === null || n > 2) return;
      const ans = String(r['CSAT Answer'] || '').trim();
      if (!ans) return;
      if (topicSource === 'all' || topicSource === 'ticket') {
        ticketTextCount++;
        addTopics(ans, 'ticket');
      }
      lowTicketVerbatims.push({
        ticketNo: r['Ticket No'],
        client: `${r['Client Code']} – ${r['Client Name']}`,
        agent: r['Resolver'] || '–',
        rating: n,
        answer: ans,
        topics: classifyComplaintTopics(ans),
      });
    });

    const topics = [...topicMap.entries()]
      .map(([topic, c]) => ({ topic, ...c }))
      .sort((a, b) => b.total - a.total || a.topic.localeCompare(b.topic));
    const maxTopic = Math.max(1, ...topics.map((x) => x.total));

    return {
      topics,
      maxTopic,
      respTextCount,
      ticketTextCount,
      wantSwitchAgent,
      totalFormResp: periodResp.length,
      verbatims: lowTicketVerbatims.slice(0, 5),
    };
  }, [base, periodResp, respMap, topicSource]);

  // Tickets per Agent
  const ticketsPerAgent = useMemo(() => {
    const m = new Map<string, { label: string; n: number[] }>();
    valid.forEach((x) => {
      const a = String(x.r['Resolver'] || '').trim() || '(kosong)';
      if (!m.has(a)) m.set(a, { label: a, n: [] });
      m.get(a)!.n.push(x.n);
    });
    const list = [...m.values()].sort(
      (a, b) => b.n.length - a.n.length || a.label.localeCompare(b.label)
    );
    const max = Math.max(1, ...list.map((g) => g.n.length));
    return { list, max };
  }, [valid]);

  // Tickets per Date
  const ticketsPerDate = useMemo(() => {
    const m = new Map<string, { label: string; sort: number; n: number[] }>();
    valid.forEach((x) => {
      const d = parseTicketDate(x.r['Date']);
      const id = d
        ? d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
        : '?';
      const sort = d
        ? new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
        : Number.POSITIVE_INFINITY;
      if (!m.has(id)) {
        m.set(id, {
          label: d ? id : 'Tanggal tidak dikenali',
          sort,
          n: [],
        });
      }
      m.get(id)!.n.push(x.n);
    });
    const list = [...m.values()].sort((a, b) => a.sort - b.sort);
    const max = Math.max(1, ...list.map((g) => g.n.length));
    return { list, max };
  }, [valid]);

  const handlePresetSelect = (v: PeriodPreset) => {
    onChangePreset(v);
    if (v === 'custom') return;
    if (v === 'all') {
      onChangeFrom('');
      onChangeTo('');
      return;
    }
    const ds = rows.map((r) => parseTicketDate(r['Date'])).filter((d): d is Date => Boolean(d));
    if (!ds.length) {
      onNotify('Tanggal tiket tidak dikenali', 'warning');
      return;
    }
    const mx = new Date(Math.max(...ds.map((d) => d.getTime())));
    const b = new Date(mx.getFullYear(), mx.getMonth(), mx.getDate());
    const a =
      v === 'month'
        ? new Date(b.getFullYear(), b.getMonth(), 1)
        : new Date(b.getFullYear(), b.getMonth(), b.getDate() - (+v - 1));
    onChangeFrom(isoD(a));
    onChangeTo(isoD(b));
  };

  const handleCopySummary = async () => {
    const text =
      'Ringkasan Evaluasi CSAT L1 DMS\n' +
      summaryRows(rows, period, target, statuses, sent)
        .map((r) => r.join(': '))
        .join('\n');
    try {
      await navigator.clipboard.writeText(text);
      onNotify('Ringkasan disalin ke clipboard', 'success');
    } catch {
      onNotify('Gagal menyalin ringkasan', 'error');
    }
  };

  const handlePrint = () => {
    const s = stats(base);
    const mx = Math.max(1, ...s.dist);
    const low = base.filter((r) => {
      const n = ratingOf(r);
      return n !== null && n <= 2;
    });
    const css =
      'body{font:13px/1.45 Arial,sans-serif;color:#1c2430;margin:24px}h1{font-size:20px;margin:0}h2{font-size:15px;margin:20px 0 8px;border-bottom:2px solid #0f766e;padding-bottom:4px}.s{color:#64748b}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left;vertical-align:top;font-size:12px}th{background:#f8fafc}.b{display:flex;align-items:center;gap:8px;margin:4px 0}.b i{display:block;height:12px;background:#0f766e}.f{margin-top:24px;text-align:center;color:#64748b;font-size:11px}@media print{body{margin:10mm}tr{page-break-inside:avoid}}';
    const sumHtml = summaryRows(rows, period, target, statuses, sent)
      .map((r) => `<tr><th style="width:38%">${escHtml(r[0])}</th><td>${escHtml(r[1])}</td></tr>`)
      .join('');
    const distHtmlStr = s.dist
      .map(
        (c, i) =>
          `<div class="b"><span style="width:34px">${i + 1} ★</span><i style="width:${(c / mx) * 60}%"></i><span>${c}</span></div>`
      )
      .join('');
    const lowHtml = low.length
      ? `<table><tr><th>Tiket</th><th>Distributor</th><th>Agent</th><th>Rating</th><th>Jawaban</th><th>Status</th><th>Catatan</th></tr>${low
          .map(
            (r) =>
              `<tr><td>${escHtml(r['Ticket No'])}<br>${escHtml(r['Date'])}</td><td>${escHtml(r['Client Code'])}<br>${escHtml(r['Client Name'])}</td><td>${escHtml(r['Resolver'])}</td><td>${ratingOf(r)}</td><td>${escHtml(r['CSAT Answer'])}</td><td>${escHtml(statusOf(r, statuses, sent))}</td><td>${escHtml(notes[r['Ticket No']] || '')}</td></tr>`
          )
          .join('')}</table>`
      : "<div class='s'>Tidak ada tiket rating rendah.</div>";

    const html = `<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><title>Laporan Evaluasi CSAT L1 DMS</title><style>${css}</style></head><body><h1>Laporan Evaluasi CSAT L1 DMS</h1><div class="s">Dicetak ${escHtml(new Date().toLocaleString('id-ID'))} • Sumber: ${escHtml(sourceName)}</div><h2>Ringkasan</h2><table>${sumHtml}</table><h2>Sebaran rating</h2>${distHtmlStr}<h2>Tiket rating ≤ 2 (${low.length})</h2>${lowHtml}<div class="f">&copy; ${new Date().getFullYear()} Dashboard Evaluasi CSAT L1 DMS. Dokumen berisi data internal.</div></body></html>`;

    const ok = printReportViaIframe(html);
    if (!ok) {
      onNotify('Tidak dapat membuka dialog cetak pada browser ini', 'error');
    }
  };

  // Trend SVG geometry
  const W = 680;
  const H = 220;
  const L = 34;
  const R = 16;
  const T = 14;
  const B = 34;
  const xPos = (i: number) =>
    L + ((W - L - R) * i) / Math.max(1, trendPoints.length - 1);
  const yPos = (v: number) => T + ((H - T - B) * (5 - v)) / 4;
  const step = Math.max(1, Math.ceil(trendPoints.length / 6));

  return (
    <div className="space-y-4">
      {/* Period Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
            <Calendar className="h-3.5 w-3.5" />
            <span>Periode:</span>
          </div>
          <select
            value={preset}
            onChange={(e) => handlePresetSelect(e.target.value as PeriodPreset)}
            aria-label="Periode cepat"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
          >
            <option value="all">Semua periode</option>
            <option value="7">7 hari terakhir (data)</option>
            <option value="30">30 hari terakhir (data)</option>
            <option value="month">Bulan data terakhir</option>
            <option value="custom">Rentang kustom</option>
          </select>
          <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
            Dari
            <input
              type="date"
              value={fromStr}
              onChange={(e) => {
                onChangePreset('custom');
                onChangeFrom(e.target.value);
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
          <label className="flex items-center gap-1.5 text-xs text-[var(--muted)]">
            Sampai
            <input
              type="date"
              value={toStr}
              onChange={(e) => {
                onChangePreset('custom');
                onChangeTo(e.target.value);
              }}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopySummary}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
          >
            <Copy className="h-3.5 w-3.5" />
            Salin ringkasan
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5" />
            Laporan cetak / PDF
          </button>
        </div>
      </div>

      {/* Period Comparison */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--text)]">
            Perbandingan dengan periode sebelumnya
          </h3>
          {comparison && (
            <span className="font-mono-num text-xs text-[var(--muted)]">
              {fmtDate(period!.a)} – {fmtDate(period!.b)} dibanding {fmtDate(comparison.pa)} –{' '}
              {fmtDate(comparison.pb)} ({comparison.days} hari)
            </span>
          )}
        </div>

        {!comparison ? (
          <p className="mt-2 text-xs text-[var(--muted)]">
            Pilih periode (mis. 7 hari terakhir) untuk membandingkan kinerja dengan periode
            sebelumnya yang durasinya sama.
          </p>
        ) : (
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: 'Tiket',
                cur: comparison.cur.tot,
                prev: comparison.prev.tot,
                dec: 0,
                upGood: null as boolean | null,
                unit: '',
              },
              {
                label: 'Rata-rata CSAT',
                cur: comparison.cur.avg,
                prev: comparison.prev.avg,
                dec: 2,
                upGood: true,
                unit: '',
              },
              {
                label: 'Rating ≤ 2',
                cur: comparison.cur.low,
                prev: comparison.prev.low,
                dec: 1,
                upGood: false,
                unit: '%',
              },
              {
                label: 'Rating ≥ 4',
                cur: comparison.cur.hi,
                prev: comparison.prev.hi,
                dec: 1,
                upGood: true,
                unit: '%',
              },
            ].map((item) => {
              const fmtVal = (v: number | null) =>
                v == null ? '–' : v.toFixed(item.dec) + item.unit;
              const diff =
                item.cur != null && item.prev != null ? item.cur - item.prev : null;
              const tiny = diff !== null && Math.abs(diff) < Math.pow(10, -item.dec) / 2;
              const positive =
                diff !== null && !tiny && item.upGood !== null
                  ? (diff > 0) === item.upGood
                  : null;

              return (
                <div
                  key={item.label}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    {item.label}
                  </div>
                  <div className="mt-1 font-mono-num text-2xl font-bold text-[var(--text)]">
                    {fmtVal(item.cur)}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-xs">
                    <span className="text-[var(--muted)] font-mono-num">
                      Sebelumnya: {fmtVal(item.prev)}
                    </span>
                    {diff === null ? (
                      <span className="text-[var(--muted)]">–</span>
                    ) : tiny ? (
                      <span className="inline-flex items-center gap-0.5 font-mono-num font-semibold text-[var(--muted)]">
                        <Minus className="h-3 w-3" /> sama
                      </span>
                    ) : (
                      <span
                        className={`inline-flex items-center gap-0.5 font-mono-num font-semibold ${
                          positive === true
                            ? 'text-[var(--success)]'
                            : positive === false
                              ? 'text-[var(--danger)]'
                              : 'text-[var(--muted)]'
                        }`}
                      >
                        {diff > 0 ? (
                          <TrendingUp className="h-3.5 w-3.5" />
                        ) : (
                          <TrendingDown className="h-3.5 w-3.5" />
                        )}
                        {Math.abs(diff).toFixed(item.dec)}
                        {item.unit}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Gauge + Distribution */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="flex flex-col items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <div className="w-full text-left">
            <h3 className="text-sm font-bold text-[var(--text)]">Gauge rata-rata CSAT</h3>
          </div>
          <div className="my-2 w-full">
            <CsatGauge ratings={validRatings} target={target} />
          </div>
          <label className="mt-2 inline-flex items-center gap-2 text-xs text-[var(--muted)]">
            <span>Target</span>
            <input
              type="number"
              min={1}
              max={5}
              step={0.1}
              value={target}
              onChange={(e) => {
                const v = Number(e.target.value);
                if (v >= 1 && v <= 5) onChangeTarget(v);
              }}
              className="w-16 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-mono-num text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
            <span>(skala 1 – 5)</span>
          </label>
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="text-sm font-bold text-[var(--text)]">Sebaran CSAT rating</h3>
          <p className="mt-1 text-xs text-[var(--muted)] font-mono-num">
            {valid.length} tiket dengan rating • rata-rata {fmtAvg(validRatings)}
            {base.length - valid.length > 0
              ? ` • ${base.length - valid.length} tanpa rating tidak dihitung`
              : ''}
            {period ? ` • periode ${fmtDate(period.a)} – ${fmtDate(period.b)}` : ''}
          </p>
          <RatingDistribution ratings={validRatings} />
        </div>
      </div>

      {/* Weekly Trend */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-bold text-[var(--text)]">
            Tren rata-rata CSAT per minggu
          </h3>
          <span className="text-xs text-[var(--muted)]">
            Minggu dimulai Senin • Garis putus-putus = target ({target.toFixed(1)})
          </span>
        </div>

        {trendPoints.length < 2 ? (
          <p className="mt-3 text-xs text-[var(--muted)]">
            Butuh data minimal 2 minggu untuk menampilkan grafik tren.
          </p>
        ) : (
          <div className="mt-3 w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-auto w-full min-w-[460px]"
              role="img"
              aria-label="Tren rata-rata CSAT per minggu"
            >
              {[1, 2, 3, 4, 5].map((v) => (
                <g key={v}>
                  <line
                    x1={L}
                    x2={W - R}
                    y1={yPos(v)}
                    y2={yPos(v)}
                    stroke="var(--border)"
                    strokeWidth="1"
                  />
                  <text
                    x={L - 8}
                    y={yPos(v) + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="var(--muted)"
                    style={{ fontFamily: 'var(--font-mono)' }}
                  >
                    {v}
                  </text>
                </g>
              ))}
              {target >= 1 && target <= 5 && (
                <line
                  x1={L}
                  x2={W - R}
                  y1={yPos(target)}
                  y2={yPos(target)}
                  stroke="var(--warning)"
                  strokeDasharray="6 4"
                  strokeWidth="1.5"
                />
              )}
              <polyline
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinejoin="round"
                strokeLinecap="round"
                points={trendPoints
                  .map((p, i) => `${xPos(i).toFixed(1)},${yPos(p.avg).toFixed(1)}`)
                  .join(' ')}
              />
              {trendPoints.map((p, i) => {
                const lab = new Date(p.k).toLocaleDateString('id-ID', {
                  day: '2-digit',
                  month: 'short',
                });
                const showLabel = i % step === 0 || i === trendPoints.length - 1;
                return (
                  <g key={p.k}>
                    <circle
                      cx={xPos(i)}
                      cy={yPos(p.avg)}
                      r="4.5"
                      fill="var(--accent)"
                      stroke="var(--surface)"
                      strokeWidth="1.5"
                    >
                      <title>{`Minggu ${lab}: ${p.avg.toFixed(2)} (${p.c} tiket)`}</title>
                    </circle>
                    {showLabel && (
                      <text
                        x={xPos(i)}
                        y={H - 12}
                        textAnchor="middle"
                        fontSize="11"
                        fill="var(--muted)"
                        style={{ fontFamily: 'var(--font-mono)' }}
                      >
                        {lab}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </div>

      {/* Agent L1 Comparison & Follow-up Completion Progress */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 xl:col-span-7">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--text)]">Perbandingan agent L1</h3>
            <span className="text-xs text-[var(--muted)]">
              Mengikuti periode aktif · SLA R1 &gt; {slaRating1Hours}j / R2 &gt; {slaHoursThreshold}j
              {slaWorkingHoursOnly ? ' kerja' : ''}
            </span>
          </div>

          {agentTable.length === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--muted)]">Belum ada data.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                    <th className="px-3 py-2.5">Agent</th>
                    <th className="px-3 py-2.5 text-right">Tiket</th>
                    <th className="px-3 py-2.5 text-right">Rata-rata</th>
                    <th className="px-3 py-2.5 text-right">Rating ≤ 2</th>
                    <th className="px-3 py-2.5 text-right">Lewat SLA</th>
                    <th className="px-3 py-2.5 text-right">Dihubungi</th>
                    <th className="px-3 py-2.5 text-right">Selesai</th>
                  </tr>
                </thead>
                <tbody>
                  {agentTable
                    .slice(
                      (Math.min(
                        Math.max(1, agentTablePage),
                        Math.max(1, Math.ceil(agentTable.length / 8))
                      ) -
                        1) *
                        8,
                      Math.min(
                        Math.max(1, agentTablePage),
                        Math.max(1, Math.ceil(agentTable.length / 8))
                      ) * 8
                    )
                    .map(({ agent, s, contacted, done, slaBreached }) => (
                    <tr
                      key={agent}
                      className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                    >
                      <td className="px-3 py-2.5 font-medium text-[var(--text)]">{agent}</td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-[var(--text)]">
                        {s.tot}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num font-bold text-[var(--text)]">
                        {s.avg == null ? '–' : s.avg.toFixed(2)}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono-num font-semibold ${
                          s.low != null && s.low >= 50 ? 'text-[var(--danger)]' : 'text-[var(--text)]'
                        }`}
                      >
                        {s.low == null ? '–' : `${s.low.toFixed(0)}%`}
                      </td>
                      <td
                        className={`px-3 py-2.5 text-right font-mono-num font-semibold ${
                          slaBreached > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]'
                        }`}
                      >
                        {slaBreached}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-[var(--muted)]">
                        {contacted} / {s.tot}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono-num text-[var(--muted)]">
                        {done} / {s.tot}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {agentTable.length > 8 && (
                <PaginationBar
                  compact
                  className="mt-3"
                  page={agentTablePage}
                  totalItems={agentTable.length}
                  pageSize={8}
                  onPageChange={setAgentTablePage}
                  itemLabel="agent"
                />
              )}
            </div>
          )}
        </div>

        {/* Agent Follow-up Progress Comparison */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 xl:col-span-5">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-bold text-[var(--text)]">
              Progres Tindak Lanjut per Agent L1
            </h3>
            <div className="flex items-center gap-2.5 text-[10px] font-semibold text-[var(--muted)]">
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-[var(--success)]" /> Selesai
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-[var(--accent)]" /> Dikirim/Dibalas
              </span>
              <span className="inline-flex items-center gap-1">
                <i className="h-2 w-2 rounded-full bg-[var(--border)]" /> Belum
              </span>
            </div>
          </div>

          {agentTable.length === 0 ? (
            <div className="py-8 text-center text-sm text-[var(--muted)]">Belum ada data.</div>
          ) : (
            <div className="space-y-3">
              {agentTable
                .slice(
                  (Math.min(
                    Math.max(1, agentProgressPage),
                    Math.max(1, Math.ceil(agentTable.length / 8))
                  ) -
                    1) *
                    8,
                  Math.min(
                    Math.max(1, agentProgressPage),
                    Math.max(1, Math.ceil(agentTable.length / 8))
                  ) * 8
                )
                .map(
                ({ agent, s, pending, inProgress, done, slaBreached, donePct, contactedPct }) => {
                  const doneW = s.tot ? (done / s.tot) * 100 : 0;
                  const progW = s.tot ? (inProgress / s.tot) * 100 : 0;
                  return (
                    <div key={agent} className="space-y-1">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="truncate font-semibold text-[var(--text)]">{agent}</span>
                        <div className="flex items-center gap-2 font-mono-num text-[11px] shrink-0">
                          {slaBreached > 0 && (
                            <span className="inline-flex items-center gap-0.5 rounded bg-[var(--danger-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--danger)]">
                              <AlertTriangle className="h-2.5 w-2.5" />
                              {slaBreached} SLA
                            </span>
                          )}
                          <span className="text-[var(--muted)]">
                            Dihubungi <strong className="text-[var(--text)]">{contactedPct}%</strong>{' '}
                            · Selesai <strong className="text-[var(--success)]">{donePct}%</strong>
                          </span>
                        </div>
                      </div>
                      <div
                        className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)] border border-[var(--border)]"
                        title={`${agent}: ${done} Selesai, ${inProgress} Dikirim/Dibalas, ${pending} Belum`}
                      >
                        {doneW > 0 && (
                          <div
                            className="h-full bg-[var(--success)] transition-all"
                            style={{ width: `${doneW}%` }}
                          />
                        )}
                        {progW > 0 && (
                          <div
                            className="h-full bg-[var(--accent)] transition-all"
                            style={{ width: `${progW}%` }}
                          />
                        )}
                      </div>
                    </div>
                  );
                }
              )}
              {agentTable.length > 8 && (
                <PaginationBar
                  compact
                  className="mt-3"
                  page={agentProgressPage}
                  totalItems={agentTable.length}
                  pageSize={8}
                  onPageChange={setAgentProgressPage}
                  itemLabel="agent"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Complaint Topics & Problematic Stages Analytics Panel */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <MessageSquareWarning className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-bold text-[var(--text)]">
                Analisis Topik Keluhan &amp; Alasan Rating Rendah
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Mengelompokkan topik kendala dari alasan &amp; saran Respons Form serta jawaban tiket
              rating ≤ 2 pada periode aktif.
            </p>
          </div>

          <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-0.5 text-xs">
            {[
              { id: 'all' as const, label: 'Semua Sumber' },
              { id: 'resp' as const, label: 'Respons Form' },
              { id: 'ticket' as const, label: 'CSAT Answer ≤ 2' },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTopicSource(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                  topicSource === opt.id
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Topic Bars */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[var(--text)]">Topik Keluhan Terbanyak</span>
              <span className="font-mono-num text-[11px] text-[var(--muted)]">
                {complaintAnalysis.respTextCount} form · {complaintAnalysis.ticketTextCount} tiket ≤ 2
              </span>
            </div>

            {complaintAnalysis.topics.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--muted)]">
                Belum ada teks keluhan yang dapat dikelompokkan untuk sumber &amp; periode ini.
              </div>
            ) : (
              <div className="space-y-2.5">
                {complaintAnalysis.topics.map((item) => (
                  <div key={item.topic} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-[var(--text)]">{item.topic}</span>
                      <span className="font-mono-num text-[11px] text-[var(--muted)] shrink-0">
                        <strong className="text-[var(--text)]">{item.total}</strong>
                        {topicSource === 'all' &&
                          ` (${item.fromResp} form · ${item.fromTicket} tiket)`}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface)] border border-[var(--border)]">
                      <div
                        className="h-full rounded-full bg-[var(--danger)]/85 transition-all"
                        style={{ width: `${(item.total / complaintAnalysis.maxTopic) * 100}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Low Rating Verbatims + Form Escalation Insight */}
          <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[var(--text)]">
                Sorotan Keluhan &amp; Permintaan Ganti Agent
              </span>
              {resp.length > 0 && (
                <span className="inline-flex items-center gap-1 rounded-md bg-[var(--warning-soft)] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--warning)]">
                  <CheckCircle2 className="h-3 w-3" />
                  {complaintAnalysis.wantSwitchAgent} / {complaintAnalysis.totalFormResp} minta
                  agent berbeda
                </span>
              )}
            </div>

            {complaintAnalysis.verbatims.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--muted)]">
                Tidak ada komentar keluhan pada tiket rating ≤ 2 di periode ini.
              </div>
            ) : (
              <div className="space-y-2">
                {complaintAnalysis.verbatims
                  .slice(
                    (Math.min(
                      Math.max(1, verbatimPage),
                      Math.max(1, Math.ceil(complaintAnalysis.verbatims.length / 4))
                    ) -
                      1) *
                      4,
                    Math.min(
                      Math.max(1, verbatimPage),
                      Math.max(1, Math.ceil(complaintAnalysis.verbatims.length / 4))
                    ) * 4
                  )
                  .map((v) => (
                  <div
                    key={v.ticketNo}
                    className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2.5 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono-num font-bold text-[var(--text)]">
                        {v.ticketNo} · {v.rating}★
                      </span>
                      <span className="text-[11px] font-medium text-[var(--accent)]">
                        Agent: {v.agent}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--muted)] truncate">{v.client}</div>
                    <p className="text-xs italic text-[var(--text)] leading-snug">“{v.answer}”</p>
                  </div>
                ))}
                {complaintAnalysis.verbatims.length > 4 && (
                  <PaginationBar
                    compact
                    className="mt-2"
                    page={verbatimPage}
                    totalItems={complaintAnalysis.verbatims.length}
                    pageSize={4}
                    onPageChange={setVerbatimPage}
                    itemLabel="komentar"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2x2 Analytical Bar Splits */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Low Rating Distributors */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="text-sm font-bold text-[var(--text)]">
            Distributor dengan rating rendah (≤ 2)
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Top 10 berdasarkan jumlah tiket rating ≤ 2. Angka kanan: jumlah · dari total berating.
          </p>
          <div className="mt-4 space-y-2.5">
            {lowDistributors.list.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--muted)]">Belum ada data.</div>
            ) : (
              lowDistributors.list.map((item) => (
                <div
                  key={item.label}
                  title={`${item.label}: ${item.count}`}
                  className="grid grid-cols-[minmax(0,145px)_1fr_76px] items-center gap-2.5 text-xs"
                >
                  <span className="truncate font-medium text-[var(--text)]">{item.label}</span>
                  <div className="border-l border-[var(--border)]">
                    <div
                      className="h-3 rounded-r bg-[var(--danger)]/85 transition-all"
                      style={{ width: `${(item.count / lowDistributors.max) * 100}%` }}
                    />
                  </div>
                  <span className="text-right font-mono-num text-[11px] text-[var(--muted)] whitespace-nowrap">
                    <strong className="text-[var(--text)]">{item.count}</strong> · {item.extra}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Rating Causes (Form Responses) */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="text-sm font-bold text-[var(--text)]">
            Penyebab rating rendah (Respons Form)
          </h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Tahap yang dinilai belum sesuai. Mengikuti periode bila dipilih.
          </p>
          {!lowCauses ? (
            <div className="mt-4 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] p-4 text-xs text-[var(--muted)]">
              Muat Respons Form terlebih dahulu di tab <strong>Respons Form</strong> untuk melihat
              penyebab.
            </div>
          ) : (
            <div className="mt-3 space-y-2.5">
              <div className="text-xs font-medium text-[var(--accent)]">
                {lowCauses.withR} dari {lowCauses.total} respons menyebut tahap belum sesuai
              </div>
              {lowCauses.list.length === 0 ? (
                <div className="py-6 text-center text-xs text-[var(--muted)]">Belum ada data.</div>
              ) : (
                lowCauses.list.map((item) => (
                  <div
                    key={item.label}
                    title={`${item.label}: ${item.count}`}
                    className="grid grid-cols-[minmax(0,145px)_1fr_44px] items-center gap-2.5 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--text)]">{item.label}</span>
                    <div className="border-l border-[var(--border)]">
                      <div
                        className="h-3 rounded-r bg-[var(--warning)] transition-all"
                        style={{ width: `${(item.count / lowCauses.max) * 100}%` }}
                      />
                    </div>
                    <span className="text-right font-mono-num text-[11px] font-bold text-[var(--text)]">
                      {item.count}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Tickets per Agent L1 */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="text-sm font-bold text-[var(--text)]">Jumlah tiket per Agent L1</h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Panjang batang = jumlah tiket. Angka kanan: tiket · rata-rata rating.
          </p>
          <div className="mt-4 space-y-2.5">
            {ticketsPerAgent.list.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--muted)]">Belum ada data.</div>
            ) : (
              <>
                {ticketsPerAgent.list
                  .slice(
                    (Math.min(
                      Math.max(1, ticketsPerAgentPage),
                      Math.max(1, Math.ceil(ticketsPerAgent.list.length / 10))
                    ) -
                      1) *
                      10,
                    Math.min(
                      Math.max(1, ticketsPerAgentPage),
                      Math.max(1, Math.ceil(ticketsPerAgent.list.length / 10))
                    ) * 10
                  )
                  .map((g) => (
                  <div
                    key={g.label}
                    title={`${g.label}: ${g.n.length} tiket, rata-rata ${fmtAvg(g.n)}`}
                    className="grid grid-cols-[minmax(0,145px)_1fr_72px] items-center gap-2.5 text-xs"
                  >
                    <span className="truncate font-medium text-[var(--text)]">{g.label}</span>
                    <div className="border-l border-[var(--border)]">
                      <div
                        className="h-3 rounded-r bg-[var(--accent)] transition-all"
                        style={{ width: `${(g.n.length / ticketsPerAgent.max) * 100}%` }}
                      />
                    </div>
                    <span className="text-right font-mono-num text-[11px] text-[var(--muted)] whitespace-nowrap">
                      <strong className="text-[var(--text)]">{g.n.length}</strong> · {fmtAvg(g.n)}
                    </span>
                  </div>
                ))}
                {ticketsPerAgent.list.length > 10 && (
                  <PaginationBar
                    compact
                    className="mt-3"
                    page={ticketsPerAgentPage}
                    totalItems={ticketsPerAgent.list.length}
                    pageSize={10}
                    onPageChange={setTicketsPerAgentPage}
                    itemLabel="agent"
                  />
                )}
              </>
            )}
          </div>
        </div>

        {/* Tickets per Date */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
          <h3 className="text-sm font-bold text-[var(--text)]">Jumlah tiket per tanggal</h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Berdasarkan tanggal tiket dibuat. Angka kanan: tiket · rata-rata rating.
          </p>
          <div className="mt-4 space-y-2.5">
            {ticketsPerDate.list.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--muted)]">Belum ada data.</div>
            ) : (
              <>
                {ticketsPerDate.list
                  .slice(
                    (Math.min(
                      Math.max(1, datePage),
                      Math.max(1, Math.ceil(ticketsPerDate.list.length / 10))
                    ) -
                      1) *
                      10,
                    Math.min(
                      Math.max(1, datePage),
                      Math.max(1, Math.ceil(ticketsPerDate.list.length / 10))
                    ) * 10
                  )
                  .map((g) => (
                  <div
                    key={g.label}
                    title={`${g.label}: ${g.n.length} tiket, rata-rata ${fmtAvg(g.n)}`}
                    className="grid grid-cols-[minmax(0,145px)_1fr_72px] items-center gap-2.5 text-xs"
                  >
                    <span className="truncate font-mono-num font-medium text-[var(--text)]">
                      {g.label}
                    </span>
                    <div className="border-l border-[var(--border)]">
                      <div
                        className="h-3 rounded-r bg-[var(--accent)] transition-all"
                        style={{ width: `${(g.n.length / ticketsPerDate.max) * 100}%` }}
                      />
                    </div>
                    <span className="text-right font-mono-num text-[11px] text-[var(--muted)] whitespace-nowrap">
                      <strong className="text-[var(--text)]">{g.n.length}</strong> · {fmtAvg(g.n)}
                    </span>
                  </div>
                ))}
                {ticketsPerDate.list.length > 10 && (
                  <PaginationBar
                    compact
                    className="mt-3"
                    page={datePage}
                    totalItems={ticketsPerDate.list.length}
                    pageSize={10}
                    onPageChange={setDatePage}
                    itemLabel="tanggal"
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Channel Funnel, Turnaround Speed & Root Cause Pareto (v3.0) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Funnel Konversi & Kecepatan Tindak Lanjut */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <GitMerge className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-sm font-bold text-[var(--text)]">
                  Funnel Tindak Lanjut &amp; Konversi Kanal
                </h3>
              </div>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Efektivitas saluran (WhatsApp, Reminder, Telepon, Email) dan rata-rata waktu respon.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 font-mono-num">
                <Clock className="h-3 w-3 text-[var(--accent)]" />
                Kontak ke-1:{' '}
                <strong className="text-[var(--text)]">
                  {channelFunnel.avgFirstContactHours !== null
                    ? `${channelFunnel.avgFirstContactHours} jam`
                    : '–'}
                </strong>
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 font-mono-num">
                Isi Form:{' '}
                <strong className="text-[var(--success)]">
                  {channelFunnel.avgFormResponseHours !== null
                    ? `${channelFunnel.avgFormResponseHours} jam`
                    : '–'}
                </strong>
              </span>
            </div>
          </div>

          <div className="space-y-2">
            {[
              {
                label: 'Tiket Aktif (Non Opt-Out)',
                count: channelFunnel.totalTickets,
                pct: channelFunnel.totalTickets > 0 ? 100 : 0,
                color: 'bg-slate-400',
              },
              {
                label: 'Sudah Dihubungi (WA / Telp / Email)',
                count: channelFunnel.contactedTickets,
                pct: channelFunnel.contactRatePct,
                color: 'bg-[var(--accent)]',
              },
              {
                label: 'Direspons / Isi Google Form',
                count: channelFunnel.respondedTickets,
                pct: channelFunnel.responseRatePct,
                color: 'bg-[var(--warning)]',
              },
              {
                label: 'Selesai Tuntas (Selesai)',
                count: channelFunnel.resolvedTickets,
                pct: channelFunnel.resolveRatePct,
                color: 'bg-[var(--success)]',
              },
            ].map((stage) => (
              <div
                key={stage.label}
                className="grid grid-cols-[minmax(0,185px)_1fr_80px] items-center gap-2.5 text-xs"
              >
                <span className="truncate font-medium text-[var(--text)]">{stage.label}</span>
                <div className="h-3 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                  <div
                    className={`h-full rounded-full transition-all ${stage.color}`}
                    style={{ width: `${stage.pct}%` }}
                  />
                </div>
                <span className="text-right font-mono-num text-[11px] text-[var(--text)] whitespace-nowrap">
                  <strong>{stage.count}</strong> · {stage.pct}%
                </span>
              </div>
            ))}
          </div>

          <div className="overflow-hidden rounded-lg border border-[var(--border)]">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  <th className="px-3 py-2">Kanal Tindak Lanjut</th>
                  <th className="px-3 py-2 text-right">Dihubungi</th>
                  <th className="px-3 py-2 text-right">Dibalas/Selesai</th>
                  <th className="px-3 py-2 text-right">Konversi</th>
                </tr>
              </thead>
              <tbody>
                {channelFunnel.channels.map((ch) => (
                  <tr
                    key={ch.key}
                    className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                  >
                    <td className="px-3 py-2 font-medium text-[var(--text)]">{ch.label}</td>
                    <td className="px-3 py-2 text-right font-mono-num text-[var(--muted)]">
                      {ch.contactedCount}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-num font-semibold text-[var(--text)]">
                      {ch.convertedCount}
                    </td>
                    <td className="px-3 py-2 text-right font-mono-num font-bold text-[var(--accent)]">
                      {ch.contactedCount > 0 ? `${ch.conversionRatePct}%` : '–'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Pareto Kategori Masalah Terstruktur & Action Plan */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Tags className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-sm font-bold text-[var(--text)]">
                  Pareto Kategori Masalah &amp; Action Plan
                </h3>
              </div>
              <p className="mt-1 text-xs text-[var(--muted)]">
                Distribusi akar masalah terstruktur beserta status penyelesaian Action Plan internal.
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-mono-num">
              <span className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1">
                Ditandai: <strong>{rootCausePareto.totalTagged}</strong>
              </span>
              {rootCausePareto.untaggedLowCount > 0 && (
                <span className="rounded-md bg-[var(--warning-soft)] px-2 py-1 font-semibold text-[var(--warning)]">
                  {rootCausePareto.untaggedLowCount} rating ≤ 2 belum ditag
                </span>
              )}
            </div>
          </div>

          {rootCausePareto.list.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-10 text-center text-xs text-[var(--muted)]">
              Belum ada tiket yang ditandai Root Cause terstruktur. Buka tab{' '}
              <strong>Tiket &amp; Kirim WA</strong> lalu klik <strong>+ Tag Root Cause</strong> pada
              tiket untuk mulai memetakan Pareto keluhan dan Action Plan.
            </div>
          ) : (
            <div className="space-y-3">
              {rootCausePareto.list.map((item) => {
                const maxCount = rootCausePareto.list[0]?.count || 1;
                return (
                  <div key={item.category} className="space-y-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[var(--text)]">{item.category}</span>
                      <div className="flex items-center gap-2 font-mono-num text-[11px]">
                        <span className="font-bold text-[var(--text)]">
                          {item.count} tiket ({item.pct}%)
                        </span>
                        <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                          Kumulatif {item.cumulativePct}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                      <div
                        className="h-full rounded-full bg-[var(--accent)] transition-all"
                        style={{ width: `${Math.round((item.count / maxCount) * 100)}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-num">
                      {item.openCount > 0 && (
                        <span className="text-[var(--danger)]">
                          Terbuka: {item.openCount}
                        </span>
                      )}
                      {item.inProgressCount > 0 && (
                        <span className="text-[var(--warning)]">
                          Perbaikan: {item.inProgressCount}
                        </span>
                      )}
                      {item.doneCount > 0 && (
                        <span className="text-[var(--success)]">
                          Selesai: {item.doneCount}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Heatmap Jam Rawan & Tren Naik/Turun Agent L1 */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Heatmap Jam Rawan Tiket */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 xl:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <Flame className="h-4 w-4 text-[var(--warning)]" />
                <h3 className="text-sm font-bold text-[var(--text)]">
                  Heatmap Jam Rawan Tiket (Senin–Minggu)
                </h3>
              </div>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                Distribusi volume tiket &amp; rating ≤ 2★ per hari dan slot jam operasional L1.
              </p>
            </div>
            {(heatmapData.peakCell || heatmapData.riskiestCell) && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono-num">
                {heatmapData.peakCell && (
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-[var(--text)]">
                    Puncak: <strong>{heatmapData.peakCell.dayLabel} {heatmapData.peakCell.slotLabel}</strong> ({heatmapData.peakCell.total})
                  </span>
                )}
                {heatmapData.riskiestCell && (
                  <span className="rounded-md bg-[var(--danger-soft)] px-2 py-1 font-semibold text-[var(--danger)]">
                    Rawan ≤2★: {heatmapData.riskiestCell.dayLabel} {heatmapData.riskiestCell.slotLabel} ({heatmapData.riskiestCell.lowCount})
                  </span>
                )}
              </div>
            )}
          </div>

          {heatmapData.datedCount === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-10 text-center text-xs text-[var(--muted)]">
              Belum ada tiket bertanggal &amp; jam valid pada periode aktif untuk membentuk heatmap.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[500px] border-separate border-spacing-1 text-center text-[11px]">
                <thead>
                  <tr className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                    <th className="px-2 py-1 text-left">Hari</th>
                    {heatmapData.slotLabels.map((slot) => (
                      <th key={slot} className="px-1.5 py-1 whitespace-nowrap">
                        {slot}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {heatmapData.matrix.map((rowCells, dIdx) => (
                    <tr key={heatmapData.dayLabels[dIdx]}>
                      <td className="px-2 py-1.5 text-left font-bold text-[var(--text)]">
                        {heatmapData.dayLabels[dIdx]}
                      </td>
                      {rowCells.map((cell) => {
                        const ratio = heatmapData.maxCount > 0 ? cell.total / heatmapData.maxCount : 0;
                        const isRisky = cell.lowCount > 0 && cell.lowCount >= Math.ceil(cell.total * 0.5);
                        const cellBg =
                          cell.total === 0
                            ? 'bg-[var(--surface-subtle)] text-[var(--muted)]/60'
                            : isRisky
                              ? 'bg-[var(--danger-soft)] text-[var(--danger)] border border-[var(--danger)]/35'
                              : ratio >= 0.7
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : ratio >= 0.35
                                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                  : 'bg-[var(--surface-subtle)] text-[var(--text)] border border-[var(--border)]';
                        return (
                          <td
                            key={cell.slotLabel}
                            title={
                              cell.total > 0
                                ? `${cell.dayLabel} ${cell.slotLabel}: ${cell.total} tiket · ${cell.lowCount} rating ≤ 2★${cell.avgRating !== null ? ` · Avg ${cell.avgRating}★` : ''}`
                                : `${cell.dayLabel} ${cell.slotLabel}: 0 tiket`
                            }
                            className={`rounded-md px-1.5 py-1.5 font-mono-num transition-colors ${cellBg}`}
                          >
                            <div className="font-bold leading-tight">
                              {cell.total > 0 ? cell.total : '·'}
                            </div>
                            {cell.lowCount > 0 && (
                              <div className="text-[9px] font-semibold leading-none opacity-90">
                                {cell.lowCount}★↓
                              </div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Tren Naik/Turun Skor CSAT per Agent L1 */}
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 xl:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
                <h3 className="text-sm font-bold text-[var(--text)]">
                  Tren Naik / Turun Skor CSAT per Agent L1
                </h3>
              </div>
              <p className="mt-0.5 font-mono-num text-[11px] text-[var(--muted)]">
                Pembanding: {agentTrends.baselineLabel} → {agentTrends.currentLabel}
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setAgentTrendSort('decline')}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  agentTrendSort === 'decline'
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Penurunan Terbesar
              </button>
              <button
                type="button"
                onClick={() => setAgentTrendSort('volume')}
                className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                  agentTrendSort === 'volume'
                    ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                Volume Terbanyak
              </button>
            </div>
          </div>

          {sortedAgentTrends.length === 0 ? (
            <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-10 text-center text-xs text-[var(--muted)]">
              Belum ada data agent yang cukup pada periode ini untuk membandingkan tren.
            </div>
          ) : (
            <div className="space-y-3">
              <div className="overflow-x-auto rounded-lg border border-[var(--border)]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="bg-[var(--surface-subtle)]">
                    <tr className="border-b border-[var(--border)] text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      <th className="px-3 py-2">Agent L1</th>
                      <th className="px-3 py-2 text-right">Sebelumnya</th>
                      <th className="px-3 py-2 text-right">Saat Ini</th>
                      <th className="px-3 py-2 text-right">Delta</th>
                      <th className="px-3 py-2 text-right">Arah Tren</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedAgentTrends
                      .slice(
                        (Math.min(
                          Math.max(1, agentTrendPage),
                          Math.max(1, Math.ceil(sortedAgentTrends.length / 8))
                        ) -
                          1) *
                          8,
                        Math.min(
                          Math.max(1, agentTrendPage),
                          Math.max(1, Math.ceil(sortedAgentTrends.length / 8))
                        ) * 8
                      )
                      .map((row) => (
                      <tr
                        key={row.agent}
                        className="border-b border-[var(--border)] last:border-b-0 hover:bg-[var(--surface-subtle)]"
                      >
                        <td className="px-3 py-2 font-semibold text-[var(--text)]">
                          <div>{row.agent}</div>
                          <div className="font-mono-num text-[10px] font-normal text-[var(--muted)]">
                            {row.baselineCount} → {row.currentCount} tiket
                            {row.currentLowCount > 0 ? ` · ${row.currentLowCount} rendah` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num text-[var(--muted)]">
                          {row.baselineAvg !== null ? `${row.baselineAvg.toFixed(2)}★` : '–'}
                        </td>
                        <td className="px-3 py-2 text-right font-mono-num font-bold text-[var(--text)]">
                          {row.currentAvg !== null ? `${row.currentAvg.toFixed(2)}★` : '–'}
                        </td>
                        <td
                          className={`px-3 py-2 text-right font-mono-num font-bold ${
                            row.direction === 'up'
                              ? 'text-[var(--success)]'
                              : row.direction === 'down'
                                ? 'text-[var(--danger)]'
                                : 'text-[var(--muted)]'
                          }`}
                        >
                          {row.delta !== null
                            ? `${row.delta > 0 ? '+' : ''}${row.delta.toFixed(2)}`
                            : '–'}
                        </td>
                        <td className="px-3 py-2 text-right whitespace-nowrap">
                          {row.direction === 'up' ? (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--success)]">
                              <ArrowUpRight className="h-3.5 w-3.5" />
                              Membaik
                            </span>
                          ) : row.direction === 'down' ? (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--danger)]">
                              <ArrowDownRight className="h-3.5 w-3.5" />
                              Menurun
                            </span>
                          ) : row.direction === 'flat' ? (
                            <span className="inline-flex items-center gap-0.5 text-[var(--muted)]">
                              <Minus className="h-3 w-3" />
                              Stabil
                            </span>
                          ) : (
                            <span className="text-[var(--muted)]">Data 1 sisi</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {sortedAgentTrends.length > 8 && (
                <PaginationBar
                  compact
                  page={agentTrendPage}
                  totalItems={sortedAgentTrends.length}
                  pageSize={8}
                  onPageChange={setAgentTrendPage}
                  itemLabel="agent"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {/* Month-over-Month Snapshot & Comparison */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Camera className="h-4 w-4 text-[var(--accent)]" />
              <h3 className="text-sm font-bold text-[var(--text)]">
                Snapshot &amp; Perbandingan Bulanan (Month-over-Month)
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Simpan ringkasan metrik periode aktif (seperti bulan lalu) agar tetap dapat
              dibandingkan setelah Anda mengunggah file Excel periode baru.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={snapshotLabelInput}
              onChange={(e) => setSnapshotLabelInput(e.target.value)}
              placeholder={period ? `${fmtDate(period.a)} – ${fmtDate(period.b)}` : 'Label (mis. Nov 2026)'}
              aria-label="Label snapshot periode"
              className="w-52 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => {
                const snap = buildPeriodSnapshot({
                  label: snapshotLabelInput,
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
                  slaHolidays,
                });
                onSavePeriodSnapshot(snap);
                setSnapshotLabelInput('');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap"
            >
              <Camera className="h-3.5 w-3.5" />
              Simpan Snapshot Periode Ini
            </button>
          </div>
        </div>

        {periodSnapshots.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface-subtle)] p-5 text-center text-xs text-[var(--muted)]">
            Belum ada snapshot tersimpan. Klik <strong>Simpan Snapshot Periode Ini</strong> untuk
            mengabadikan performa periode aktif sebelum beralih ke dataset bulan berikutnya.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {periodSnapshots
                .slice(
                  (Math.min(
                    Math.max(1, snapshotPage),
                    Math.max(1, Math.ceil(periodSnapshots.length / 6))
                  ) -
                    1) *
                    6,
                  Math.min(
                    Math.max(1, snapshotPage),
                    Math.max(1, Math.ceil(periodSnapshots.length / 6))
                  ) * 6
                )
                .map((snap) => (
                <div
                  key={snap.id}
                  className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="truncate text-xs font-bold text-[var(--text)]">{snap.label}</div>
                    <div className="truncate text-[11px] text-[var(--muted)]">
                      {snap.periodLabel} · {snap.sourceName}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px]">
                      <span className="font-bold text-[var(--accent)]">
                        {snap.avgRating != null ? snap.avgRating.toFixed(2) : '–'}★
                      </span>
                      <span className="text-[var(--muted)]">{snap.total} tiket</span>
                      <span className="text-[var(--success)]">{snap.donePct}% selesai</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeletePeriodSnapshot(snap.id)}
                    aria-label={`Hapus snapshot ${snap.label}`}
                    title="Hapus snapshot"
                    className="rounded-md p-1 text-[var(--muted)] hover:bg-[var(--danger-soft)] hover:text-[var(--danger)]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
            {periodSnapshots.length > 6 && (
              <PaginationBar
                compact
                page={snapshotPage}
                totalItems={periodSnapshots.length}
                pageSize={6}
                onPageChange={setSnapshotPage}
                itemLabel="snapshot"
              />
            )}

            {baselineSnap && (
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-[var(--text)]">
                    <ArrowRightLeft className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>Perbandingan Snapshot</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <label className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                      <span>Baseline A:</span>
                      <select
                        value={effectiveBaselineId}
                        onChange={(e) => setCompareBaselineId(e.target.value)}
                        aria-label="Pilih snapshot baseline A"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        {periodSnapshots.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <span className="text-[var(--muted)]">vs</span>
                    <label className="inline-flex items-center gap-1.5 text-[var(--muted)]">
                      <span>Pembanding B:</span>
                      <select
                        value={effectiveTargetId}
                        onChange={(e) => setCompareTargetId(e.target.value)}
                        aria-label="Pilih snapshot pembanding B"
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                      >
                        <option value="__current">Periode Aktif Saat Ini</option>
                        {periodSnapshots.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.label}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                  {[
                    {
                      label: 'Rata-rata CSAT',
                      aVal: baselineSnap.avgRating != null ? baselineSnap.avgRating.toFixed(2) : '–',
                      bVal: targetSnap.avgRating != null ? targetSnap.avgRating.toFixed(2) : '–',
                      delta:
                        baselineSnap.avgRating != null && targetSnap.avgRating != null
                          ? targetSnap.avgRating - baselineSnap.avgRating
                          : null,
                      digits: 2,
                      suffix: '',
                      higherIsBetter: true,
                    },
                    {
                      label: 'Rating ≤ 2 (%)',
                      aVal: baselineSnap.lowPct != null ? `${baselineSnap.lowPct.toFixed(1)}%` : '–',
                      bVal: targetSnap.lowPct != null ? `${targetSnap.lowPct.toFixed(1)}%` : '–',
                      delta:
                        baselineSnap.lowPct != null && targetSnap.lowPct != null
                          ? targetSnap.lowPct - baselineSnap.lowPct
                          : null,
                      digits: 1,
                      suffix: '%',
                      higherIsBetter: false,
                    },
                    {
                      label: 'Penyelesaian (%)',
                      aVal: `${baselineSnap.donePct}%`,
                      bVal: `${targetSnap.donePct}%`,
                      delta: targetSnap.donePct - baselineSnap.donePct,
                      digits: 0,
                      suffix: '%',
                      higherIsBetter: true,
                    },
                    {
                      label: 'Lewat SLA',
                      aVal: String(baselineSnap.slaBreachCount),
                      bVal: String(targetSnap.slaBreachCount),
                      delta: targetSnap.slaBreachCount - baselineSnap.slaBreachCount,
                      digits: 0,
                      suffix: '',
                      higherIsBetter: false,
                    },
                    {
                      label: 'Total / Isi Form',
                      aVal: `${baselineSnap.total} / ${baselineSnap.formResponseCount}`,
                      bVal: `${targetSnap.total} / ${targetSnap.formResponseCount}`,
                      delta: targetSnap.total - baselineSnap.total,
                      digits: 0,
                      suffix: ' tiket',
                      neutral: true,
                    },
                  ].map((item) => {
                    const hasDelta = item.delta !== null && !Number.isNaN(item.delta);
                    const deltaNum = item.delta ?? 0;
                    const isPositive = deltaNum > 0;
                    const isGood =
                      item.neutral || deltaNum === 0
                        ? null
                        : item.higherIsBetter
                          ? deltaNum > 0
                          : deltaNum < 0;
                    return (
                      <div
                        key={item.label}
                        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 space-y-1"
                      >
                        <div className="text-[11px] font-medium text-[var(--muted)]">
                          {item.label}
                        </div>
                        <div className="font-mono-num text-sm font-bold text-[var(--text)]">
                          {item.bVal}
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[10px]">
                          <span className="font-mono-num text-[var(--muted)]">
                            A: {item.aVal}
                          </span>
                          {hasDelta && (
                            <span
                              className={`font-mono-num font-bold ${
                                isGood === null
                                  ? 'text-[var(--muted)]'
                                  : isGood
                                    ? 'text-[var(--success)]'
                                    : 'text-[var(--danger)]'
                              }`}
                            >
                              {isPositive ? '+' : ''}
                              {deltaNum.toFixed(item.digits)}
                              {item.suffix}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {(baselineSnap.topTopics.length > 0 || targetSnap.topTopics.length > 0) && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 text-[11px]">
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                      <span className="font-bold text-[var(--muted)]">
                        Top Keluhan {baselineSnap.label}:
                      </span>{' '}
                      <span className="text-[var(--text)]">
                        {baselineSnap.topTopics.length
                          ? baselineSnap.topTopics.map((t) => `${t.topic} (${t.count})`).join(' · ')
                          : '–'}
                      </span>
                    </div>
                    <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2">
                      <span className="font-bold text-[var(--muted)]">
                        Top Keluhan {targetSnap.label}:
                      </span>{' '}
                      <span className="text-[var(--text)]">
                        {targetSnap.topTopics.length
                          ? targetSnap.topTopics.map((t) => `${t.topic} (${t.count})`).join(' · ')
                          : '–'}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
