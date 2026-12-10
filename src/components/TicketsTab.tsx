import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  ChevronDown,
  Play,
  Send,
  Mail,
  Eye,
  Clock,
  AlertTriangle,
  PhoneOff,
  CheckCircle2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  ChevronLeft,
  ChevronRight,
  Star,
  History,
  Users,
  Calendar,
  RotateCcw,
  Layers,
  X,
  BellRing,
  PhoneCall,
  Repeat,
  ClipboardList,
  Share2,
  CalendarClock,
  Award,
  Crosshair,
  UserCheck,
  UserPlus,
  ShieldAlert,
  Ban,
  FileSpreadsheet,
  CalendarOff,
  Tags,
  UserCog,
  Activity,
  Sparkles,
  Bell,
  Bookmark,
} from 'lucide-react';
import {
  ROOT_CAUSE_CATEGORIES,
  ROOT_CAUSE_INTERNAL_STATUSES,
  STATUSES,
} from '../data/defaults';
import type {
  BulkNoteMode,
  ClientContactOverride,
  FollowUpDueAlerts,
  FormResponse,
  RespColMap,
  RootCauseCategory,
  RootCauseInternalStatus,
  SavedFilterView,
  SortKey,
  TicketActivityEntry,
  TicketEscalation,
  TicketOptOut,
  TicketRootCause,
  TicketRow,
  TicketStatus,
} from '../types/csat';
import {
  ageDays,
  canEmail,
  computePicWorkload,
  emailsOf,
  findMatches,
  getContactOverrideSource,
  getDefaultFollowUpSlotIso,
  getTicketSlaInfo,
  gVal,
  nameOf,
  needFu,
  parseFollowUpDueStatus,
  phoneOf,
  ratingOf,
  statusOf,
  validPhone,
} from '../utils/csatHelpers';
import { PaginationBar } from './PaginationBar';

interface TicketsTabProps {
  rows: TicketRow[];
  filteredAndSorted: Array<{ r: TicketRow; i: number }>;
  searchInput: string;
  selectedRatings: string[];
  selectedStatuses: string[];
  selectedAgents: string[];
  selectedPic: string;
  dateFrom: string;
  dateTo: string;
  sortKey: SortKey;
  sortDir: 1 | -1;
  statuses: Record<string, TicketStatus>;
  sent: Record<string, string>;
  notes: Record<string, string>;
  via: Record<string, string>;
  phones: Record<string, string>;
  names: Record<string, string>;
  clientContacts: Record<string, ClientContactOverride>;
  assignees: Record<string, string>;
  currentActorName: string;
  teamMemberNames: string[];
  escalations: Record<string, TicketEscalation>;
  optOuts: Record<string, TicketOptOut>;
  rootCauses: Record<string, TicketRootCause>;
  followUpDue: Record<string, string>;
  dueAlerts: FollowUpDueAlerts;
  dueBannerDismissed: boolean;
  history: Record<string, TicketActivityEntry[]>;
  resp: FormResponse[];
  respMap: RespColMap;
  truncateCase: boolean;
  maxCaseLen: number;
  fuDaysThreshold: number;
  slaHoursThreshold: number;
  slaRating1Hours: number;
  slaWorkingHoursOnly: boolean;
  slaHolidays: string[];
  pageSize: number;
  onChangeSearch: (v: string) => void;
  onChangeRatings: (v: string[]) => void;
  onChangeStatuses: (v: string[]) => void;
  onChangeAgents: (v: string[]) => void;
  onChangePicFilter: (v: string) => void;
  onChangeDateFrom: (v: string) => void;
  onChangeDateTo: (v: string) => void;
  onClearAllFilters: () => void;
  onChangeSort: (key: SortKey, dir: 1 | -1) => void;
  onChangeTruncate: (v: boolean) => void;
  onChangeMaxCaseLen: (v: number) => void;
  onChangeFuDays: (v: number) => void;
  onChangeSlaHours: (v: number) => void;
  onChangeSlaRating1Hours: (v: number) => void;
  onChangeSlaWorkingHoursOnly: (v: boolean) => void;
  onChangePageSize: (v: number) => void;
  onChangeLocalActorName: (name: string) => void;
  onChangeStatus: (row: TicketRow, status: TicketStatus) => void;
  onChangeNote: (row: TicketRow, note: string) => void;
  onChangeFollowUpDue: (row: TicketRow, dueAt: string) => void;
  onCommitNoteHistory: (row: TicketRow, prevNote: string, nextNote: string) => void;
  onBulkChangeStatus: (rowsToUpdate: TicketRow[], status: TicketStatus) => void;
  onBulkAddNote: (rowsToUpdate: TicketRow[], noteText: string, mode: BulkNoteMode) => void;
  onBulkSetRootCause: (
    rowsToUpdate: TicketRow[],
    payload: {
      category: RootCauseCategory;
      internalStatus: RootCauseInternalStatus;
      actionPlan: string;
    }
  ) => void;
  onBulkSetFollowUpDue: (rowsToUpdate: TicketRow[], dueAt: string) => void;
  onAssignTickets: (rowsToUpdate: TicketRow[], assigneeName: string) => void;
  onOpenEscalation: (row: TicketRow) => void;
  onToggleOptOut: (rowsToUpdate: TicketRow[], enable: boolean, reason?: string) => void;
  onOpenRootCause: (row: TicketRow) => void;
  onOpenHistory: (row: TicketRow) => void;
  onCallDistributor: (idx: number) => void;
  onSendWA: (idx: number) => void;
  onSendReminderWA: (idx: number) => void;
  onSendFollowupWA: (idx: number) => void;
  onOpenPreview: (idx: number) => void;
  onSendEmail: (idx: number) => void;
  onStartQueue: (indices: number[]) => void;
  onStartFollowupQueue: (indices: number[]) => void;
  onOpenRespDetail: (item: FormResponse) => void;
  onOpenFormModal: (row: TicketRow) => void;
  onOpenRepeatCase: (clientCode: string, clientName: string, list: TicketRow[]) => void;
  onOpenDailyDigest: () => void;
  onExportAuditLog: () => void;
  onOpenAutoDistribute: () => void;
  onOpenDistributorHealth: () => void;
  onOpenSlaHolidays: () => void;
  onOpenFollowUpAgenda: () => void;
  onDismissDueBanner: () => void;
  onFocusAgentTasks: (agent: string) => void;
  onFocusPicTasks: (pic: string) => void;
  browserNotifEnabled: boolean;
  onToggleBrowserNotif: () => void;
  onOpenEscalationMonitor: () => void;
  onAutoTagRootCauses: (rowsToTag: TicketRow[]) => void;
  onExportScorecard: () => void;
  savedViews: SavedFilterView[];
  onSaveFilterView: (name: string) => void;
  onDeleteFilterView: (id: string) => void;
  onApplyFilterView: (view: SavedFilterView) => void;
}

export const TicketsTab: React.FC<TicketsTabProps> = ({
  rows,
  filteredAndSorted,
  searchInput,
  selectedRatings,
  selectedStatuses,
  selectedAgents,
  selectedPic,
  dateFrom,
  dateTo,
  sortKey,
  sortDir,
  statuses,
  sent,
  notes,
  via,
  phones,
  names,
  clientContacts,
  assignees,
  currentActorName,
  teamMemberNames,
  escalations,
  optOuts,
  rootCauses,
  followUpDue,
  dueAlerts,
  dueBannerDismissed,
  history,
  resp,
  respMap,
  truncateCase,
  maxCaseLen,
  fuDaysThreshold,
  slaHoursThreshold,
  slaRating1Hours,
  slaWorkingHoursOnly,
  slaHolidays,
  pageSize,
  onChangeSearch,
  onChangeRatings,
  onChangeStatuses,
  onChangeAgents,
  onChangePicFilter,
  onChangeDateFrom,
  onChangeDateTo,
  onClearAllFilters,
  onChangeSort,
  onChangeTruncate,
  onChangeMaxCaseLen,
  onChangeFuDays,
  onChangeSlaHours,
  onChangeSlaRating1Hours,
  onChangeSlaWorkingHoursOnly,
  onChangePageSize,
  onChangeLocalActorName,
  onChangeStatus,
  onChangeNote,
  onChangeFollowUpDue,
  onCommitNoteHistory,
  onBulkChangeStatus,
  onBulkAddNote,
  onBulkSetRootCause,
  onBulkSetFollowUpDue,
  onAssignTickets,
  onOpenEscalation,
  onToggleOptOut,
  onOpenRootCause,
  onOpenHistory,
  onCallDistributor,
  onSendWA,
  onSendReminderWA,
  onSendFollowupWA,
  onOpenPreview,
  onSendEmail,
  onStartQueue,
  onStartFollowupQueue,
  onOpenRespDetail,
  onOpenFormModal,
  onOpenRepeatCase,
  onOpenDailyDigest,
  onExportAuditLog,
  onOpenAutoDistribute,
  onOpenDistributorHealth,
  onOpenSlaHolidays,
  onOpenFollowUpAgenda,
  onDismissDueBanner,
  onFocusAgentTasks,
  onFocusPicTasks,
  browserNotifEnabled,
  onToggleBrowserNotif,
  onOpenEscalationMonitor,
  onAutoTagRootCauses,
  onExportScorecard,
  savedViews,
  onSaveFilterView,
  onDeleteFilterView,
  onApplyFilterView,
}) => {
  const [ratingPopOpen, setRatingPopOpen] = useState(false);
  const [statusPopOpen, setStatusPopOpen] = useState(false);
  const [agentPopOpen, setAgentPopOpen] = useState(false);
  const [showScorecard, setShowScorecard] = useState(false);
  const [scorecardTab, setScorecardTab] = useState<'agent' | 'pic'>('agent');
  const [scorecardAgentPage, setScorecardAgentPage] = useState(1);
  const [scorecardPicPage, setScorecardPicPage] = useState(1);
  const [editingScheduleTicketNo, setEditingScheduleTicketNo] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  // Multi-select & bulk actions state
  const [selectedTicketNos, setSelectedTicketNos] = useState<string[]>([]);
  const [bulkStatusTarget, setBulkStatusTarget] = useState<TicketStatus>('Dibalas');
  const [bulkPanel, setBulkPanel] = useState<'none' | 'note' | 'rootCause' | 'schedule'>('none');
  const [bulkNoteText, setBulkNoteText] = useState('');
  const [bulkNoteMode, setBulkNoteMode] = useState<BulkNoteMode>('append');
  const [bulkRcCategory, setBulkRcCategory] = useState<RootCauseCategory>('Respon Lambat');
  const [bulkRcStatus, setBulkRcStatus] = useState<RootCauseInternalStatus>('Terbuka');
  const [bulkRcPlan, setBulkRcPlan] = useState('');
  const [bulkScheduleDue, setBulkScheduleDue] = useState<string>(() =>
    getDefaultFollowUpSlotIso(1, 9, 0)
  );
  const [bulkAssigneeInput, setBulkAssigneeInput] = useState<string>(() => currentActorName || '');
  const [editingActor, setEditingActor] = useState(false);
  const [actorDraft, setActorDraft] = useState(currentActorName);
  const [savingViewOpen, setSavingViewOpen] = useState(false);
  const [viewNameDraft, setViewNameDraft] = useState('');

  useEffect(() => {
    setActorDraft(currentActorName);
  }, [currentActorName]);

  const ratingRef = useRef<HTMLDivElement | null>(null);
  const statusRef = useRef<HTMLDivElement | null>(null);
  const agentRef = useRef<HTMLDivElement | null>(null);
  const tableWrapRef = useRef<HTMLDivElement | null>(null);
  const focusedNoteRef = useRef<Record<string, string>>({});

  useEffect(() => {
    setPage(1);
  }, [
    searchInput,
    selectedRatings,
    selectedStatuses,
    selectedAgents,
    selectedPic,
    dateFrom,
    dateTo,
    sortKey,
    sortDir,
  ]);

  useEffect(() => {
    const validKeys = new Set(rows.map((r) => r['Ticket No']));
    setSelectedTicketNos((prev) => {
      const next = prev.filter((k) => validKeys.has(k));
      return next.length === prev.length ? prev : next;
    });
  }, [rows]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ratingPopOpen && ratingRef.current && !ratingRef.current.contains(e.target as Node)) {
        setRatingPopOpen(false);
      }
      if (statusPopOpen && statusRef.current && !statusRef.current.contains(e.target as Node)) {
        setStatusPopOpen(false);
      }
      if (agentPopOpen && agentRef.current && !agentRef.current.contains(e.target as Node)) {
        setAgentPopOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setRatingPopOpen(false);
        setStatusPopOpen(false);
        setAgentPopOpen(false);
      }
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [ratingPopOpen, statusPopOpen, agentPopOpen]);

  const phoneCounts = useMemo(() => {
    const m = new Map<string, number>();
    rows.forEach((r) => {
      const p = phoneOf(r, phones, clientContacts);
      if (p) m.set(p, (m.get(p) || 0) + 1);
    });
    return m;
  }, [rows, phones, clientContacts]);

  const clientTicketMap = useMemo(() => {
    const map = new Map<string, TicketRow[]>();
    rows.forEach((r) => {
      const code = String(r['Client Code'] || '').trim().toUpperCase();
      if (!code) return;
      const arr = map.get(code) || [];
      arr.push(r);
      map.set(code, arr);
    });
    return map;
  }, [rows]);

  const queueIndices = useMemo(
    () =>
      filteredAndSorted
        .filter(
          ({ r }) =>
            !optOuts[r['Ticket No']] &&
            statusOf(r, statuses, sent) === 'Belum' &&
            validPhone(phoneOf(r, phones, clientContacts))
        )
        .map((x) => x.i),
    [filteredAndSorted, statuses, sent, phones, clientContacts, optOuts]
  );

  const fuQueueIndices = useMemo(
    () =>
      filteredAndSorted
        .filter(
          ({ r }) =>
            !optOuts[r['Ticket No']] &&
            needFu(r, statuses, sent, fuDaysThreshold, optOuts) &&
            validPhone(phoneOf(r, phones, clientContacts))
        )
        .map((x) => x.i),
    [filteredAndSorted, statuses, sent, fuDaysThreshold, phones, clientContacts, optOuts]
  );

  const uniqueAgents = useMemo(() => {
    const set = new Set<string>();
    rows.forEach((r) => {
      set.add(String(r['Resolver'] || '').trim() || '(kosong)');
    });
    return [...set].sort((a, b) => a.localeCompare(b, 'id'));
  }, [rows]);

  const picSuggestions = useMemo(() => {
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

  const selectedSet = useMemo(() => new Set(selectedTicketNos), [selectedTicketNos]);

  const selectedRowEntries = useMemo(
    () =>
      rows
        .map((r, i) => ({ r, i }))
        .filter(({ r }) => selectedSet.has(r['Ticket No'])),
    [rows, selectedSet]
  );

  const selectedSendableIndices = useMemo(
    () =>
      selectedRowEntries
        .filter(
          ({ r }) => !optOuts[r['Ticket No']] && validPhone(phoneOf(r, phones, clientContacts))
        )
        .map((x) => x.i),
    [selectedRowEntries, phones, clientContacts, optOuts]
  );

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredAndSorted.slice((safePage - 1) * pageSize, safePage * pageSize);

  const allPageSelected =
    pageItems.length > 0 && pageItems.every(({ r }) => selectedSet.has(r['Ticket No']));
  const somePageSelected =
    pageItems.some(({ r }) => selectedSet.has(r['Ticket No'])) && !allPageSelected;

  const kpis = useMemo(() => {
    const ratings = rows.map(ratingOf).filter((n): n is number => n !== null);
    const avg = ratings.length
      ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2)
      : '–';
    const low = ratings.filter((n) => n <= 2).length;
    const nNew = rows.filter((r) => statusOf(r, statuses, sent) === 'Belum').length;
    const nSent = rows.length - nNew;
    const nDone = rows.filter((r) => statusOf(r, statuses, sent) === 'Selesai').length;
    const nFu = rows.filter((r) => needFu(r, statuses, sent, fuDaysThreshold, optOuts)).length;
    const nSla = rows.filter(
      (r) =>
        !optOuts[r['Ticket No']] &&
        getTicketSlaInfo(
          r,
          statuses,
          sent,
          slaHoursThreshold,
          slaWorkingHoursOnly,
          slaHolidays,
          slaRating1Hours
        ).breached
    ).length;
    const nDueToday = rows.filter((r) => {
      if (optOuts[r['Ticket No']]) return false;
      const st = statusOf(r, statuses, sent);
      return (
        st !== 'Selesai' &&
        Boolean(parseFollowUpDueStatus(followUpDue[r['Ticket No']])?.isDueOrOverdue)
      );
    }).length;
    const nBadPh = rows.filter((r) => !validPhone(phoneOf(r, phones, clientContacts))).length;
    const actorLower = currentActorName.trim().toLowerCase();
    const nMine = actorLower
      ? rows.filter(
          (r) => (assignees[r['Ticket No']] || '').trim().toLowerCase() === actorLower
        ).length
      : 0;
    const nEscalated = rows.filter((r) => {
      const esc = escalations[r['Ticket No']];
      return Boolean(esc) && !esc.resolved;
    }).length;
    const nOptOut = rows.filter((r) => Boolean(optOuts[r['Ticket No']])).length;
    return {
      total: rows.length,
      avg,
      low,
      nSent,
      nNew,
      nDone,
      nFu,
      nSla,
      nDueToday,
      nBadPh,
      nMine,
      nEscalated,
      nOptOut,
    };
  }, [
    rows,
    statuses,
    sent,
    fuDaysThreshold,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly,
    slaHolidays,
    followUpDue,
    phones,
    clientContacts,
    optOuts,
    assignees,
    currentActorName,
    escalations,
  ]);

  const scheduledAgendaCount = useMemo(
    () =>
      rows.filter(
        (r) =>
          !optOuts[r['Ticket No']] &&
          statusOf(r, statuses, sent) !== 'Selesai' &&
          Boolean(followUpDue[r['Ticket No']]?.trim())
      ).length,
    [rows, optOuts, statuses, sent, followUpDue]
  );

  const agentScorecard = useMemo(() => {
    const map = new Map<
      string,
      {
        agent: string;
        total: number;
        low: number;
        pending: number;
        resolved: number;
        slaBreach: number;
        dueToday: number;
      }
    >();
    rows.forEach((r) => {
      const agent = String(r['Resolver'] || '').trim() || '(kosong)';
      const st = statusOf(r, statuses, sent);
      const n = ratingOf(r);
      const k = r['Ticket No'];
      const cur = map.get(agent) || {
        agent,
        total: 0,
        low: 0,
        pending: 0,
        resolved: 0,
        slaBreach: 0,
        dueToday: 0,
      };
      cur.total += 1;
      if (n !== null && n <= 2) cur.low += 1;
      if (st === 'Belum' || st === 'Dikirim') cur.pending += 1;
      if (st === 'Dibalas' || st === 'Selesai') cur.resolved += 1;
      if (
        !optOuts[k] &&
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
        cur.slaBreach += 1;
      }
      if (!optOuts[k] && st !== 'Selesai' && parseFollowUpDueStatus(followUpDue[k])?.isDueOrOverdue) {
        cur.dueToday += 1;
      }
      map.set(agent, cur);
    });
    return [...map.values()].sort(
      (a, b) => b.pending - a.pending || b.slaBreach - a.slaBreach || b.total - a.total
    );
  }, [
    rows,
    statuses,
    sent,
    optOuts,
    slaHoursThreshold,
    slaRating1Hours,
    slaWorkingHoursOnly,
    slaHolidays,
    followUpDue,
  ]);

  const picWorkload = useMemo(
    () =>
      computePicWorkload({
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
      }),
    [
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
    ]
  );

  const untaggedLowForAutoTag = useMemo(
    () =>
      rows.filter((r) => {
        const n = ratingOf(r);
        return n !== null && n <= 3 && !rootCauses[r['Ticket No']]?.category;
      }),
    [rows, rootCauses]
  );

  const toggleSort = (k: SortKey) => {
    if (sortKey === k) {
      if (sortDir === 1) onChangeSort(k, -1);
      else onChangeSort('', 1);
    } else {
      onChangeSort(k, 1);
    }
    setPage(1);
  };

  const renderSortIcon = (k: SortKey) => {
    if (sortKey !== k) return <ArrowUpDown className="h-3 w-3 opacity-35" />;
    return sortDir === 1 ? (
      <ArrowUp className="h-3 w-3 text-[var(--accent)]" />
    ) : (
      <ArrowDown className="h-3 w-3 text-[var(--accent)]" />
    );
  };

  const ratingLabel =
    selectedRatings.length === 0
      ? 'Semua rating'
      : selectedRatings.slice().sort().join(',') === '1,2'
        ? 'Rating ≤ 2'
        : `Rating ${selectedRatings.slice().sort().join(', ')}`;

  const statusNameMap: Record<string, string> = {
    __fu: 'Follow-up',
    __ph: 'Nomor bermasalah',
    __sla: 'Lewat SLA',
    __due_today: 'Jatuh Tempo Hari Ini',
    __mine: 'Tiket Saya',
    __unassigned: 'Belum Diklaim',
    __escalated: 'Dieskalasi L2',
    __optout: 'Opt-Out',
    __no_root_cause: 'Belum Tag Root Cause',
  };
  const statusLabel =
    selectedStatuses.length === 0
      ? 'Semua status'
      : selectedStatuses.length > 2
        ? `${selectedStatuses.length} status dipilih`
        : selectedStatuses.map((s) => statusNameMap[s] || s).join(', ');

  const agentLabel =
    selectedAgents.length === 0
      ? 'Semua Agent L1'
      : selectedAgents.length === 1
        ? selectedAgents[0]
        : `${selectedAgents.length} agent dipilih`;

  const hasAnyFilter =
    searchInput.trim().length > 0 ||
    selectedRatings.length > 0 ||
    selectedStatuses.length > 0 ||
    selectedAgents.length > 0 ||
    Boolean(selectedPic) ||
    Boolean(dateFrom) ||
    Boolean(dateTo);

  const isLowPendingPreset =
    selectedRatings.slice().sort().join(',') === '1,2' &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === 'Belum';
  const isFuPreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__fu';
  const isPhPreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__ph';
  const isSlaPreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__sla';
  const isDueTodayPreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__due_today';
  const isMinePreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__mine';
  const isUnassignedPreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__unassigned';
  const isEscalatedPreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__escalated';
  const isOptOutPreset =
    selectedRatings.length === 0 &&
    selectedStatuses.length === 1 &&
    selectedStatuses[0] === '__optout';

  const pageNums = useMemo(() => {
    const nums: number[] = [];
    for (let p = 1; p <= totalPages; p++) {
      if (p === 1 || p === totalPages || Math.abs(p - safePage) <= 1) nums.push(p);
    }
    return nums;
  }, [totalPages, safePage]);

  const goPage = (p: number) => {
    setPage(p);
    tableWrapRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  const toggleTicketSelection = (ticketNo: string) => {
    setSelectedTicketNos((prev) =>
      prev.includes(ticketNo) ? prev.filter((x) => x !== ticketNo) : [...prev, ticketNo]
    );
  };

  const togglePageSelection = () => {
    const pageKeys = pageItems.map(({ r }) => r['Ticket No']);
    if (allPageSelected) {
      const pageSet = new Set(pageKeys);
      setSelectedTicketNos((prev) => prev.filter((k) => !pageSet.has(k)));
    } else {
      setSelectedTicketNos((prev) => [...new Set([...prev, ...pageKeys])]);
    }
  };

  const selectAllFiltered = () => {
    setSelectedTicketNos(filteredAndSorted.map(({ r }) => r['Ticket No']));
  };

  return (
    <div className="space-y-4">
      {/* Real-time Follow-up Due Alert Banner */}
      {dueAlerts.totalCount > 0 && !dueBannerDismissed && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--warning)]/50 bg-[var(--warning-soft)] px-4 py-3 text-xs">
          <div className="flex items-start gap-2.5 min-w-0">
            <BellRing className="mt-0.5 h-4 w-4 shrink-0 text-[var(--warning)]" />
            <div className="min-w-0 space-y-1">
              <div className="font-bold text-[var(--text)]">
                Pengingat Follow-up Terjadwal:{' '}
                <span className="font-mono-num text-[var(--danger)]">
                  {dueAlerts.overdue.length} terlewat
                </span>{' '}
                ·{' '}
                <span className="font-mono-num text-[var(--warning)]">
                  {dueAlerts.dueToday.length} jatuh tempo hari ini
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
                {dueAlerts.allDue.slice(0, 3).map((item) => (
                  <span key={item.ticketNo} className="font-mono-num">
                    <strong className="text-[var(--text)]">{item.ticketNo}</strong> (Ka {item.reqName}{' '}
                    · {item.dueLabel})
                  </span>
                ))}
                {dueAlerts.totalCount > 3 && (
                  <span>+{dueAlerts.totalCount - 3} jadwal lainnya</span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenFollowUpAgenda}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--warning)]/60 bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <CalendarClock className="h-3.5 w-3.5 text-[var(--warning)]" />
              Agenda FU ({scheduledAgendaCount})
            </button>
            <button
              type="button"
              onClick={() => {
                onChangeRatings([]);
                onChangeStatuses(['__due_today']);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--warning)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90 whitespace-nowrap"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Filter Jatuh Tempo ({dueAlerts.totalCount})
            </button>
            <button
              type="button"
              onClick={onDismissDueBanner}
              aria-label="Sembunyikan pengingat jatuh tempo"
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--muted)] hover:text-[var(--text)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5 lg:grid-cols-5">
        {[
          { label: 'Total tiket', val: kpis.total, accent: 'text-[var(--text)]' },
          { label: 'Rata-rata CSAT', val: kpis.avg, accent: 'text-[var(--accent)]' },
          {
            label: 'Rating ≤ 2',
            val: kpis.low,
            accent: kpis.low > 0 ? 'text-[var(--danger)]' : 'text-[var(--text)]',
          },
          { label: 'Sudah dikirim', val: kpis.nSent, accent: 'text-[var(--success)]' },
          {
            label: 'Belum dikirim',
            val: kpis.nNew,
            accent: kpis.nNew > 0 ? 'text-[var(--warning)]' : 'text-[var(--text)]',
          },
          { label: 'Selesai', val: kpis.nDone, accent: 'text-[var(--success)]' },
          {
            label: 'Perlu follow-up',
            val: kpis.nFu,
            accent: kpis.nFu > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]',
          },
          {
            label: `Lewat SLA (R1>${slaRating1Hours}j · R2>${slaHoursThreshold}j${slaWorkingHoursOnly ? ' kerja' : ''})`,
            val: kpis.nSla,
            accent: kpis.nSla > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]',
          },
          {
            label: 'Jatuh tempo FU',
            val: kpis.nDueToday,
            accent: kpis.nDueToday > 0 ? 'text-[var(--warning)]' : 'text-[var(--muted)]',
          },
          {
            label: 'Nomor bermasalah',
            val: kpis.nBadPh,
            accent: kpis.nBadPh > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]',
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-3 transition-colors hover:border-[var(--accent)]/40"
          >
            <div className={`font-mono-num text-2xl font-bold leading-tight ${card.accent}`}>
              {card.val}
            </div>
            <div className="mt-1 text-[11px] font-medium text-[var(--muted)]">{card.label}</div>
          </div>
        ))}
      </div>

      {/* Collapsible Agent L1 Scorecard & PIC Follow-up Leaderboard */}
      {(agentScorecard.length > 0 || picWorkload.pics.length > 0) && (
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowScorecard((o) => !o)}
            aria-expanded={showScorecard}
            className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[var(--surface-subtle)]"
          >
            <div className="flex flex-wrap items-center gap-2">
              <Award className="h-4 w-4 text-[var(--accent)] shrink-0" />
              <span className="text-xs font-bold text-[var(--text)]">
                Scorecard Agent L1 ({agentScorecard.length}) &amp; Leaderboard PIC (
                {picWorkload.pics.length})
              </span>
              <span className="hidden sm:inline text-[11px] text-[var(--muted)]">
                · Ringkasan beban tiket, SLA berjenjang &amp; progres tindak lanjut tim
              </span>
            </div>
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)]">
              {showScorecard ? 'Tutup Scorecard' : 'Buka Scorecard'}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${showScorecard ? 'rotate-180' : ''}`}
              />
            </span>
          </button>

          {showScorecard && (
            <div className="border-t border-[var(--border)]">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2">
                <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setScorecardTab('agent')}
                    className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                      scorecardTab === 'agent'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    Scorecard Agent L1 ({agentScorecard.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setScorecardTab('pic')}
                    className={`rounded-md px-2.5 py-1 transition-colors whitespace-nowrap ${
                      scorecardTab === 'pic'
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'text-[var(--muted)] hover:text-[var(--text)]'
                    }`}
                  >
                    Leaderboard &amp; Beban PIC ({picWorkload.pics.length})
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {scorecardTab === 'pic' && picWorkload.unassignedPending > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedPic === '__unassigned') {
                          onChangePicFilter('');
                        } else {
                          onFocusPicTasks('__unassigned');
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap ${
                        selectedPic === '__unassigned'
                          ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--warning)]/50 bg-[var(--warning-soft)] text-[var(--warning)] hover:border-[var(--warning)]'
                      }`}
                    >
                      Belum Diklaim: <span className="font-mono-num">{picWorkload.unassignedPending}</span>{' '}
                      antrean ({picWorkload.unassignedSlaBreach} SLA)
                    </button>
                  )}
                  {scorecardTab === 'pic' && (
                    <button
                      type="button"
                      onClick={onOpenAutoDistribute}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                    >
                      <UserCog className="h-3 w-3" />
                      Bagi Tugas PIC
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onExportScorecard}
                    title="Unduh file Excel berisi Scorecard Agent L1 & Leaderboard Beban PIC"
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                  >
                    <FileSpreadsheet className="h-3 w-3" />
                    Export Scorecard (.xlsx)
                  </button>
                </div>
              </div>

              {scorecardTab === 'agent' ? (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        <th className="px-4 py-2">Agent L1</th>
                        <th className="px-3 py-2 text-right">Total</th>
                        <th className="px-3 py-2 text-right">Rating ≤ 2</th>
                        <th className="px-3 py-2 text-right">Belum/Dikirim</th>
                        <th className="px-3 py-2 text-right">Selesai/Dibalas</th>
                        <th className="px-3 py-2 text-right">Lewat SLA</th>
                        <th className="px-3 py-2 text-right">Jatuh Tempo</th>
                        <th className="px-4 py-2 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {agentScorecard
                        .slice(
                          (Math.min(
                            Math.max(1, scorecardAgentPage),
                            Math.max(1, Math.ceil(agentScorecard.length / 8))
                          ) -
                            1) *
                            8,
                          Math.min(
                            Math.max(1, scorecardAgentPage),
                            Math.max(1, Math.ceil(agentScorecard.length / 8))
                          ) * 8
                        )
                        .map((ag) => {
                        const resolvedPct =
                          ag.total > 0 ? Math.round((ag.resolved / ag.total) * 100) : 0;
                        const isFocused =
                          selectedAgents.length === 1 &&
                          selectedAgents[0] === ag.agent &&
                          selectedStatuses.slice().sort().join(',') === 'Belum,Dikirim';
                        return (
                          <tr
                            key={ag.agent}
                            className={`border-b border-[var(--border)] last:border-b-0 ${
                              isFocused
                                ? 'bg-[var(--accent-soft)]/35'
                                : 'hover:bg-[var(--surface-subtle)]'
                            }`}
                          >
                            <td className="px-4 py-2 font-semibold text-[var(--text)]">{ag.agent}</td>
                            <td className="px-3 py-2 text-right font-mono-num text-[var(--text)]">
                              {ag.total}
                            </td>
                            <td
                              className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                ag.low > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]'
                              }`}
                            >
                              {ag.low}
                            </td>
                            <td
                              className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                ag.pending > 0 ? 'text-[var(--warning)]' : 'text-[var(--muted)]'
                              }`}
                            >
                              {ag.pending}
                            </td>
                            <td className="px-3 py-2 text-right font-mono-num">
                              <span className="font-semibold text-[var(--success)]">
                                {resolvedPct}%
                              </span>{' '}
                              <span className="text-[var(--muted)]">({ag.resolved})</span>
                            </td>
                            <td
                              className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                ag.slaBreach > 0 ? 'text-[var(--danger)]' : 'text-[var(--muted)]'
                              }`}
                            >
                              {ag.slaBreach}
                            </td>
                            <td
                              className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                ag.dueToday > 0 ? 'text-[var(--warning)]' : 'text-[var(--muted)]'
                              }`}
                            >
                              {ag.dueToday}
                            </td>
                            <td className="px-4 py-2 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isFocused) {
                                    onClearAllFilters();
                                  } else {
                                    onFocusAgentTasks(ag.agent);
                                  }
                                }}
                                className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                  isFocused
                                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                                }`}
                              >
                                <Crosshair className="h-3 w-3" />
                                {isFocused ? 'Reset Fokus' : 'Fokus Tugas'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                  {agentScorecard.length > 8 && (
                    <PaginationBar
                      compact
                      className="px-4 py-2.5"
                      page={scorecardAgentPage}
                      totalItems={agentScorecard.length}
                      pageSize={8}
                      onPageChange={setScorecardAgentPage}
                      itemLabel="agent"
                    />
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  {picWorkload.pics.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-[var(--muted)]">
                      Belum ada tiket yang diklaim ke PIC. Klik <strong>Ambil</strong> di baris
                      tiket atau gunakan <strong>Bagi Tugas PIC</strong>.
                    </div>
                  ) : (
                    <table className="w-full min-w-[760px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                          <th className="px-4 py-2">PIC Follow-up</th>
                          <th className="px-3 py-2 text-right">Total</th>
                          <th className="px-3 py-2 text-right">Antrean Aktif</th>
                          <th className="px-3 py-2 text-right">Tuntas</th>
                          <th className="px-3 py-2 text-right">Rating ≤ 2</th>
                          <th className="px-3 py-2 text-right">Lewat SLA</th>
                          <th className="px-3 py-2 text-right">FU Terlewat</th>
                          <th className="px-3 py-2 text-right">L2 Aktif</th>
                          <th className="px-4 py-2 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody>
                        {picWorkload.pics
                          .slice(
                            (Math.min(
                              Math.max(1, scorecardPicPage),
                              Math.max(1, Math.ceil(picWorkload.pics.length / 8))
                            ) -
                              1) *
                              8,
                            Math.min(
                              Math.max(1, scorecardPicPage),
                              Math.max(1, Math.ceil(picWorkload.pics.length / 8))
                            ) * 8
                          )
                          .map((p) => {
                          const isPicFocused = selectedPic === p.pic;
                          return (
                            <tr
                              key={p.pic}
                              className={`border-b border-[var(--border)] last:border-b-0 ${
                                isPicFocused
                                  ? 'bg-[var(--accent-soft)]/35'
                                  : 'hover:bg-[var(--surface-subtle)]'
                              }`}
                            >
                              <td className="px-4 py-2 font-semibold text-[var(--text)]">
                                {p.pic}
                                {p.pic.toLowerCase() === currentActorName.trim().toLowerCase() && (
                                  <span className="ml-1.5 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                                    Saya
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2 text-right font-mono-num text-[var(--text)]">
                                {p.total}
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                  p.pendingCount > 0 ? 'text-[var(--warning)]' : 'text-[var(--muted)]'
                                }`}
                              >
                                {p.pendingCount}
                              </td>
                              <td className="px-3 py-2 text-right font-mono-num">
                                <span className="font-semibold text-[var(--success)]">
                                  {p.completionPct}%
                                </span>{' '}
                                <span className="text-[var(--muted)]">({p.doneCount})</span>
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                  p.lowRatingCount > 0
                                    ? 'text-[var(--danger)]'
                                    : 'text-[var(--muted)]'
                                }`}
                              >
                                {p.lowRatingCount}
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                  p.slaBreachCount > 0
                                    ? 'text-[var(--danger)]'
                                    : 'text-[var(--muted)]'
                                }`}
                              >
                                {p.slaBreachCount}
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                  p.overdueFollowUpCount > 0
                                    ? 'text-[var(--danger)]'
                                    : 'text-[var(--muted)]'
                                }`}
                              >
                                {p.overdueFollowUpCount}
                              </td>
                              <td
                                className={`px-3 py-2 text-right font-mono-num font-semibold ${
                                  p.activeEscalationCount > 0
                                    ? 'text-[var(--warning)]'
                                    : 'text-[var(--muted)]'
                                }`}
                              >
                                {p.activeEscalationCount}
                              </td>
                              <td className="px-4 py-2 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isPicFocused) {
                                      onClearAllFilters();
                                    } else {
                                      onFocusPicTasks(p.pic);
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                                    isPicFocused
                                      ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                                      : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                                  }`}
                                >
                                  <Crosshair className="h-3 w-3" />
                                  {isPicFocused ? 'Reset Fokus' : 'Fokus Antrean PIC'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  )}
                  {picWorkload.pics.length > 8 && (
                    <PaginationBar
                      compact
                      className="px-4 py-2.5"
                      page={scorecardPicPage}
                      totalItems={picWorkload.pics.length}
                      pageSize={8}
                      onPageChange={setScorecardPicPage}
                      itemLabel="PIC"
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filter & Controls Toolbar */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3">
        {/* Quick Filter Presets */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            Preset cepat:
          </span>
          <button
            type="button"
            onClick={() => {
              if (isLowPendingPreset) {
                onChangeRatings([]);
                onChangeStatuses([]);
              } else {
                onChangeRatings(['1', '2']);
                onChangeStatuses(['Belum']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isLowPendingPreset
                ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--danger)]/60 hover:text-[var(--danger)]'
            }`}
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            Prioritas Rating ≤ 2 (Belum)
          </button>
          <button
            type="button"
            onClick={() => {
              if (isFuPreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__fu']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isFuPreset
                ? 'border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--warning)]/60 hover:text-[var(--warning)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Siap Follow-up
          </button>
          <button
            type="button"
            onClick={() => {
              if (isPhPreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__ph']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isPhPreset
                ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]'
            }`}
          >
            <PhoneOff className="h-3.5 w-3.5" />
            Perlu Cek Nomor
          </button>
          <button
            type="button"
            onClick={() => {
              if (isSlaPreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__sla']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isSlaPreset
                ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--danger)]/60 hover:text-[var(--danger)]'
            }`}
          >
            <Clock className="h-3.5 w-3.5" />
            Lewat SLA (&gt; {slaHoursThreshold}j)
          </button>
          <button
            type="button"
            onClick={() => {
              if (isDueTodayPreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__due_today']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isDueTodayPreset
                ? 'border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--warning)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--warning)]/60 hover:text-[var(--warning)]'
            }`}
          >
            <CalendarClock className="h-3.5 w-3.5" />
            <span>Jatuh Tempo Hari Ini</span>
            {kpis.nDueToday > 0 && (
              <span className="rounded bg-[var(--warning)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none text-white">
                {kpis.nDueToday}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              if (isMinePreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__mine']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isMinePreset
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
            }`}
          >
            <UserCheck className="h-3.5 w-3.5" />
            <span>Tiket Saya</span>
            {kpis.nMine > 0 && (
              <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none text-[var(--accent-fg)]">
                {kpis.nMine}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              if (isUnassignedPreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__unassigned']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isUnassignedPreset
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Belum Diklaim</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (isEscalatedPreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__escalated']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isEscalatedPreset
                ? 'border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--danger)]/60 hover:text-[var(--danger)]'
            }`}
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>Dieskalasi L2</span>
            {kpis.nEscalated > 0 && (
              <span className="rounded bg-[var(--danger)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none text-white">
                {kpis.nEscalated}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              if (isOptOutPreset) {
                onChangeStatuses([]);
              } else {
                onChangeRatings([]);
                onChangeStatuses(['__optout']);
              }
            }}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
              isOptOutPreset
                ? 'border-[var(--text)] bg-[var(--surface)] text-[var(--text)]'
                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)]'
            }`}
          >
            <Ban className="h-3.5 w-3.5" />
            <span>Opt-Out</span>
            {kpis.nOptOut > 0 && (
              <span className="rounded bg-[var(--border)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none text-[var(--text)]">
                {kpis.nOptOut}
              </span>
            )}
          </button>

          {/* Active PIC name indicator & quick edit */}
          <div className="ml-auto flex flex-wrap items-center gap-2">
            {editingActor ? (
              <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)] bg-[var(--surface)] px-2 py-1 text-xs">
                <span className="text-[11px] font-semibold text-[var(--muted)]">PIC Saya:</span>
                <input
                  type="text"
                  value={actorDraft}
                  onChange={(e) => setActorDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      onChangeLocalActorName(actorDraft.trim() || 'Saya');
                      setEditingActor(false);
                    } else if (e.key === 'Escape') {
                      setActorDraft(currentActorName);
                      setEditingActor(false);
                    }
                  }}
                  className="w-28 bg-transparent text-xs font-semibold text-[var(--text)] focus:outline-none"
                  placeholder="Nama Anda"
                />
                <button
                  type="button"
                  onClick={() => {
                    onChangeLocalActorName(actorDraft.trim() || 'Saya');
                    setEditingActor(false);
                  }}
                  className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent-fg)]"
                >
                  Simpan
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingActor(true)}
                title="Nama PIC aktif untuk klaim tiket & filter Tiket Saya (klik untuk ganti nama lokal)"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]"
              >
                <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>
                  PIC Aktif: <strong className="text-[var(--text)]">{currentActorName}</strong>
                </span>
              </button>
            )}

            {selectedPic && (
              <button
                type="button"
                onClick={() => onChangePicFilter('')}
                title="Hapus filter PIC aktif"
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-xs font-semibold text-[var(--accent)] hover:opacity-85 whitespace-nowrap"
              >
                <span>
                  PIC: {selectedPic === '__unassigned' ? 'Belum Diklaim' : selectedPic}
                </span>
                <X className="h-3 w-3" />
              </button>
            )}

            {hasAnyFilter && (
              <button
                type="button"
                onClick={onClearAllFilters}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--muted)] hover:border-[var(--text)] hover:text-[var(--text)] whitespace-nowrap"
              >
                <RotateCcw className="h-3 w-3" />
                Reset Filter
              </button>
            )}
          </div>
        </div>

        {/* Saved Filter Views Bar */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border)] pt-2.5">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
            <Bookmark className="h-3 w-3 text-[var(--accent)]" />
            Tampilan Tersimpan:
          </span>
          {savedViews.map((view) => {
            const normArr = (a: string[]) => [...a].sort().join('|');
            const isMatchedView =
              view.search === searchInput &&
              normArr(view.ratings) === normArr(selectedRatings) &&
              normArr(view.statuses) === normArr(selectedStatuses) &&
              normArr(view.agents) === normArr(selectedAgents) &&
              view.pic === selectedPic &&
              view.dateFrom === dateFrom &&
              view.dateTo === dateTo &&
              view.sortKey === sortKey &&
              view.sortDir === sortDir;
            return (
              <div
                key={view.id}
                className={`inline-flex items-center rounded-lg border text-xs transition-colors ${
                  isMatchedView
                    ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (isMatchedView) {
                      onClearAllFilters();
                      onChangeSort('', 1);
                    } else {
                      onApplyFilterView(view);
                    }
                  }}
                  title={`Terapkan view "${view.name}" (${view.createdAt})`}
                  className="px-2.5 py-1 font-semibold whitespace-nowrap"
                >
                  {view.name}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteFilterView(view.id)}
                  aria-label={`Hapus tampilan ${view.name}`}
                  title={`Hapus tampilan "${view.name}"`}
                  className="border-l border-[var(--border)] px-1.5 py-1 text-[var(--muted)] hover:text-[var(--danger)]"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            );
          })}
          {savingViewOpen ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const trimmed = viewNameDraft.trim();
                if (!trimmed) return;
                onSaveFilterView(trimmed);
                setViewNameDraft('');
                setSavingViewOpen(false);
              }}
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              <input
                type="text"
                autoFocus
                value={viewNameDraft}
                onChange={(e) => setViewNameDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSavingViewOpen(false);
                    setViewNameDraft('');
                  }
                }}
                maxLength={36}
                placeholder="Nama view (mis. Kritis Pekan Ini)"
                className="w-48 rounded-lg border border-[var(--accent)] bg-[var(--surface)] px-2.5 py-1 text-xs text-[var(--text)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={!viewNameDraft.trim()}
                className="rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-fg)] disabled:opacity-45 whitespace-nowrap"
              >
                Simpan
              </button>
              <button
                type="button"
                onClick={() => {
                  setSavingViewOpen(false);
                  setViewNameDraft('');
                }}
                className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-xs font-medium text-[var(--muted)] hover:text-[var(--text)]"
              >
                Batal
              </button>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setSavingViewOpen(true)}
              disabled={!hasAnyFilter && !sortKey}
              title={
                !hasAnyFilter && !sortKey
                  ? 'Aktifkan minimal 1 filter atau urutan kolom untuk menyimpan view'
                  : 'Simpan kombinasi filter & urutan saat ini jadi tombol 1-klik'
              }
              className="inline-flex items-center gap-1 rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-xs font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <span>+ Simpan Filter Saat Ini</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search */}
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => onChangeSearch(e.target.value)}
              placeholder="Cari nama, tiket, DT code, DT name, resolver…"
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] py-2 pl-9 pr-3 text-sm text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>

          {/* Multi-select Rating */}
          <div ref={ratingRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setRatingPopOpen((o) => !o);
                setStatusPopOpen(false);
                setAgentPopOpen(false);
              }}
              aria-haspopup="true"
              aria-expanded={ratingPopOpen}
              className={`inline-flex min-w-[145px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                selectedRatings.length > 0
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
              }`}
            >
              <span>{ratingLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-70" />
            </button>

            {ratingPopOpen && (
              <div
                role="group"
                aria-label="Pilih rating"
                className="absolute left-0 top-[calc(100%+6px)] z-30 w-52 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg"
              >
                <div className="mb-1.5 flex gap-1.5 border-b border-[var(--border)] pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeRatings(['1', '2']);
                      setPage(1);
                    }}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Rating ≤ 2
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeRatings([]);
                      setPage(1);
                    }}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    Hapus pilihan
                  </button>
                </div>
                {['1', '2', '3', '4', '5'].map((val) => {
                  const checked = selectedRatings.includes(val);
                  return (
                    <label
                      key={val}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          onChangeRatings(
                            checked
                              ? selectedRatings.filter((x) => x !== val)
                              : [...selectedRatings, val]
                          );
                          setPage(1);
                        }}
                        className="h-3.5 w-3.5 rounded border-[var(--border)]"
                      />
                      <span>Rating {val}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Multi-select Status */}
          <div ref={statusRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setStatusPopOpen((o) => !o);
                setRatingPopOpen(false);
                setAgentPopOpen(false);
              }}
              aria-haspopup="true"
              aria-expanded={statusPopOpen}
              className={`inline-flex min-w-[155px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                selectedStatuses.length > 0
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
              }`}
            >
              <span className="truncate max-w-[130px]">{statusLabel}</span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </button>

            {statusPopOpen && (
              <div
                role="group"
                aria-label="Pilih status"
                className="absolute left-0 top-[calc(100%+6px)] z-30 w-56 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg"
              >
                <div className="mb-1.5 border-b border-[var(--border)] pb-2">
                  <button
                    type="button"
                    onClick={() => {
                      onChangeStatuses([]);
                      setPage(1);
                    }}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    Hapus pilihan
                  </button>
                </div>
                {[
                  { val: 'Belum', label: 'Belum' },
                  { val: 'Dikirim', label: 'Dikirim' },
                  { val: 'Dibalas', label: 'Dibalas' },
                  { val: 'Selesai', label: 'Selesai' },
                  { val: '__fu', label: 'Perlu follow-up' },
                  { val: '__sla', label: 'Lewat SLA' },
                  { val: '__due_today', label: 'Jatuh Tempo Hari Ini' },
                  { val: '__ph', label: 'Nomor bermasalah' },
                  { val: '__mine', label: `Tiket Saya (${currentActorName})` },
                  { val: '__unassigned', label: 'Belum Diklaim PIC' },
                  { val: '__escalated', label: 'Dieskalasi L2/Supervisor' },
                  { val: '__optout', label: 'Opt-Out (Jangan Hubungi)' },
                  { val: '__no_root_cause', label: 'Belum Tag Root Cause (≤ 3★)' },
                ].map((item) => {
                  const checked = selectedStatuses.includes(item.val);
                  return (
                    <label
                      key={item.val}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          onChangeStatuses(
                            checked
                              ? selectedStatuses.filter((x) => x !== item.val)
                              : [...selectedStatuses, item.val]
                          );
                          setPage(1);
                        }}
                        className="h-3.5 w-3.5 rounded border-[var(--border)]"
                      />
                      <span>{item.label}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Multi-select Agent L1 */}
          <div ref={agentRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setAgentPopOpen((o) => !o);
                setRatingPopOpen(false);
                setStatusPopOpen(false);
              }}
              aria-haspopup="true"
              aria-expanded={agentPopOpen}
              className={`inline-flex min-w-[165px] items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors ${
                selectedAgents.length > 0
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate max-w-[140px]">
                <Users className="h-3.5 w-3.5 shrink-0 opacity-75" />
                <span className="truncate">{agentLabel}</span>
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
            </button>

            {agentPopOpen && (
              <div
                role="group"
                aria-label="Pilih Agent L1"
                className="absolute left-0 top-[calc(100%+6px)] z-30 max-h-72 w-64 overflow-y-auto rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-lg"
              >
                <div className="mb-1.5 flex items-center justify-between border-b border-[var(--border)] pb-2">
                  <span className="text-[11px] font-bold text-[var(--muted)]">
                    Agent L1 ({uniqueAgents.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeAgents([]);
                      setPage(1);
                    }}
                    className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--text)]"
                  >
                    Hapus pilihan
                  </button>
                </div>
                {uniqueAgents.map((agent) => {
                  const checked = selectedAgents.includes(agent);
                  return (
                    <label
                      key={agent}
                      className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => {
                          onChangeAgents(
                            checked
                              ? selectedAgents.filter((x) => x !== agent)
                              : [...selectedAgents, agent]
                          );
                          setPage(1);
                        }}
                        className="h-3.5 w-3.5 rounded border-[var(--border)]"
                      />
                      <span className="truncate">{agent}</span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Date Range */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs">
            <Calendar className="h-3.5 w-3.5 text-[var(--muted)] shrink-0" />
            <label className="inline-flex items-center gap-1 text-[var(--muted)]">
              <span>Dari</span>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => onChangeDateFrom(e.target.value)}
                aria-label="Filter tanggal dari"
                className="bg-transparent font-mono-num text-xs text-[var(--text)] focus:outline-none"
              />
            </label>
            <span className="text-[var(--muted)]">–</span>
            <label className="inline-flex items-center gap-1 text-[var(--muted)]">
              <span>Sampai</span>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => onChangeDateTo(e.target.value)}
                aria-label="Filter tanggal sampai"
                className="bg-transparent font-mono-num text-xs text-[var(--text)] focus:outline-none"
              />
            </label>
          </div>
        </div>

        {/* Secondary options & sequential queue CTA */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--muted)]">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={truncateCase}
                onChange={(e) => onChangeTruncate(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>Ringkas Description maks</span>
              <input
                type="number"
                min={50}
                max={2000}
                step={50}
                value={maxCaseLen}
                onChange={(e) => onChangeMaxCaseLen(Number(e.target.value) || 350)}
                className="w-16 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <span>karakter</span>
            </label>

            <label className="inline-flex items-center gap-2">
              <span>Follow-up setelah</span>
              <input
                type="number"
                min={1}
                max={30}
                value={fuDaysThreshold}
                onChange={(e) => onChangeFuDays(Math.max(1, Number(e.target.value) || 2))}
                className="w-14 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <span>hari belum dibalas</span>
            </label>

            <div className="inline-flex flex-wrap items-center gap-1.5">
              <span>SLA R1 &gt;</span>
              <input
                type="number"
                min={1}
                max={168}
                value={slaRating1Hours}
                onChange={(e) => onChangeSlaRating1Hours(Math.max(1, Number(e.target.value) || 8))}
                aria-label="Batas SLA Rating 1 (jam)"
                className="w-14 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <span>j · R2 &gt;</span>
              <input
                type="number"
                min={1}
                max={168}
                value={slaHoursThreshold}
                onChange={(e) => onChangeSlaHours(Math.max(1, Number(e.target.value) || 24))}
                aria-label="Batas SLA Rating 2 (jam)"
                className="w-14 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-center font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
              />
              <span>jam</span>
            </div>

            <label
              className="inline-flex items-center gap-1.5 cursor-pointer"
              title="Hitung SLA hanya selama hari & jam kerja L1 DMS: Senin–Sabtu, 08:00–20:00 WIB (Minggu & luar jam kerja dikecualikan)"
            >
              <input
                type="checkbox"
                checked={slaWorkingHoursOnly}
                onChange={(e) => onChangeSlaWorkingHoursOnly(e.target.checked)}
                className="h-3.5 w-3.5 rounded border-[var(--border)]"
              />
              <span>Jam kerja L1 (Sen–Sab 08–20 WIB)</span>
            </label>

            <button
              type="button"
              onClick={onToggleBrowserNotif}
              title="Aktifkan notifikasi desktop browser saat jadwal follow-up jatuh tempo atau respons Google Form baru masuk"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                browserNotifEnabled
                  ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]'
              }`}
            >
              <Bell className="h-3 w-3" />
              <span>{browserNotifEnabled ? 'Notif Desktop: ON' : 'Notif Desktop'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenFollowUpAgenda}
              title="Buka agenda jadwal follow-up & telepon ulang (Terlewat, Hari Ini, Besok, Mendatang)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--warning)] hover:text-[var(--warning)] whitespace-nowrap"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              <span>Agenda FU</span>
              {scheduledAgendaCount > 0 && (
                <span className="rounded bg-[var(--warning-soft)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[var(--warning)]">
                  {scheduledAgendaCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onOpenEscalationMonitor}
              title="Pantau seluruh eskalasi L2 / Supervisor, aging kasus, salin brief pengingat, dan tandai selesai 1-klik"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] whitespace-nowrap"
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>Monitor L2</span>
              {kpis.nEscalated > 0 && (
                <span className="rounded bg-[var(--danger-soft)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[var(--danger)]">
                  {kpis.nEscalated}
                </span>
              )}
            </button>
            {untaggedLowForAutoTag.length > 0 && (
              <button
                type="button"
                onClick={() => onAutoTagRootCauses(untaggedLowForAutoTag)}
                title="Deteksi & isi otomatis kategori akar masalah berdasarkan kata kunci keluhan untuk tiket rating ≤ 3★ yang belum di-tag"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent)] transition-colors hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Auto-Tag Masalah ({untaggedLowForAutoTag.length})</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenDistributorHealth}
              title="Pantau daftar distributor berisiko tinggi (SLA breach, L2 aktif, rating ≤ 2, & repeat case)"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] whitespace-nowrap"
            >
              <Activity className="h-3.5 w-3.5" />
              Watchlist DT
            </button>
            <button
              type="button"
              onClick={onOpenAutoDistribute}
              title="Bagikan tiket yang belum diklaim secara otomatis & seimbang ke beberapa PIC tim"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <UserCog className="h-3.5 w-3.5" />
              Bagi Tugas PIC
            </button>
            <button
              type="button"
              onClick={onOpenSlaHolidays}
              title="Atur jam batas SLA R1/R2, follow-up, dan daftar libur nasional agar dikecualikan dari hitungan jam kerja"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <CalendarOff className="h-3.5 w-3.5" />
              <span>Libur SLA</span>
              {slaHolidays.length > 0 && (
                <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-[var(--accent)]">
                  {slaHolidays.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={onExportAuditLog}
              title="Unduh file Excel Log Aktivitas Tim lengkap dengan pelaku, waktu, eskalasi, opt-out, dan root cause"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Audit Log
            </button>
            <button
              type="button"
              onClick={onOpenDailyDigest}
              title="Buat ringkasan evaluasi Harian atau Mingguan (7 Hari) siap tempel ke grup WhatsApp Leader"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
            >
              <Share2 className="h-3.5 w-3.5" />
              Rekap WA
            </button>
            {fuQueueIndices.length > 0 && (
              <button
                type="button"
                onClick={() => onStartFollowupQueue(fuQueueIndices)}
                title="Kirim pengingat follow-up WA secara berurutan untuk tiket yang melewati batas hari"
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--warning)]/60 bg-[var(--warning-soft)] px-3 py-2 text-xs font-semibold text-[var(--warning)] transition-colors hover:border-[var(--warning)] whitespace-nowrap"
              >
                <Clock className="h-3.5 w-3.5" />
                Follow-up ulang ({fuQueueIndices.length})
              </button>
            )}
            <button
              type="button"
              disabled={queueIndices.length === 0}
              onClick={() => onStartQueue(queueIndices)}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              Kirim berurutan ({queueIndices.length} belum)
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedRowEntries.length > 0 && (
        <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/50 p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-2.5 py-1 font-bold text-[var(--accent-fg)]">
                <Layers className="h-3.5 w-3.5" />
                {selectedRowEntries.length} tiket dipilih
              </span>
              {selectedRowEntries.length < filteredAndSorted.length && (
                <button
                  type="button"
                  onClick={selectAllFiltered}
                  className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
                >
                  Pilih semua {filteredAndSorted.length} hasil filter
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setSelectedTicketNos([]);
                  setBulkPanel('none');
                }}
                className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 font-medium text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-3 w-3" />
                Batal pilih
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
                <select
                  value={bulkStatusTarget}
                  onChange={(e) => setBulkStatusTarget(e.target.value as TicketStatus)}
                  aria-label="Status massal"
                  className="rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-xs font-semibold text-[var(--text)] focus:outline-none"
                >
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => {
                    onBulkChangeStatus(
                      selectedRowEntries.map((x) => x.r),
                      bulkStatusTarget
                    );
                  }}
                  className="rounded-md bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
                >
                  Ubah Status
                </button>
              </div>

              <button
                type="button"
                onClick={() => setBulkPanel((p) => (p === 'note' ? 'none' : 'note'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  bulkPanel === 'note'
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}
              >
                Catatan Massal
              </button>

              <button
                type="button"
                onClick={() => setBulkPanel((p) => (p === 'rootCause' ? 'none' : 'rootCause'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  bulkPanel === 'rootCause'
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}
              >
                <Tags className="h-3.5 w-3.5" />
                Tag Masalah
              </button>

              <button
                type="button"
                onClick={() => setBulkPanel((p) => (p === 'schedule' ? 'none' : 'schedule'))}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  bulkPanel === 'schedule'
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                }`}
              >
                <CalendarClock className="h-3.5 w-3.5" />
                Jadwal FU
              </button>

              <div className="flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1">
                <input
                  type="text"
                  list="pic-suggestions-list"
                  value={bulkAssigneeInput}
                  onChange={(e) => setBulkAssigneeInput(e.target.value)}
                  placeholder="Nama PIC..."
                  aria-label="Nama PIC massal"
                  className="w-28 rounded-md bg-[var(--surface-subtle)] px-2 py-1 text-xs text-[var(--text)] focus:outline-none"
                />
                <datalist id="pic-suggestions-list">
                  {picSuggestions.map((n) => (
                    <option key={n} value={n} />
                  ))}
                </datalist>
                <button
                  type="button"
                  onClick={() =>
                    onAssignTickets(
                      selectedRowEntries.map((x) => x.r),
                      bulkAssigneeInput.trim() || currentActorName
                    )
                  }
                  className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                >
                  Tugaskan PIC
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const targetRows = selectedRowEntries.map((x) => x.r);
                  const allOptOut = targetRows.every((r) => Boolean(optOuts[r['Ticket No']]));
                  onToggleOptOut(targetRows, !allOptOut);
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--danger)] hover:text-[var(--danger)] whitespace-nowrap"
              >
                <Ban className="h-3.5 w-3.5" />
                {selectedRowEntries.every(({ r }) => Boolean(optOuts[r['Ticket No']]))
                  ? 'Aktifkan Kontak'
                  : 'Tandai Opt-Out'}
              </button>

              <button
                type="button"
                disabled={selectedSendableIndices.length === 0}
                onClick={() => onStartQueue(selectedSendableIndices)}
                title={
                  selectedSendableIndices.length > 0
                    ? `Jalankan antrean kirim WA untuk ${selectedSendableIndices.length} tiket bernomor valid (non-opt-out)`
                    : 'Tidak ada tiket terpilih dengan nomor WA valid'
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
              >
                <Play className="h-3.5 w-3.5 fill-current" />
                Antrean WA Pilihan ({selectedSendableIndices.length})
              </button>
            </div>
          </div>

          {bulkPanel === 'note' && (
            <div className="flex flex-col gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 sm:flex-row sm:items-end">
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text)]">
                    Catatan untuk {selectedRowEntries.length} tiket terpilih
                  </span>
                  <div className="flex items-center gap-3 text-[11px] text-[var(--muted)]">
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="radio"
                        name="bulkNoteMode"
                        checked={bulkNoteMode === 'append'}
                        onChange={() => setBulkNoteMode('append')}
                      />
                      Tambahkan di akhir
                    </label>
                    <label className="inline-flex cursor-pointer items-center gap-1">
                      <input
                        type="radio"
                        name="bulkNoteMode"
                        checked={bulkNoteMode === 'replace'}
                        onChange={() => setBulkNoteMode('replace')}
                      />
                      Timpa catatan
                    </label>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={bulkNoteText}
                  onChange={(e) => setBulkNoteText(e.target.value)}
                  placeholder="Tulis catatan tindak lanjut massal…"
                  className="w-full resize-y rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!bulkNoteText.trim()}
                  onClick={() => {
                    onBulkAddNote(
                      selectedRowEntries.map((x) => x.r),
                      bulkNoteText.trim(),
                      bulkNoteMode
                    );
                    setBulkNoteText('');
                    setBulkPanel('none');
                  }}
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                >
                  Simpan Catatan
                </button>
              </div>
            </div>
          )}

          {bulkPanel === 'rootCause' && (
            <div className="space-y-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[var(--text)]">
                  Tag Masalah Massal untuk {selectedRowEntries.length} tiket terpilih
                </span>
                <select
                  value={bulkRcStatus}
                  onChange={(e) => setBulkRcStatus(e.target.value as RootCauseInternalStatus)}
                  aria-label="Status perbaikan root cause massal"
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {ROOT_CAUSE_INTERNAL_STATUSES.map((st) => (
                    <option key={st} value={st}>
                      Status: {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ROOT_CAUSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setBulkRcCategory(cat)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                      bulkRcCategory === cat
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)] hover:border-[var(--accent)]/60'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <input
                  type="text"
                  value={bulkRcPlan}
                  onChange={(e) => setBulkRcPlan(e.target.value)}
                  placeholder="Rencana perbaikan / Action Plan internal (opsional)…"
                  className="flex-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    onBulkSetRootCause(
                      selectedRowEntries.map((x) => x.r),
                      {
                        category: bulkRcCategory,
                        internalStatus: bulkRcStatus,
                        actionPlan: bulkRcPlan.trim(),
                      }
                    );
                    setBulkRcPlan('');
                    setBulkPanel('none');
                  }}
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] whitespace-nowrap"
                >
                  Simpan Tag Massal
                </button>
              </div>
            </div>
          )}

          {bulkPanel === 'schedule' && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-[var(--text)]">
                  Atur Jadwal Follow-up ({selectedRowEntries.length} tiket):
                </span>
                <input
                  type="datetime-local"
                  value={bulkScheduleDue}
                  onChange={(e) => setBulkScheduleDue(e.target.value)}
                  aria-label="Jadwal follow-up massal"
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono-num text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setBulkScheduleDue(getDefaultFollowUpSlotIso(1, 9, 0))}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Besok 09:00
                </button>
                <button
                  type="button"
                  onClick={() => setBulkScheduleDue(getDefaultFollowUpSlotIso(2, 9, 0))}
                  className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  +2 Hari
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onBulkSetFollowUpDue(
                      selectedRowEntries.map((x) => x.r),
                      ''
                    );
                    setBulkPanel('none');
                  }}
                  className="rounded-lg border border-[var(--danger)]/40 bg-[var(--surface)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger-soft)] whitespace-nowrap"
                >
                  Hapus Jadwal
                </button>
                <button
                  type="button"
                  disabled={!bulkScheduleDue}
                  onClick={() => {
                    onBulkSetFollowUpDue(
                      selectedRowEntries.map((x) => x.r),
                      bulkScheduleDue
                    );
                    setBulkPanel('none');
                  }}
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] disabled:opacity-45 whitespace-nowrap"
                >
                  Simpan Jadwal
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Data Table */}
      <div
        ref={tableWrapRef}
        className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-subtle)] text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                <th className="w-9 px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    checked={allPageSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = somePageSelected;
                    }}
                    onChange={togglePageSelection}
                    aria-label="Pilih semua tiket pada halaman ini"
                    className="h-3.5 w-3.5 rounded border-[var(--border)] cursor-pointer"
                  />
                </th>
                <th className="px-3 py-3 w-10">No</th>
                <th
                  onClick={() => toggleSort('ticket')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleSort('ticket');
                    }
                  }}
                  tabIndex={0}
                  aria-sort={
                    sortKey === 'ticket'
                      ? sortDir === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className="cursor-pointer select-none px-3 py-3 hover:text-[var(--accent)] whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Ticket {renderSortIcon('ticket')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('dt')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleSort('dt');
                    }
                  }}
                  tabIndex={0}
                  aria-sort={
                    sortKey === 'dt'
                      ? sortDir === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className="cursor-pointer select-none px-3 py-3 hover:text-[var(--accent)] whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    DT Code – Name {renderSortIcon('dt')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('req')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleSort('req');
                    }
                  }}
                  tabIndex={0}
                  aria-sort={
                    sortKey === 'req'
                      ? sortDir === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className="cursor-pointer select-none px-3 py-3 hover:text-[var(--accent)] whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Requestor {renderSortIcon('req')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('agent')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleSort('agent');
                    }
                  }}
                  tabIndex={0}
                  aria-sort={
                    sortKey === 'agent'
                      ? sortDir === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className="cursor-pointer select-none px-3 py-3 hover:text-[var(--accent)] whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Agent L1 &amp; PIC {renderSortIcon('agent')}
                  </span>
                </th>
                <th
                  onClick={() => toggleSort('rating')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleSort('rating');
                    }
                  }}
                  tabIndex={0}
                  aria-sort={
                    sortKey === 'rating'
                      ? sortDir === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className="cursor-pointer select-none px-3 py-3 hover:text-[var(--accent)] whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    CSAT {renderSortIcon('rating')}
                  </span>
                </th>
                <th className="px-3 py-3">CSAT Answer</th>
                <th className="px-3 py-3">Respons Form</th>
                <th
                  onClick={() => toggleSort('status')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggleSort('status');
                    }
                  }}
                  tabIndex={0}
                  aria-sort={
                    sortKey === 'status'
                      ? sortDir === 1
                        ? 'ascending'
                        : 'descending'
                      : 'none'
                  }
                  className="cursor-pointer select-none px-3 py-3 hover:text-[var(--accent)] whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    Status &amp; Catatan {renderSortIcon('status')}
                  </span>
                </th>
                <th className="px-3 py-3">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {pageItems.map(({ r, i }) => {
                const k = r['Ticket No'];
                const st = statusOf(r, statuses, sent);
                const n = ratingOf(r);
                const ph = phoneOf(r, phones, clientContacts);
                const reqName = nameOf(r, names, clientContacts);
                const contactSource = getContactOverrideSource(r, phones, names, clientContacts);
                const phoneValid = validPhone(ph);
                const dupCount = ph ? phoneCounts.get(ph) || 0 : 0;
                const matches = findMatches(r, resp, respMap, rows);
                const optOut = optOuts[k];
                const isOptOut = Boolean(optOut);
                const escalation = escalations[k];
                const picName = (assignees[k] || '').trim();
                const isMine =
                  Boolean(picName) &&
                  picName.toLowerCase() === currentActorName.trim().toLowerCase();
                const isNeedFu = needFu(r, statuses, sent, fuDaysThreshold, optOuts);
                const age = ageDays(r, statuses, sent);
                const emailReady = !isOptOut && canEmail(r, phones, clientContacts);

                const isSelected = selectedSet.has(k);
                const sla = getTicketSlaInfo(
                  r,
                  statuses,
                  sent,
                  slaHoursThreshold,
                  slaWorkingHoursOnly,
                  slaHolidays,
                  slaRating1Hours
                );
                const rootCause = rootCauses[k];
                const dueInfo = parseFollowUpDueStatus(followUpDue[k]);
                const isEditingSchedule = editingScheduleTicketNo === k;
                const histEntries = history[k] || [];
                const clientCodeKey = String(r['Client Code'] || '').trim().toUpperCase();
                const repeatTickets = clientCodeKey ? clientTicketMap.get(clientCodeKey) || [] : [];

                return (
                  <tr
                    key={k}
                    className={`border-b border-[var(--border)] transition-colors last:border-b-0 ${
                      isOptOut
                        ? 'bg-[var(--surface-subtle)]/70 opacity-85'
                        : isSelected
                          ? 'bg-[var(--accent-soft)]/35 hover:bg-[var(--accent-soft)]/50'
                          : 'hover:bg-[var(--surface-subtle)]'
                    }`}
                  >
                    <td className="px-3 py-3 align-top text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleTicketSelection(k)}
                        aria-label={`Pilih tiket ${k}`}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-[var(--border)] cursor-pointer"
                      />
                    </td>

                    <td className="px-3 py-3 align-top font-mono-num text-[var(--muted)]">
                      {r['No']}
                    </td>

                    <td className="px-3 py-3 align-top whitespace-nowrap">
                      <div className="font-mono-num font-bold text-[var(--text)]">{k}</div>
                      <div className="mt-0.5 font-mono-num text-[11px] text-[var(--muted)]">
                        {r['Date']}
                      </div>
                      {!isOptOut && sla.breached && (
                        <div
                          title={`Tiket rating ${n ?? '≤2'}★ belum ditindaklanjuti selama ${sla.elapsedLabel} (batas SLA ${sla.thresholdUsed} jam)`}
                          className="mt-1 inline-flex items-center gap-1 rounded bg-[var(--danger-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--danger)]"
                        >
                          <AlertTriangle className="h-3 w-3 shrink-0" />
                          Lewat SLA · {sla.elapsedLabel}
                        </div>
                      )}
                      {escalation && (
                        <div>
                          <button
                            type="button"
                            onClick={() => onOpenEscalation(r)}
                            title={escalation.reason}
                            className={`mt-1 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${
                              escalation.resolved
                                ? 'bg-[var(--success-soft)] text-[var(--success)]'
                                : 'bg-[var(--danger-soft)] text-[var(--danger)]'
                            }`}
                          >
                            <ShieldAlert className="h-3 w-3 shrink-0" />
                            {escalation.resolved ? `${escalation.level} Selesai` : `Eskalasi ${escalation.level}`}
                          </button>
                        </div>
                      )}
                      {isOptOut && (
                        <div
                          title={optOut.reason}
                          className="mt-1 inline-flex items-center gap-1 rounded bg-[var(--border)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--text)]"
                        >
                          <Ban className="h-3 w-3 shrink-0" />
                          Opt-Out · Jangan Hubungi
                        </div>
                      )}
                    </td>

                    <td className="max-w-[200px] px-3 py-3 align-top">
                      <div className="font-mono-num font-semibold text-[var(--text)]">
                        {r['Client Code']}
                      </div>
                      <div className="mt-0.5 text-[11px] leading-snug text-[var(--muted)]">
                        {r['Client Name']}
                      </div>
                      {repeatTickets.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenRepeatCase(r['Client Code'], r['Client Name'], repeatTickets)
                          }
                          title={`Distributor ini muncul pada ${repeatTickets.length} tiket di dataset — klik untuk lihat riwayat kasus`}
                          className="mt-1 inline-flex items-center gap-1 rounded bg-[var(--warning-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--warning)] hover:opacity-85"
                        >
                          <Repeat className="h-2.5 w-2.5 shrink-0" />
                          Repeat Case · {repeatTickets.length}x
                        </button>
                      )}
                    </td>

                    <td className="min-w-[155px] px-3 py-3 align-top">
                      <div className="font-semibold text-[var(--text)]">{reqName}</div>
                      <div className="mt-0.5 font-mono-num text-[11px] text-[var(--muted)]">
                        {ph ? `+${ph}` : 'No HP kosong'}
                        {contactSource === 'ticket' ? ' (diubah)' : ''}
                      </div>
                      {contactSource === 'master' && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--accent)]">
                          Master DT
                        </div>
                      )}
                      {ph && !phoneValid && (
                        <div className="mt-1 inline-flex items-center gap-1 rounded bg-[var(--danger-soft)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--danger)]">
                          <PhoneOff className="h-3 w-3" />
                          Nomor tidak valid
                        </div>
                      )}
                      {ph && phoneValid && dupCount > 1 && (
                        <div className="mt-1 text-[11px] font-medium text-[var(--warning)]">
                          Dipakai {dupCount} tiket
                        </div>
                      )}
                    </td>

                    <td className="min-w-[130px] px-3 py-3 align-top font-medium text-[var(--text)]">
                      <div>{r['Resolver'] || '–'}</div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1">
                        {picName ? (
                          <span
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              isMine
                                ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                                : 'border border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--text)]'
                            }`}
                          >
                            <UserCheck className="h-2.5 w-2.5 shrink-0" />
                            PIC: {picName}
                            <button
                              type="button"
                              onClick={() => onAssignTickets([r], '')}
                              title="Lepas klaim PIC"
                              aria-label={`Lepas PIC tiket ${k}`}
                              className="ml-0.5 text-[var(--muted)] hover:text-[var(--danger)]"
                            >
                              <X className="h-2.5 w-2.5" />
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onAssignTickets([r], currentActorName)}
                            title={`Klaim tiket ini sebagai PIC (${currentActorName})`}
                            className="inline-flex items-center gap-1 rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                          >
                            <UserPlus className="h-2.5 w-2.5" />
                            Ambil
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3 align-top">
                      {n === null ? (
                        <span className="font-mono-num text-[var(--muted)]">–</span>
                      ) : (
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-mono-num text-xs font-bold ${
                            n <= 2
                              ? 'bg-[var(--danger-soft)] text-[var(--danger)]'
                              : n === 3
                                ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                                : 'bg-[var(--success-soft)] text-[var(--success)]'
                          }`}
                        >
                          <span>{n}</span>
                          <Star className="h-3 w-3 fill-current" />
                        </span>
                      )}
                    </td>

                    <td className="min-w-[190px] max-w-[260px] px-3 py-3 align-top whitespace-pre-wrap break-words leading-relaxed text-[var(--text)]">
                      <div>{r['CSAT Answer'] || '–'}</div>
                      <div className="mt-2">
                        {rootCause ? (
                          <button
                            type="button"
                            onClick={() => onOpenRootCause(r)}
                            title={
                              rootCause.actionPlan
                                ? `Action Plan: ${rootCause.actionPlan}`
                                : 'Klik untuk ubah Root Cause & Action Plan'
                            }
                            className={`inline-flex max-w-full flex-col items-start gap-0.5 rounded-lg border px-2 py-1 text-left transition-colors ${
                              rootCause.internalStatus === 'Selesai'
                                ? 'border-[var(--success)]/45 bg-[var(--success-soft)] text-[var(--success)]'
                                : rootCause.internalStatus === 'Dalam Perbaikan'
                                  ? 'border-[var(--warning)]/45 bg-[var(--warning-soft)] text-[var(--warning)]'
                                  : 'border-[var(--danger)]/45 bg-[var(--danger-soft)] text-[var(--danger)]'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold">
                              <Tags className="h-3 w-3 shrink-0" />
                              {rootCause.category} · {rootCause.internalStatus}
                            </span>
                            {rootCause.actionPlan && (
                              <span className="line-clamp-2 text-[10px] font-normal text-[var(--text)]">
                                {rootCause.actionPlan}
                              </span>
                            )}
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onOpenRootCause(r)}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold transition-colors ${
                              n !== null && n <= 2
                                ? 'border-[var(--warning)]/50 bg-[var(--warning-soft)]/60 text-[var(--warning)] hover:border-[var(--warning)]'
                                : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                            }`}
                          >
                            <Tags className="h-2.5 w-2.5" />
                            + Tag Root Cause
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="px-3 py-3 align-top whitespace-nowrap">
                      {matches.length > 0 ? (
                        <button
                          type="button"
                          onClick={() => onOpenRespDetail(matches[0])}
                          title={
                            gVal(matches[0], respMap, 'kode') &&
                            gVal(matches[0], respMap, 'kode') !== String(r['Client Code'] || '').trim()
                              ? `Lihat jawaban form (cocok via email requestor & DT ${gVal(matches[0], respMap, 'kode')})`
                              : 'Lihat jawaban form'
                          }
                          className="inline-flex flex-col items-start rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-left transition-colors hover:border-[var(--accent)]"
                        >
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--success)]">
                            <CheckCircle2 className="h-3 w-3" />
                            Sudah isi{matches.length > 1 ? ` (${matches.length}x)` : ''}
                          </span>
                          {matches[0].d && (
                            <span className="font-mono-num text-[10px] text-[var(--muted)]">
                              {String(matches[0].d.getDate()).padStart(2, '0')}/
                              {String(matches[0].d.getMonth() + 1).padStart(2, '0')}
                            </span>
                          )}
                        </button>
                      ) : (
                        <span className="text-[11px] text-[var(--muted)]">
                          {resp.length ? 'Belum ada' : '–'}
                        </span>
                      )}
                    </td>

                    <td className="w-[155px] px-3 py-3 align-top">
                      <select
                        value={st}
                        onChange={(e) => onChangeStatus(r, e.target.value as TicketStatus)}
                        aria-label={`Status ${k}`}
                        className={`w-full rounded-md border border-[var(--border)] px-2 py-1 text-xs font-bold focus:outline-none focus:ring-1 focus:ring-[var(--accent)] ${
                          st === 'Belum'
                            ? 'bg-[var(--warning-soft)] text-[var(--warning)]'
                            : 'bg-[var(--success-soft)] text-[var(--success)]'
                        }`}
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      {sent[k] && (
                        <div className="mt-1 font-mono-num text-[10px] text-[var(--muted)]">
                          Kirim {sent[k]}
                          {via[k] ? ' · via Email' : ''}
                        </div>
                      )}

                      {isOptOut && (
                        <div className="mt-1 rounded border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-1 text-[10px] font-medium text-[var(--text)]">
                          <span className="font-bold">Opt-Out:</span> {optOut.reason}
                        </div>
                      )}

                      {isNeedFu && age !== null && (
                        <div className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-[var(--danger)]">
                          <Clock className="h-3 w-3" />
                          {age} hari belum dibalas
                        </div>
                      )}

                      <textarea
                        rows={2}
                        value={notes[k] || ''}
                        onFocus={(e) => {
                          focusedNoteRef.current[k] = e.currentTarget.value;
                        }}
                        onChange={(e) => onChangeNote(r, e.target.value)}
                        onBlur={(e) => {
                          const prev = focusedNoteRef.current[k] ?? '';
                          const next = e.currentTarget.value;
                          if (prev.trim() !== next.trim()) {
                            onCommitNoteHistory(r, prev, next);
                          }
                          delete focusedNoteRef.current[k];
                        }}
                        placeholder="Catatan…"
                        aria-label={`Catatan ${k}`}
                        className="mt-1.5 w-full resize-y rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 text-[11px] text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                      />

                      {dueInfo && !isEditingSchedule && (
                        <div className="mt-1.5 flex items-center justify-between gap-1 rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-1.5 py-1 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setEditingScheduleTicketNo(k)}
                            title="Klik untuk ubah jadwal follow-up / telepon ulang"
                            className={`inline-flex items-center gap-1 truncate font-semibold ${
                              st !== 'Selesai' && dueInfo.isOverdue
                                ? 'text-[var(--danger)]'
                                : st !== 'Selesai' && dueInfo.isToday
                                  ? 'text-[var(--warning)]'
                                  : 'text-[var(--accent)]'
                            }`}
                          >
                            <CalendarClock className="h-3 w-3 shrink-0" />
                            <span className="truncate font-mono-num">{dueInfo.label}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onChangeFollowUpDue(r, '')}
                            aria-label={`Hapus jadwal follow-up ${k}`}
                            title="Hapus jadwal follow-up"
                            className="rounded p-0.5 text-[var(--muted)] hover:text-[var(--danger)]"
                          >
                            <X className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      )}

                      {!dueInfo && !isEditingSchedule && (
                        <button
                          type="button"
                          onClick={() => setEditingScheduleTicketNo(k)}
                          className="mt-1 inline-flex items-center gap-1 text-[10px] font-medium text-[var(--muted)] hover:text-[var(--accent)]"
                        >
                          <CalendarClock className="h-3 w-3" />
                          + Jadwal FU
                        </button>
                      )}

                      {isEditingSchedule && (
                        <div className="mt-1.5 space-y-1 rounded-md border border-[var(--accent)]/40 bg-[var(--surface-subtle)] p-1.5">
                          <input
                            type="datetime-local"
                            value={followUpDue[k] || ''}
                            onChange={(e) => onChangeFollowUpDue(r, e.target.value)}
                            aria-label={`Jadwal follow-up ${k}`}
                            className="w-full rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <div className="flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                onChangeFollowUpDue(r, getDefaultFollowUpSlotIso(1, 9, 0));
                                setEditingScheduleTicketNo(null);
                              }}
                              className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--accent)] hover:border-[var(--accent)]"
                            >
                              Besok 09:00
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingScheduleTicketNo(null)}
                              className="rounded px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)] hover:text-[var(--text)]"
                            >
                              Tutup
                            </button>
                          </div>
                        </div>
                      )}
                    </td>

                    <td className="px-3 py-3 align-top">
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          disabled={isOptOut || !phoneValid}
                          onClick={() => onCallDistributor(i)}
                          title={
                            isOptOut
                              ? 'Kontak ditandai Opt-Out / Jangan Hubungi'
                              : phoneValid
                                ? `Hubungi nomor distributor +${ph} (Ka ${reqName})`
                                : 'Nomor telepon distributor belum valid'
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--accent)]/45 bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                        >
                          <PhoneCall className="h-3 w-3" />
                          Call
                        </button>
                        {isNeedFu ? (
                          <button
                            type="button"
                            disabled={isOptOut || !phoneValid}
                            onClick={() => onSendFollowupWA(i)}
                            title={
                              isOptOut
                                ? 'Kontak ditandai Opt-Out / Jangan Hubungi'
                                : phoneValid
                                  ? `Kirim pengingat follow-up WA (${age ?? fuDaysThreshold} hari belum dibalas)`
                                  : 'Nomor WA belum valid'
                            }
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--warning)] px-2.5 py-1.5 text-[11px] font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                          >
                            <Clock className="h-3 w-3" />
                            Follow-up WA
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isOptOut || !phoneValid}
                            onClick={() => onSendWA(i)}
                            title={isOptOut ? 'Kontak ditandai Opt-Out / Jangan Hubungi' : undefined}
                            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                          >
                            <Send className="h-3 w-3" />
                            Kirim WA
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isOptOut || !phoneValid}
                          onClick={() => onSendReminderWA(i)}
                          title={
                            isOptOut
                              ? 'Kontak ditandai Opt-Out / Jangan Hubungi'
                              : phoneValid
                                ? 'Kirim pesan Reminder Follow-up WA'
                                : 'Nomor WA belum valid'
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--warning)]/60 bg-[var(--warning-soft)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--warning)] transition-colors hover:border-[var(--warning)] hover:bg-[var(--warning)] hover:text-white disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                        >
                          <BellRing className="h-3 w-3" />
                          Reminder WA
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenPreview(i)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                        >
                          <Eye className="h-3 w-3" />
                          Lihat/Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenFormModal(r)}
                          title="Buka Google Form CSAT dengan Kode & Nama Distributor terisi otomatis (cocok untuk pengisian via telepon)"
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                        >
                          <ClipboardList className="h-3 w-3" />
                          Isi Form
                        </button>
                        <button
                          type="button"
                          disabled={!emailReady}
                          onClick={() => onSendEmail(i)}
                          title={
                            isOptOut
                              ? 'Kontak ditandai Opt-Out / Jangan Hubungi'
                              : emailReady
                                ? `Kirim follow-up lewat email ke ${emailsOf(r).join(', ')}`
                                : 'Aktif jika nomor WA bermasalah dan email tersedia'
                          }
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap"
                        >
                          <Mail className="h-3 w-3" />
                          Follow-up Email
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenEscalation(r)}
                          title="Eskalasikan kasus kritis ke L2 DMS / Supervisor dengan kronologi siap kirim"
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                            escalation
                              ? escalation.resolved
                                ? 'border-[var(--success)]/45 bg-[var(--success-soft)] text-[var(--success)]'
                                : 'border-[var(--danger)]/50 bg-[var(--danger-soft)] text-[var(--danger)]'
                              : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--danger)] hover:text-[var(--danger)]'
                          }`}
                        >
                          <ShieldAlert className="h-3 w-3" />
                          {escalation ? (escalation.resolved ? 'L2 Selesai' : 'Detail L2') : 'Eskalasi L2'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleOptOut([r], !isOptOut)}
                          title={
                            isOptOut
                              ? 'Aktifkan kembali kontak (hapus status Opt-Out)'
                              : 'Tandai distributor meminta jangan dihubungi lagi (kecualikan dari antrean WA & SLA)'
                          }
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                            isOptOut
                              ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                              : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]'
                          }`}
                        >
                          <Ban className="h-3 w-3" />
                          {isOptOut ? 'Buka Opt-Out' : 'Opt-Out'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenHistory(r)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap"
                        >
                          <History className="h-3 w-3" />
                          Riwayat ({histEntries.length})
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredAndSorted.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-2 px-6 py-14 text-center">
            <AlertTriangle className="h-6 w-6 text-[var(--muted)]" />
            <p className="text-sm font-medium text-[var(--muted)]">
              Tidak ada data tiket yang cocok dengan filter aktif.
            </p>
          </div>
        )}
      </div>

      {/* Pagination */}
      {filteredAndSorted.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs">
          <div className="font-mono-num text-[var(--muted)]">
            Menampilkan {(safePage - 1) * pageSize + 1}–
            {Math.min(filteredAndSorted.length, safePage * pageSize)} dari{' '}
            {filteredAndSorted.length} tiket
          </div>

          <label className="flex items-center gap-2 text-[var(--muted)]">
            <span>Tampilkan</span>
            <select
              value={pageSize}
              onChange={(e) => {
                onChangePageSize(Number(e.target.value));
                setPage(1);
              }}
              aria-label="Jumlah data per halaman"
              className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 font-mono-num text-xs font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            >
              {[10, 20, 30, 40, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <span>per halaman</span>
          </label>

          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => goPage(safePage - 1)}
              aria-label="Sebelumnya"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {pageNums.map((p, idx) => {
              const prev = pageNums[idx - 1];
              return (
                <React.Fragment key={p}>
                  {prev && p - prev > 1 && (
                    <span className="px-1 text-[var(--muted)]">…</span>
                  )}
                  <button
                    type="button"
                    onClick={() => goPage(p)}
                    aria-label={`Halaman ${p}`}
                    aria-current={p === safePage ? 'page' : undefined}
                    className={`h-8 min-w-[32px] rounded-lg border px-2 font-mono-num text-xs font-semibold transition-colors ${
                      p === safePage
                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                    }`}
                  >
                    {p}
                  </button>
                </React.Fragment>
              );
            })}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => goPage(safePage + 1)}
              aria-label="Berikutnya"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
