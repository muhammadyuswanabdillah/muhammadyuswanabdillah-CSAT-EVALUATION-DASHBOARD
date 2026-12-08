import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as XLSX from 'xlsx';
import type { User } from 'firebase/auth';
import {
  MessageSquare,
  BarChart3,
  ClipboardList,
  FileEdit,
  Phone,
  BookOpen,
  Upload,
  Download,
  Save,
  RotateCcw,
  HardDrive,
  Presentation,
  Undo2,
  Menu,
  X,
  Clock,
  Sun,
  Moon,
  Monitor,
  ShieldAlert,
  Cloud,
  RefreshCw,
  CheckCircle2,
  LayoutGrid,
  SlidersHorizontal,
  Database,
  ChevronDown,
  BellRing,
  Users,
  History,
  FileSpreadsheet,
  Search,
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  DEFAULT_DATA,
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_FOLLOWUP_TEMPLATE,
  DEFAULT_REMINDER_TEMPLATE,
  DEFAULT_SLA_RATING1_HOURS,
  DEFAULT_SOURCE,
  DEFAULT_TEMPLATE,
  FORM_URL,
  GROUP_LABELS,
  LAYOUT_OPTIONS,
  MAX_BANNER,
  QUICK_WA_SNIPPETS,
  RESP_DEFAULT_URL,
  STORAGE_KEYS,
  normalizeFormUrl,
  normalizeRespSheetUrl,
} from './data/defaults';
import type {
  AccentKey,
  BulkNoteMode,
  ClientContactOverride,
  ConfirmState,
  EmailTemplateSettings,
  EscalationLevel,
  FormResponse,
  LayoutMode,
  PeriodPreset,
  PeriodSnapshot,
  QuickWaSnippet,
  RespColMap,
  RespPollIntervalSec,
  RootCauseCategory,
  RootCauseInternalStatus,
  SavedFilterView,
  SortKey,
  TabKey,
  TemplateGroup,
  TemplateRatings,
  ThemeMode,
  ThemeSettings,
  TicketActivityEntry,
  TicketActivityType,
  TicketEscalation,
  TicketOptOut,
  TicketRootCause,
  TicketRow,
  TicketStatus,
  ToastMessage,
  TeamWorkspaceMeta,
  UploadMergeAnalysis,
  UserWorkspaceBookmark,
  WorkspaceMemberPresence,
  WorkspaceRole,
} from './types/csat';
import {
  applyBackup,
  buildAuditTrailRows,
  buildDailyDigestText,
  buildEmailParts,
  buildFollowupMessage,
  buildMessage,
  buildReminderMessage,
  buildScorecardWorkbookSheets,
  buildWeeklyDigestText,
  canEmail,
  computeUploadMergeDiff,
  describeActiveTicketFilters,
  detectCols,
  detectDateOrder,
  emailsOf,
  fillTemplate,
  filterAndSortTickets,
  findMatchedTicketsForResp,
  findMatches,
  fromIso,
  getDueFollowUpAlerts,
  gVal,
  gvizJsonp,
  makeBackup,
  mergeTicketDatasets,
  nameOf,
  needFu,
  niceName,
  normalizeClientCodeKey,
  normPhone,
  openExternalLink,
  parseCSV,
  parseRespDate,
  phoneOf,
  readJSON,
  respFingerprint,
  sheetRef,
  shrinkImage,
  statusOf,
  suggestRootCauseCategory,
  summaryRows,
  toCSV,
  validPhone,
  writeJSON,
} from './utils/csatHelpers';
import { BannerShowcase } from './components/BannerShowcase';
import { TicketsTab } from './components/TicketsTab';
import { ChartsTab } from './components/ChartsTab';
import { ResponsesTab } from './components/ResponsesTab';
import { TemplateTab } from './components/TemplateTab';
import { PhonesTab } from './components/PhonesTab';
import { GuideTab } from './components/GuideTab';
import { UpdateLogTab } from './components/UpdateLogTab';
import {
  AutoDistributeModal,
  CallResultModal,
  CommandPaletteModal,
  type CommandPaletteActionItem,
  ConfirmDialog,
  DailyDigestModal,
  DistributorHealthModal,
  EscalationModal,
  EscalationMonitorModal,
  FollowUpAgendaModal,
  FormEmbedModal,
  FormResponseNotificationModal,
  PresentationModal,
  PreviewQueueModal,
  RepeatCaseModal,
  ResponseDetailModal,
  RootCauseModal,
  SlaHolidaysModal,
  StorageModal,
  TicketHistoryModal,
  ToastBar,
  UploadMergeModal,
} from './components/Modals';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { TeamCollabModal } from './components/TeamCollabModal';
import { GitHubBannerModal } from './components/GitHubBannerModal';
import {
  DEFAULT_GITHUB_BANNER_CONFIG,
  fetchGitHubFolderImages,
  importGitHubImagesWithToken,
  normalizeGitHubImageUrl,
  type GitHubBannerConfig,
} from './utils/githubBanners';
import {
  cloudSignIn,
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
  onCloudAuthChanged,
} from './utils/googleAuth';
import {
  clearCloudWriteQuotaPausedToday,
  formatCloudError,
  isCloudWriteQuotaPausedToday,
  isQuotaExhaustedError,
  markCloudWriteQuotaPausedToday,
} from './utils/firebase';
import {
  collectTouchedTickets,
  createTeamWorkspace,
  ensureUserProfile,
  fetchWorkspaceDatasetChunks,
  joinTeamWorkspace,
  leaveTeamWorkspace,
  removeWorkspaceMember,
  sanitizeDisplayName,
  sanitizeQuickSnippets,
  sanitizeSlaHolidays,
  subscribeUserBookmarks,
  subscribeWorkspace,
  syncTicketStatesBatch,
  syncWorkspaceDataset,
  syncWorkspaceSettings,
  updateMemberPresence,
  updateMemberRole,
  type TicketSyncInput,
} from './utils/cloudWorkspace';
import {
  createDriveDataset,
  deleteDriveDataset,
  downloadDriveDataset,
  DriveAuthError,
  enableDriveLinkSharing,
  getDriveFileMeta,
  listDriveDatasets,
  listDrivePermissions,
  revokeDrivePermission,
  shareDriveFileWithEmail,
  updateDriveDataset,
  type DriveDatasetPayload,
  type DriveFileItem,
  type DrivePermission,
} from './utils/googleDrive';

const EMPTY_RESP_MAP: RespColMap = {
  ts: -1,
  ticketNo: -1,
  email: -1,
  kode: -1,
  nama: -1,
  alasan: -1,
  saran: -1,
  role: -1,
  beda: -1,
  tahap: -1,
};

const TAB_META: Array<{
  key: TabKey;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    key: 'tickets',
    label: 'Tiket & Kirim WA',
    subtitle: 'Monitoring tiket CSAT, tindak lanjut WhatsApp, dan follow-up email',
    icon: MessageSquare,
  },
  {
    key: 'chart',
    label: 'Grafik CSAT',
    subtitle: 'Analitik rating, perbandingan periode, tren mingguan, dan performa Agent L1',
    icon: BarChart3,
  },
  {
    key: 'resp',
    label: 'Respons Form',
    subtitle: 'Sinkronisasi jawaban Google Form dan pencocokan otomatis ke tiket',
    icon: ClipboardList,
  },
  {
    key: 'tpl',
    label: 'Template WA & Email',
    subtitle: 'Kelola pesan WA awal, pengingat follow-up, dan template email terpisah',
    icon: FileEdit,
  },
  {
    key: 'phone',
    label: 'Nama & Nomor',
    subtitle: 'Koreksi nama requestor dan nomor WhatsApp penerima secara lokal',
    icon: Phone,
  },
  {
    key: 'guide',
    label: 'Panduan',
    subtitle: 'Alur kerja operasional, export laporan, dan keamanan data browser',
    icon: BookOpen,
  },
  {
    key: 'updates',
    label: 'Log Update',
    subtitle: 'Riwayat tanggal dan detail fitur yang diperbarui pada dashboard',
    icon: History,
  },
];

export default function App() {
  /* ===== Core Data & Persistence State ===== */
  const [rows, setRows] = useState<TicketRow[]>(() => {
    const d = readJSON<{ name?: string; rows?: TicketRow[] }>(STORAGE_KEYS.DATA);
    return Array.isArray(d.rows) && d.rows.length ? d.rows : DEFAULT_DATA;
  });

  const [sourceName, setSourceName] = useState<string>(() => {
    const d = readJSON<{ name?: string; rows?: TicketRow[] }>(STORAGE_KEYS.DATA);
    return Array.isArray(d.rows) && d.rows.length ? d.name || 'File upload' : DEFAULT_SOURCE;
  });

  const isCustomData = rows !== DEFAULT_DATA;

  const [sent, setSent] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(STORAGE_KEYS.SENT)
  );
  const [statuses, setStatuses] = useState<Record<string, TicketStatus>>(() =>
    readJSON<Record<string, TicketStatus>>(STORAGE_KEYS.STATUS)
  );
  const [notes, setNotes] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(STORAGE_KEYS.NOTE)
  );
  const [via, setVia] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(STORAGE_KEYS.VIA)
  );
  const [phones, setPhones] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(STORAGE_KEYS.PHONE)
  );
  const [names, setNames] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(STORAGE_KEYS.NAME)
  );
  const [clientContacts, setClientContacts] = useState<Record<string, ClientContactOverride>>(() =>
    readJSON<Record<string, ClientContactOverride>>(STORAGE_KEYS.CLIENT_CONTACTS)
  );
  const [assignees, setAssignees] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(STORAGE_KEYS.ASSIGNEE)
  );
  const [localPicName, setLocalPicName] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.PIC_NAME) || '';
    } catch {
      return '';
    }
  });
  const [escalations, setEscalations] = useState<Record<string, TicketEscalation>>(() =>
    readJSON<Record<string, TicketEscalation>>(STORAGE_KEYS.ESCALATIONS)
  );
  const [optOuts, setOptOuts] = useState<Record<string, TicketOptOut>>(() =>
    readJSON<Record<string, TicketOptOut>>(STORAGE_KEYS.OPTOUTS)
  );
  const [rootCauses, setRootCauses] = useState<Record<string, TicketRootCause>>(() =>
    readJSON<Record<string, TicketRootCause>>(STORAGE_KEYS.ROOT_CAUSES)
  );
  const [history, setHistory] = useState<Record<string, TicketActivityEntry[]>>(() =>
    readJSON<Record<string, TicketActivityEntry[]>>(STORAGE_KEYS.HISTORY)
  );
  const [template, setTemplate] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.TPL) || DEFAULT_TEMPLATE;
    } catch {
      return DEFAULT_TEMPLATE;
    }
  });
  const [tplR, setTplR] = useState<TemplateRatings>(() => {
    const stored = readJSON<Partial<TemplateRatings>>(STORAGE_KEYS.TPL_R);
    return { low: stored.low || '', mid: stored.mid || '' };
  });
  const [tplFollowup, setTplFollowup] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.TPL_FU) || DEFAULT_FOLLOWUP_TEMPLATE;
    } catch {
      return DEFAULT_FOLLOWUP_TEMPLATE;
    }
  });
  const [tplReminder, setTplReminder] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.TPL_REMINDER) || DEFAULT_REMINDER_TEMPLATE;
    } catch {
      return DEFAULT_REMINDER_TEMPLATE;
    }
  });
  const [tplEmail, setTplEmail] = useState<EmailTemplateSettings>(() => {
    try {
      return {
        subject: localStorage.getItem(STORAGE_KEYS.TPL_EMAIL_SUBJ) || DEFAULT_EMAIL_SUBJECT,
        body: localStorage.getItem(STORAGE_KEYS.TPL_EMAIL_BODY) || DEFAULT_EMAIL_BODY,
      };
    } catch {
      return {
        subject: DEFAULT_EMAIL_SUBJECT,
        body: DEFAULT_EMAIL_BODY,
      };
    }
  });

  const [quickSnippets, setQuickSnippets] = useState<QuickWaSnippet[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.QUICK_SNIPPETS);
      if (!raw) return QUICK_WA_SNIPPETS;
      const parsed = JSON.parse(raw);
      const clean = sanitizeQuickSnippets(parsed);
      return clean.length > 0 ? clean : QUICK_WA_SNIPPETS;
    } catch {
      return QUICK_WA_SNIPPETS;
    }
  });

  const [banners, setBanners] = useState<string[]>(() => {
    try {
      const b = JSON.parse(localStorage.getItem(STORAGE_KEYS.BANNER) || '[]');
      return Array.isArray(b)
        ? b.filter((u) => typeof u === 'string' && /^data:image\/jpeg;base64,/.test(u))
        : [];
    } catch {
      return [];
    }
  });

  const [githubBannerConfig, setGithubBannerConfig] = useState<GitHubBannerConfig>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.GITHUB_BANNERS);
      if (!raw) return DEFAULT_GITHUB_BANNER_CONFIG;
      const stored = JSON.parse(raw) as Partial<GitHubBannerConfig>;
      return {
        folderUrl: typeof stored.folderUrl === 'string' ? stored.folderUrl : '',
        urls: Array.isArray(stored.urls)
          ? stored.urls.filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u))
          : DEFAULT_GITHUB_BANNER_CONFIG.urls,
        includeDefault: typeof stored.includeDefault === 'boolean' ? stored.includeDefault : true,
        lastSynced: typeof stored.lastSynced === 'string' ? stored.lastSynced : undefined,
      };
    } catch {
      return DEFAULT_GITHUB_BANNER_CONFIG;
    }
  });
  const [githubBannerOpen, setGithubBannerOpen] = useState(false);
  const [isSyncingGitHub, setIsSyncingGitHub] = useState(false);
  const [githubBannerError, setGithubBannerError] = useState<string | null>(null);

  const [theme, setTheme] = useState<ThemeSettings>(() => {
    const stored = readJSON<Partial<ThemeSettings>>(STORAGE_KEYS.THEME);
    return {
      mode: stored.mode === 'light' || stored.mode === 'dark' || stored.mode === 'auto' ? stored.mode : 'auto',
      accent:
        stored.accent === 'wa' ||
        stored.accent === 'biru' ||
        stored.accent === 'ungu' ||
        stored.accent === 'oranye' ||
        stored.accent === 'merah'
          ? stored.accent
          : 'wa',
      layout:
        stored.layout === 'topnav' || stored.layout === 'compact' ? stored.layout : 'sidebar',
    };
  });

  const [target, setTarget] = useState<number>(() => {
    try {
      const t = Number(localStorage.getItem(STORAGE_KEYS.TARGET));
      return t >= 1 && t <= 5 ? t : 4;
    } catch {
      return 4;
    }
  });

  const [fuDaysThreshold, setFuDaysThreshold] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEYS.FU_DAYS));
      return v >= 1 && v <= 30 ? v : 2;
    } catch {
      return 2;
    }
  });

  const [slaHoursThreshold, setSlaHoursThreshold] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEYS.SLA_HOURS));
      return v >= 1 && v <= 168 ? v : 24;
    } catch {
      return 24;
    }
  });

  const [slaRating1Hours, setSlaRating1Hours] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEYS.SLA_R1_HOURS));
      return v >= 1 && v <= 168 ? v : DEFAULT_SLA_RATING1_HOURS;
    } catch {
      return DEFAULT_SLA_RATING1_HOURS;
    }
  });

  const [slaWorkingHoursOnly, setSlaWorkingHoursOnly] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.SLA_WORK_HOURS) !== '0';
    } catch {
      return true;
    }
  });
  const [slaHolidays, setSlaHolidays] = useState<string[]>(() => {
    const raw = readJSON<unknown>(STORAGE_KEYS.SLA_HOLIDAYS);
    return Array.isArray(raw) ? sanitizeSlaHolidays(raw as string[]) : [];
  });

  const [followUpDue, setFollowUpDue] = useState<Record<string, string>>(() =>
    readJSON<Record<string, string>>(STORAGE_KEYS.FU_SCHEDULE)
  );
  const [dueTickMs, setDueTickMs] = useState(() => Date.now());
  const [dueBannerDismissed, setDueBannerDismissed] = useState(false);
  const seenDueKeysRef = useRef<Set<string> | null>(null);

  const [periodSnapshots, setPeriodSnapshots] = useState<PeriodSnapshot[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SNAPSHOTS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as PeriodSnapshot[]) : [];
    } catch {
      return [];
    }
  });

  const [pageSize, setPageSize] = useState<number>(() => {
    try {
      const v = Number(localStorage.getItem(STORAGE_KEYS.PAGE_SIZE));
      return v >= 10 && v % 10 === 0 && v <= 100 ? v : 10;
    } catch {
      return 10;
    }
  });

  /* ===== UI & Navigation State ===== */
  const [activeTab, setActiveTab] = useState<TabKey>('tickets');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const [appearanceMenuOpen, setAppearanceMenuOpen] = useState(false);
  const dataMenuRef = useRef<HTMLDivElement | null>(null);
  const appearanceMenuRef = useRef<HTMLDivElement | null>(null);
  const [truncateCase, setTruncateCase] = useState(true);
  const [maxCaseLen, setMaxCaseLen] = useState(350);

  // Shared Ticket Filter & Sort state (synced between TicketsTab and PhonesTab)
  const [ticketSearch, setTicketSearch] = useState('');
  const [debouncedTicketSearch, setDebouncedTicketSearch] = useState('');
  const [ticketRatings, setTicketRatings] = useState<string[]>([]);
  const [ticketStatuses, setTicketStatuses] = useState<string[]>([]);
  const [ticketAgents, setTicketAgents] = useState<string[]>([]);
  const [ticketPic, setTicketPic] = useState('');
  const [ticketDateFrom, setTicketDateFrom] = useState('');
  const [ticketDateTo, setTicketDateTo] = useState('');
  const [ticketSortKey, setTicketSortKey] = useState<SortKey>('');
  const [ticketSortDir, setTicketSortDir] = useState<1 | -1>(1);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedTicketSearch(ticketSearch.trim().toLowerCase());
    }, 150);
    return () => clearTimeout(t);
  }, [ticketSearch]);

  const activeTicketFilterLabels = useMemo(
    () =>
      describeActiveTicketFilters(
        debouncedTicketSearch,
        ticketRatings,
        ticketStatuses,
        ticketAgents,
        ticketDateFrom,
        ticketDateTo,
        ticketPic
      ),
    [
      debouncedTicketSearch,
      ticketRatings,
      ticketStatuses,
      ticketAgents,
      ticketDateFrom,
      ticketDateTo,
      ticketPic,
    ]
  );

  const handleClearTicketFilters = useCallback(() => {
    setTicketSearch('');
    setDebouncedTicketSearch('');
    setTicketRatings([]);
    setTicketStatuses([]);
    setTicketAgents([]);
    setTicketPic('');
    setTicketDateFrom('');
    setTicketDateTo('');
  }, []);

  // Saved Filter Views (v3.3)
  const [savedViews, setSavedViews] = useState<SavedFilterView[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SAVED_FILTER_VIEWS);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SavedFilterView[]) : [];
    } catch {
      return [];
    }
  });

  const persistSavedViews = useCallback((next: SavedFilterView[]) => {
    setSavedViews(next);
    writeJSON(STORAGE_KEYS.SAVED_FILTER_VIEWS, next);
  }, []);

  const handleSaveFilterView = useCallback(
    (name: string) => {
      const cleanName = name.trim();
      if (!cleanName) return;
      const nowLabel = new Date().toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
      });
      const entry: SavedFilterView = {
        id: `view-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
        name: cleanName,
        search: ticketSearch,
        ratings: [...ticketRatings],
        statuses: [...ticketStatuses],
        agents: [...ticketAgents],
        pic: ticketPic,
        dateFrom: ticketDateFrom,
        dateTo: ticketDateTo,
        sortKey: ticketSortKey,
        sortDir: ticketSortDir,
        createdAt: nowLabel,
      };
      const next = [entry, ...savedViews.filter((v) => v.name.toLowerCase() !== cleanName.toLowerCase())].slice(0, 12);
      persistSavedViews(next);
      notify(`View filter "${cleanName}" disimpan`, 'success');
    },
    [
      ticketSearch,
      ticketRatings,
      ticketStatuses,
      ticketAgents,
      ticketPic,
      ticketDateFrom,
      ticketDateTo,
      ticketSortKey,
      ticketSortDir,
      savedViews,
      persistSavedViews,
    ]
  );

  const handleDeleteFilterView = useCallback(
    (id: string) => {
      const next = savedViews.filter((v) => v.id !== id);
      persistSavedViews(next);
    },
    [savedViews, persistSavedViews]
  );

  const handleApplyFilterView = useCallback((view: SavedFilterView) => {
    setTicketSearch(view.search || '');
    setDebouncedTicketSearch((view.search || '').trim().toLowerCase());
    setTicketRatings(Array.isArray(view.ratings) ? view.ratings : []);
    setTicketStatuses(Array.isArray(view.statuses) ? view.statuses : []);
    setTicketAgents(Array.isArray(view.agents) ? view.agents : []);
    setTicketPic(view.pic || '');
    setTicketDateFrom(view.dateFrom || '');
    setTicketDateTo(view.dateTo || '');
    setTicketSortKey(view.sortKey || '');
    setTicketSortDir(view.sortDir === -1 ? -1 : 1);
  }, []);

  // Chart Period state (shared with Presentation Mode & Export Summary)
  const [chartPreset, setChartPreset] = useState<PeriodPreset>('all');
  const [chartFrom, setChartFrom] = useState('');
  const [chartTo, setChartTo] = useState('');
  const chartPeriod = useMemo(() => {
    const a = fromIso(chartFrom);
    const b = fromIso(chartTo);
    return a && b && a <= b ? { a, b } : null;
  }, [chartFrom, chartTo]);

  const [formUrl, setFormUrl] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.FORM_URL);
      return normalizeFormUrl(saved || FORM_URL);
    } catch {
      return FORM_URL;
    }
  });

  // Responses Form state
  const [respUrl, setRespUrl] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.RESP_URL);
      const resolved = normalizeRespSheetUrl(saved || RESP_DEFAULT_URL);
      if (saved && saved !== resolved) {
        localStorage.setItem(STORAGE_KEYS.RESP_URL, resolved);
      }
      return resolved;
    } catch {
      return RESP_DEFAULT_URL;
    }
  });
  const [resp, setResp] = useState<FormResponse[]>([]);
  const [respCols, setRespCols] = useState<string[]>([]);
  const [respMap, setRespMap] = useState<RespColMap>(EMPTY_RESP_MAP);
  const [respStatusMsg, setRespStatusMsg] = useState('');
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);
  const [seenRespKeys, setSeenRespKeys] = useState<string[]>(() => {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.SEEN_RESP) || '[]');
      return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const seenRespKeysRef = useRef<string[]>(seenRespKeys);
  useEffect(() => {
    seenRespKeysRef.current = seenRespKeys;
  }, [seenRespKeys]);
  const [respNotifOpen, setRespNotifOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [lastSheetSyncAt, setLastSheetSyncAt] = useState('');
  const [respPollSec, setRespPollSec] = useState<RespPollIntervalSec>(() => {
    try {
      const n = Number(localStorage.getItem(STORAGE_KEYS.RESP_POLL_INTERVAL));
      if (n === 0 || n === 120 || n === 180 || n === 300 || n === 600) return n;
      return 180;
    } catch {
      return 180;
    }
  });
  const handleChangeRespPollSec = useCallback((sec: RespPollIntervalSec) => {
    setRespPollSec(sec);
    try {
      localStorage.setItem(STORAGE_KEYS.RESP_POLL_INTERVAL, String(sec));
    } catch {
      // ignore
    }
  }, []);
  const [autoMarkResponded, setAutoMarkResponded] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.AUTO_MARK_RESP) !== '0';
    } catch {
      return true;
    }
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const unseenRespSet = useMemo(() => {
    const seen = new Set(seenRespKeys);
    const out = new Set<string>();
    resp.forEach((item) => {
      const fp = respFingerprint(item, respMap);
      if (!seen.has(fp)) out.add(fp);
    });
    return out;
  }, [resp, respMap, seenRespKeys]);

  // Modals & Toasts
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [previewMode, setPreviewMode] = useState<'initial' | 'followup' | 'reminder'>('initial');
  const [queue, setQueue] = useState<{
    list: number[];
    pos: number;
    mode: 'initial' | 'followup' | 'reminder';
  } | null>(null);
  const [detailResp, setDetailResp] = useState<FormResponse | null>(null);
  const [historyRow, setHistoryRow] = useState<TicketRow | null>(null);
  const [callResultTarget, setCallResultTarget] = useState<{
    row: TicketRow;
    phone: string;
  } | null>(null);
  const [formEmbedRow, setFormEmbedRow] = useState<TicketRow | null>(null);
  const [repeatCaseData, setRepeatCaseData] = useState<{
    clientCode: string;
    clientName: string;
    tickets: TicketRow[];
  } | null>(null);
  const [dailyDigestOpen, setDailyDigestOpen] = useState(false);
  const [escalationRow, setEscalationRow] = useState<TicketRow | null>(null);
  const [escalationMonitorOpen, setEscalationMonitorOpen] = useState(false);
  const [autoDistributeOpen, setAutoDistributeOpen] = useState(false);
  const [distributorHealthOpen, setDistributorHealthOpen] = useState(false);
  const [slaHolidaysOpen, setSlaHolidaysOpen] = useState(false);
  const [followUpAgendaOpen, setFollowUpAgendaOpen] = useState(false);
  const [rootCauseTarget, setRootCauseTarget] = useState<TicketRow | null>(null);
  const [browserNotifEnabled, setBrowserNotifEnabled] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem(STORAGE_KEYS.BROWSER_NOTIF) === '1' &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      );
    } catch {
      return false;
    }
  });
  const browserNotifRef = useRef(browserNotifEnabled);
  browserNotifRef.current = browserNotifEnabled;
  const prevRespFingerprintsRef = useRef<Set<string> | null>(null);
  const [pendingUploadMerge, setPendingUploadMerge] = useState<UploadMergeAnalysis | null>(null);
  const [storageOpen, setStorageOpen] = useState(false);
  const [presentOpen, setPresentOpen] = useState(false);
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Google Drive Auth & Cloud Storage State
  const [driveOpen, setDriveOpen] = useState(false);
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [needsDriveAuth, setNeedsDriveAuth] = useState(true);
  const [isLoggingInDrive, setIsLoggingInDrive] = useState(false);
  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [isLoadingDrive, setIsLoadingDrive] = useState(false);
  const [isSavingDrive, setIsSavingDrive] = useState(false);
  const [activeDriveFileId, setActiveDriveFileId] = useState<string | null>(null);
  const [driveError, setDriveError] = useState<string | null>(null);
  const [sharingFile, setSharingFile] = useState<DriveFileItem | null>(null);
  const [sharePermissions, setSharePermissions] = useState<DrivePermission[]>([]);
  const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
  const [syncedFingerprint, setSyncedFingerprint] = useState<string | null>(null);
  const [lastDriveSyncAt, setLastDriveSyncAt] = useState<Date | null>(null);
  const justSyncedRef = useRef(false);

  // Real-Time Multi-User Cloud Collaboration State (Firestore)
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [cloudCollabOpen, setCloudCollabOpen] = useState(false);
  const [isSigningInCloud, setIsSigningInCloud] = useState(false);
  const [isBusyCloud, setIsBusyCloud] = useState(false);
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [activeWorkspaceId, setActiveWorkspaceId] = useState<string | null>(null);
  const [activeWorkspaceMeta, setActiveWorkspaceMeta] = useState<TeamWorkspaceMeta | null>(null);
  const [workspaceMembers, setWorkspaceMembers] = useState<WorkspaceMemberPresence[]>([]);
  const [workspaceBookmarks, setWorkspaceBookmarks] = useState<UserWorkspaceBookmark[]>([]);
  const [cloudQuotaPaused, setCloudQuotaPaused] = useState<boolean>(() =>
    isCloudWriteQuotaPausedToday()
  );
  const loadedDatasetVersionRef = useRef<number>(-1);
  const remoteNotifyCooldownRef = useRef<number>(0);
  const noteSyncTimersRef = useRef<Record<string, number>>({});
  const lastPresenceWriteRef = useRef<{ wsId: string; tab: TabKey; at: number }>({
    wsId: '',
    tab: 'tickets',
    at: 0,
  });

  const currentActorName = useMemo(() => {
    if (cloudUser) return sanitizeDisplayName(cloudUser);
    if (googleUser) return googleUser.displayName || googleUser.email?.split('@')[0] || 'Saya';
    return localPicName.trim() || 'Saya';
  }, [cloudUser, googleUser, localPicName]);

  const teamMemberNames = useMemo(
    () => workspaceMembers.map((m) => m.displayName).filter(Boolean),
    [workspaceMembers]
  );

  const assigneesRef = useRef(assignees);
  assigneesRef.current = assignees;
  const followUpDueRef = useRef(followUpDue);
  followUpDueRef.current = followUpDue;
  const escalationsRef = useRef(escalations);
  escalationsRef.current = escalations;
  const optOutsRef = useRef(optOuts);
  optOutsRef.current = optOuts;
  const rootCausesRef = useRef(rootCauses);
  rootCausesRef.current = rootCauses;

  const filteredTicketItems = useMemo(
    () =>
      filterAndSortTickets({
        rows,
        search: debouncedTicketSearch,
        selectedRatings: ticketRatings,
        selectedStatuses: ticketStatuses,
        selectedAgents: ticketAgents,
        selectedPic: ticketPic,
        dateFrom: ticketDateFrom,
        dateTo: ticketDateTo,
        sortKey: ticketSortKey,
        sortDir: ticketSortDir,
        names,
        phones,
        notes,
        statuses,
        sent,
        fuDaysThreshold,
        slaHoursThreshold,
        slaRating1Hours,
        followUpDue,
        slaWorkingHoursOnly,
        slaHolidays,
        clientContacts,
        assignees,
        currentActorName,
        escalations,
        optOuts,
        rootCauses,
      }),
    [
      rows,
      debouncedTicketSearch,
      ticketRatings,
      ticketStatuses,
      ticketAgents,
      ticketPic,
      ticketDateFrom,
      ticketDateTo,
      ticketSortKey,
      ticketSortDir,
      names,
      phones,
      notes,
      statuses,
      sent,
      fuDaysThreshold,
      slaHoursThreshold,
      slaRating1Hours,
      followUpDue,
      slaWorkingHoursOnly,
      slaHolidays,
      clientContacts,
      assignees,
      currentActorName,
      escalations,
      optOuts,
      rootCauses,
    ]
  );

  const dueAlerts = useMemo(() => {
    void dueTickMs;
    return getDueFollowUpAlerts({
      rows,
      statuses,
      sent,
      followUpDue,
      optOuts,
      names,
      clientContacts,
      assignees,
    });
  }, [rows, statuses, sent, followUpDue, optOuts, names, clientContacts, assignees, dueTickMs]);

  // Real-time WIB clock
  const [clockText, setClockText] = useState('');

  // File refs
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const bannerInputRef = useRef<HTMLInputElement | null>(null);

  const notify = useCallback(
    (text: string, tone: ToastMessage['tone'] = 'info') => {
      const id = Date.now() + Math.floor(Math.random() * 1000);
      setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2400);
    },
    []
  );

  const sendBrowserNotification = useCallback((title: string, body: string) => {
    if (!browserNotifRef.current) return;
    try {
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;
      new Notification(title, {
        body,
        tag: 'csat-l1dms-notif',
      });
    } catch {
      // Ignore browser/iframe notification restriction
    }
  }, []);

  const layoutMode: LayoutMode = theme.layout || 'sidebar';

  /* ===== Apply Theme & Layout to <html> ===== */
  useEffect(() => {
    writeJSON(STORAGE_KEYS.THEME, theme);
    const apply = () => {
      const sysDark =
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const isDark = theme.mode === 'dark' || (theme.mode === 'auto' && sysDark);
      const root = document.documentElement;
      root.classList.toggle('dark', isDark);
      root.setAttribute('data-accent', theme.accent);
      root.setAttribute('data-layout', theme.layout || 'sidebar');
      root.style.colorScheme = isDark ? 'dark' : 'light';
    };
    apply();
    if (typeof window !== 'undefined' && window.matchMedia) {
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      mq.addEventListener('change', apply);
      return () => mq.removeEventListener('change', apply);
    }
  }, [theme]);

  /* ===== Close Layout Popovers on Outside Click ===== */
  useEffect(() => {
    if (!dataMenuOpen && !appearanceMenuOpen) return;
    const onPointerDown = (e: MouseEvent) => {
      const targetEl = e.target as Node;
      if (dataMenuOpen && dataMenuRef.current && !dataMenuRef.current.contains(targetEl)) {
        setDataMenuOpen(false);
      }
      if (
        appearanceMenuOpen &&
        appearanceMenuRef.current &&
        !appearanceMenuRef.current.contains(targetEl)
      ) {
        setAppearanceMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [dataMenuOpen, appearanceMenuOpen]);

  /* ===== WIB Clock ===== */
  useEffect(() => {
    const dateFmt = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    const timeFmt = new Intl.DateTimeFormat('id-ID', {
      timeZone: 'Asia/Jakarta',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hourCycle: 'h23',
    });
    const tick = () => {
      const d = new Date();
      setClockText(`${dateFmt.format(d)} • ${timeFmt.format(d)} WIB`);
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => {
      setDueTickMs(Date.now());
    }, 30000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const currentKeys = new Set(
      dueAlerts.allDue.map((d) => `${d.ticketNo}|${d.dueStr}|${d.isOverdue ? '1' : '0'}`)
    );
    if (seenDueKeysRef.current === null) {
      seenDueKeysRef.current = currentKeys;
      return;
    }
    const newlyDue = dueAlerts.allDue.filter(
      (d) => !seenDueKeysRef.current!.has(`${d.ticketNo}|${d.dueStr}|${d.isOverdue ? '1' : '0'}`)
    );
    seenDueKeysRef.current = currentKeys;
    if (newlyDue.length > 0) {
      setDueBannerDismissed(false);
      const summary =
        newlyDue.length === 1
          ? `Jadwal follow-up jatuh tempo: ${newlyDue[0].ticketNo} (${newlyDue[0].clientName || newlyDue[0].clientCode})`
          : `${newlyDue.length} jadwal follow-up baru jatuh tempo`;
      notify(summary, 'warning');
      sendBrowserNotification('Jadwal Follow-Up Jatuh Tempo', summary);
    }
  }, [dueAlerts, notify, sendBrowserNotification]);

  /* ===== Global Escape Handler for Modals & Presentation ===== */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (confirmState) {
        setConfirmState(null);
        return;
      }
      if (presentOpen) {
        setPresentOpen(false);
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        return;
      }
      if (detailResp) {
        setDetailResp(null);
        return;
      }
      if (respNotifOpen) {
        setRespNotifOpen(false);
        return;
      }
      if (historyRow) setHistoryRow(null);
      if (escalationRow) setEscalationRow(null);
      if (escalationMonitorOpen) setEscalationMonitorOpen(false);
      if (followUpAgendaOpen) setFollowUpAgendaOpen(false);
      if (rootCauseTarget) setRootCauseTarget(null);
      if (autoDistributeOpen) setAutoDistributeOpen(false);
      if (distributorHealthOpen) setDistributorHealthOpen(false);
      if (slaHolidaysOpen) setSlaHolidaysOpen(false);
      if (storageOpen) setStorageOpen(false);
      if (driveOpen) setDriveOpen(false);
      if (cloudCollabOpen) setCloudCollabOpen(false);
      if (githubBannerOpen) setGithubBannerOpen(false);
      if (dataMenuOpen) setDataMenuOpen(false);
      if (appearanceMenuOpen) setAppearanceMenuOpen(false);
      if (previewIdx !== null) {
        setPreviewIdx(null);
        setQueue(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    confirmState,
    presentOpen,
    detailResp,
    respNotifOpen,
    historyRow,
    escalationRow,
    escalationMonitorOpen,
    followUpAgendaOpen,
    rootCauseTarget,
    autoDistributeOpen,
    distributorHealthOpen,
    slaHolidaysOpen,
    storageOpen,
    driveOpen,
    cloudCollabOpen,
    githubBannerOpen,
    dataMenuOpen,
    appearanceMenuOpen,
    previewIdx,
  ]);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement) {
        // Only close if user exited browser fullscreen manually
        setPresentOpen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  /* ===== Google Auth Listener (Drive + Cloud Collaboration) ===== */
  useEffect(() => {
    const unsubscribe = initAuth(
      (u) => {
        setGoogleUser(u);
        setNeedsDriveAuth(false);
      },
      (u) => {
        setGoogleUser(u);
        setNeedsDriveAuth(true);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    let unsubBookmarks: (() => void) | null = null;
    const unsubAuth = onCloudAuthChanged((user) => {
      if (unsubBookmarks) {
        unsubBookmarks();
        unsubBookmarks = null;
      }
      setCloudUser(user);
      const pausedToday = isCloudWriteQuotaPausedToday();
      setCloudQuotaPaused(pausedToday);
      setCloudError(pausedToday ? formatCloudError('resource-exhausted') : null);
      lastPresenceWriteRef.current = { wsId: '', tab: 'tickets', at: 0 };
      if (!user) {
        setWorkspaceBookmarks([]);
        setActiveWorkspaceId(null);
        setActiveWorkspaceMeta(null);
        setWorkspaceMembers([]);
        loadedDatasetVersionRef.current = -1;
        return;
      }

      unsubBookmarks = subscribeUserBookmarks(
        user.uid,
        (items) => {
          if (active) setWorkspaceBookmarks(items);
        },
        (err) => {
          if (active) setCloudError(formatCloudError(err));
        }
      );

      ensureUserProfile(user)
        .then((savedWsId) => {
          if (active && savedWsId) {
            setActiveWorkspaceId(savedWsId);
          }
        })
        .catch((err) => {
          if (active) setCloudError(formatCloudError(err));
        });
    });

    return () => {
      active = false;
      unsubAuth();
      if (unsubBookmarks) unsubBookmarks();
    };
  }, []);

  useEffect(() => {
    if (!cloudUser || !activeWorkspaceId) {
      setActiveWorkspaceMeta(null);
      setWorkspaceMembers([]);
      loadedDatasetVersionRef.current = -1;
      return;
    }

    let cancelled = false;
    const unsubscribe = subscribeWorkspace(activeWorkspaceId, {
      onWorkspaceMeta: (meta) => {
        if (cancelled) return;
        setActiveWorkspaceMeta(meta);
        setCloudError(null);

        if (meta.target >= 1 && meta.target <= 5) {
          setTarget((prev) => (prev !== meta.target ? meta.target : prev));
          try {
            localStorage.setItem(STORAGE_KEYS.TARGET, String(meta.target));
          } catch {
            // ignore
          }
        }
        if (meta.fuDaysThreshold >= 1 && meta.fuDaysThreshold <= 30) {
          setFuDaysThreshold((prev) =>
            prev !== meta.fuDaysThreshold ? meta.fuDaysThreshold : prev
          );
          try {
            localStorage.setItem(STORAGE_KEYS.FU_DAYS, String(meta.fuDaysThreshold));
          } catch {
            // ignore
          }
        }
        if (meta.slaHoursThreshold >= 1 && meta.slaHoursThreshold <= 168) {
          setSlaHoursThreshold((prev) =>
            prev !== meta.slaHoursThreshold ? meta.slaHoursThreshold : prev
          );
          try {
            localStorage.setItem(STORAGE_KEYS.SLA_HOURS, String(meta.slaHoursThreshold));
          } catch {
            // ignore
          }
        }
        if (
          typeof meta.slaRating1Hours === 'number' &&
          meta.slaRating1Hours >= 1 &&
          meta.slaRating1Hours <= 168
        ) {
          setSlaRating1Hours((prev) =>
            prev !== meta.slaRating1Hours ? meta.slaRating1Hours! : prev
          );
          try {
            localStorage.setItem(STORAGE_KEYS.SLA_R1_HOURS, String(meta.slaRating1Hours));
          } catch {
            // ignore
          }
        }
        if (typeof meta.slaWorkingHoursOnly === 'boolean') {
          setSlaWorkingHoursOnly((prev) =>
            prev !== meta.slaWorkingHoursOnly ? meta.slaWorkingHoursOnly! : prev
          );
          try {
            localStorage.setItem(STORAGE_KEYS.SLA_WORK_HOURS, meta.slaWorkingHoursOnly ? '1' : '0');
          } catch {
            // ignore
          }
        }
        if (Array.isArray(meta.slaHolidays)) {
          const cleanHol = sanitizeSlaHolidays(meta.slaHolidays);
          setSlaHolidays((prev) =>
            JSON.stringify(prev) !== JSON.stringify(cleanHol) ? cleanHol : prev
          );
          writeJSON(STORAGE_KEYS.SLA_HOLIDAYS, cleanHol);
        }
        if (meta.clientContacts && typeof meta.clientContacts === 'object') {
          setClientContacts((prev) =>
            JSON.stringify(prev) !== JSON.stringify(meta.clientContacts)
              ? meta.clientContacts!
              : prev
          );
          writeJSON(STORAGE_KEYS.CLIENT_CONTACTS, meta.clientContacts);
        }
        if (meta.template) {
          setTemplate((prev) => (prev !== meta.template ? meta.template : prev));
        }
        setTplR((prev) =>
          prev.low !== meta.tplLow || prev.mid !== meta.tplMid
            ? { low: meta.tplLow, mid: meta.tplMid }
            : prev
        );
        if (meta.tplFollowup) {
          setTplFollowup((prev) => (prev !== meta.tplFollowup ? meta.tplFollowup : prev));
        }
        if (meta.tplReminder) {
          setTplReminder((prev) => (prev !== meta.tplReminder ? meta.tplReminder! : prev));
        }
        setTplEmail((prev) =>
          prev.subject !== meta.tplEmailSubject || prev.body !== meta.tplEmailBody
            ? {
                subject: meta.tplEmailSubject || DEFAULT_EMAIL_SUBJECT,
                body: meta.tplEmailBody || DEFAULT_EMAIL_BODY,
              }
            : prev
        );
        if (meta.formUrl) {
          const resolvedFormUrl = normalizeFormUrl(meta.formUrl);
          setFormUrl((prev) => (prev !== resolvedFormUrl ? resolvedFormUrl : prev));
        }
        if (meta.respUrl) {
          const resolvedRespUrl = normalizeRespSheetUrl(meta.respUrl);
          setRespUrl((prev) => (prev !== resolvedRespUrl ? resolvedRespUrl : prev));
        }
        if (Array.isArray(meta.quickSnippets) && meta.quickSnippets.length > 0) {
          const cleanSnips = sanitizeQuickSnippets(meta.quickSnippets);
          if (cleanSnips.length > 0) {
            setQuickSnippets((prev) =>
              JSON.stringify(prev) !== JSON.stringify(cleanSnips) ? cleanSnips : prev
            );
            writeJSON(STORAGE_KEYS.QUICK_SNIPPETS, cleanSnips);
          }
        }

        if (
          meta.datasetVersion > 0 &&
          meta.chunkCount > 0 &&
          meta.datasetVersion !== loadedDatasetVersionRef.current
        ) {
          loadedDatasetVersionRef.current = meta.datasetVersion;
          fetchWorkspaceDatasetChunks(meta.id)
            .then((cloudRows) => {
              if (cancelled || !cloudRows.length) return;
              setRows(cloudRows);
              setSourceName(meta.sourceName);
              writeJSON(STORAGE_KEYS.DATA, {
                name: meta.sourceName,
                rows: cloudRows,
              });
              if (meta.updatedByUid && meta.updatedByUid !== cloudUser.uid) {
                notify(
                  `Dataset diperbarui oleh ${meta.updatedByName}: ${meta.sourceName} (${cloudRows.length} baris)`,
                  'info'
                );
              }
            })
            .catch((err) => {
              if (!cancelled) setCloudError(formatCloudError(err));
            });
        }
      },
      onMembers: (members) => {
        if (!cancelled) setWorkspaceMembers(members);
      },
      onTickets: (ticketDocs, remoteChanges) => {
        if (cancelled) return;
        const nextStatuses: Record<string, TicketStatus> = {};
        const nextNotes: Record<string, string> = {};
        const nextSent: Record<string, string> = {};
        const nextVia: Record<string, string> = {};
        const nextPhones: Record<string, string> = {};
        const nextNames: Record<string, string> = {};
        const nextAssignees: Record<string, string> = {};
        const nextFollowUpDue: Record<string, string> = {};
        const nextEscalations: Record<string, TicketEscalation> = {};
        const nextOptOuts: Record<string, TicketOptOut> = {};
        const nextRootCauses: Record<string, TicketRootCause> = {};
        const nextHistory: Record<string, TicketActivityEntry[]> = {};

        ticketDocs.forEach((docItem) => {
          const k = docItem.ticketNo;
          if (!k) return;
          if (docItem.status && docItem.status !== 'Belum') nextStatuses[k] = docItem.status;
          else if (docItem.status === 'Belum' && docItem.history.length > 0) {
            nextStatuses[k] = 'Belum';
          }
          if (docItem.note.trim()) nextNotes[k] = docItem.note;
          if (docItem.sentAt) nextSent[k] = docItem.sentAt;
          if (docItem.via === 'email') nextVia[k] = 'email';
          if (docItem.phoneOverride) nextPhones[k] = docItem.phoneOverride;
          if (docItem.nameOverride) nextNames[k] = docItem.nameOverride;
          if (docItem.assignee && docItem.assignee.trim()) nextAssignees[k] = docItem.assignee.trim();
          if (docItem.followUpDue && docItem.followUpDue.trim()) {
            nextFollowUpDue[k] = docItem.followUpDue.trim();
          }
          if (docItem.escalation) nextEscalations[k] = docItem.escalation;
          if (docItem.optOut) nextOptOuts[k] = docItem.optOut;
          if (docItem.rootCause) nextRootCauses[k] = docItem.rootCause;
          if (docItem.history.length > 0) nextHistory[k] = docItem.history;
        });

        setStatuses(nextStatuses);
        setNotes(nextNotes);
        setSent(nextSent);
        setVia(nextVia);
        setPhones(nextPhones);
        setNames(nextNames);
        setAssignees(nextAssignees);
        setFollowUpDue(nextFollowUpDue);
        setEscalations(nextEscalations);
        setOptOuts(nextOptOuts);
        setRootCauses(nextRootCauses);
        setHistory(nextHistory);

        writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
        writeJSON(STORAGE_KEYS.NOTE, nextNotes);
        writeJSON(STORAGE_KEYS.SENT, nextSent);
        writeJSON(STORAGE_KEYS.VIA, nextVia);
        writeJSON(STORAGE_KEYS.PHONE, nextPhones);
        writeJSON(STORAGE_KEYS.NAME, nextNames);
        writeJSON(STORAGE_KEYS.ASSIGNEE, nextAssignees);
        writeJSON(STORAGE_KEYS.FU_SCHEDULE, nextFollowUpDue);
        writeJSON(STORAGE_KEYS.ESCALATIONS, nextEscalations);
        writeJSON(STORAGE_KEYS.OPTOUTS, nextOptOuts);
        writeJSON(STORAGE_KEYS.ROOT_CAUSES, nextRootCauses);
        writeJSON(STORAGE_KEYS.HISTORY, nextHistory);

        const foreign = remoteChanges.filter(
          (c) => c.updatedByUid && c.updatedByUid !== cloudUser.uid
        );
        if (foreign.length > 0 && Date.now() - remoteNotifyCooldownRef.current > 3500) {
          remoteNotifyCooldownRef.current = Date.now();
          const actor = foreign[0].updatedByName || 'Rekan tim';
          notify(
            foreign.length === 1
              ? `Pembaruan real-time oleh ${actor} (${foreign[0].ticketNo})`
              : `${foreign.length} tiket diperbarui real-time oleh ${actor}`,
            'info'
          );
        }
      },
      onError: (err) => {
        if (cancelled) return;
        const msg = formatCloudError(err);
        setCloudError(msg);
        if (/Akses ditolak/i.test(msg)) {
          setActiveWorkspaceId(null);
          setActiveWorkspaceMeta(null);
          ensureUserProfile(cloudUser, '').catch(() => {});
        }
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
      Object.values(noteSyncTimersRef.current).forEach((id) => window.clearTimeout(id));
      noteSyncTimersRef.current = {};
    };
  }, [cloudUser, activeWorkspaceId, notify]);

  const isCloudMember = Boolean(
    cloudUser && workspaceMembers.some((m) => m.uid === cloudUser.uid)
  );
  const isWorkspaceMetaReady = Boolean(
    activeWorkspaceMeta && activeWorkspaceMeta.id === activeWorkspaceId
  );

  const markCloudQuotaHit = useCallback((err: unknown) => {
    if (isQuotaExhaustedError(err)) {
      markCloudWriteQuotaPausedToday();
      setCloudQuotaPaused(true);
    }
    const msg = formatCloudError(err);
    setCloudError(msg);
    return msg;
  }, []);

  const touchCloudPresence = useCallback(
    (tab: TabKey, minIntervalMs = 180_000) => {
      if (
        !cloudUser ||
        !activeWorkspaceId ||
        !isCloudMember ||
        !isWorkspaceMetaReady ||
        cloudQuotaPaused ||
        isCloudWriteQuotaPausedToday()
      ) {
        return;
      }
      if (typeof document !== 'undefined' && document.hidden) return;
      const now = Date.now();
      const prev = lastPresenceWriteRef.current;
      const sameWs = prev.wsId === activeWorkspaceId;
      const sameTab = prev.tab === tab;
      if (sameWs && sameTab && now - prev.at < minIntervalMs) return;
      if (sameWs && !sameTab && now - prev.at < 30_000) return;

      const myMember = workspaceMembers.find((m) => m.uid === cloudUser.uid);
      if (
        myMember?.lastSeenAt &&
        now - myMember.lastSeenAt.getTime() < 180_000 &&
        myMember.activeTab === tab
      ) {
        lastPresenceWriteRef.current = { wsId: activeWorkspaceId, tab, at: now };
        return;
      }

      lastPresenceWriteRef.current = { wsId: activeWorkspaceId, tab, at: now };
      updateMemberPresence(activeWorkspaceId, cloudUser, tab).catch((err) => {
        markCloudQuotaHit(err);
      });
    },
    [
      cloudUser,
      activeWorkspaceId,
      isCloudMember,
      isWorkspaceMetaReady,
      cloudQuotaPaused,
      workspaceMembers,
      markCloudQuotaHit,
    ]
  );

  const selectTab = useCallback(
    (nextTab: TabKey) => {
      setActiveTab(nextTab);
      touchCloudPresence(nextTab, 180_000);
    },
    [touchCloudPresence]
  );

  const openCloudCollabModal = useCallback(() => {
    setCloudCollabOpen(true);
    touchCloudPresence(activeTab, 180_000);
  }, [activeTab, touchCloudPresence]);

  const handleRetryCloudSync = useCallback(() => {
    clearCloudWriteQuotaPausedToday();
    setCloudQuotaPaused(false);
    setCloudError(null);
    notify('Sinkronisasi tulis Cloud diaktifkan kembali', 'info');
  }, [notify]);

  const pushTicketsToCloud = useCallback(
    (items: TicketSyncInput[]) => {
      if (
        !cloudUser ||
        !activeWorkspaceId ||
        !items.length ||
        cloudQuotaPaused ||
        isCloudWriteQuotaPausedToday()
      ) {
        return;
      }
      syncTicketStatesBatch(activeWorkspaceId, cloudUser, items).catch((err) => {
        const msg = markCloudQuotaHit(err);
        notify(`Gagal sinkron ke Cloud: ${msg}`, 'error');
      });
    },
    [cloudUser, activeWorkspaceId, cloudQuotaPaused, markCloudQuotaHit, notify]
  );

  const handleCloudSignIn = async () => {
    setIsSigningInCloud(true);
    setCloudError(null);
    try {
      const user = await cloudSignIn();
      if (user) {
        setCloudUser(user);
        notify(`Masuk Cloud sebagai ${sanitizeDisplayName(user)}`, 'success');
      }
    } catch (err) {
      const msg = formatCloudError(err);
      setCloudError(msg);
      notify(msg, 'error');
    } finally {
      setIsSigningInCloud(false);
    }
  };

  const handleCloudSignOut = async () => {
    await logout();
    setCloudUser(null);
    setGoogleUser(null);
    setNeedsDriveAuth(true);
    setActiveWorkspaceId(null);
    setActiveWorkspaceMeta(null);
    setWorkspaceMembers([]);
    setWorkspaceBookmarks([]);
    loadedDatasetVersionRef.current = -1;
    notify('Keluar dari sesi akun Google', 'info');
  };

  const handleCreateCloudWorkspace = async (params: {
    name: string;
    workspaceId: string;
    joinCode: string;
    carryLocalData: boolean;
  }) => {
    if (!cloudUser) return;
    setIsBusyCloud(true);
    setCloudError(null);
    try {
      await createTeamWorkspace({
        user: cloudUser,
        workspaceId: params.workspaceId,
        name: params.name,
        joinCode: params.joinCode,
        sourceName,
        rows,
        target,
        fuDaysThreshold,
        slaHoursThreshold,
        slaRating1Hours,
        slaWorkingHoursOnly,
        slaHolidays,
        clientContacts,
        template,
        tplLow: tplR.low,
        tplMid: tplR.mid,
        tplFollowup,
        tplReminder,
        tplEmailSubject: tplEmail.subject,
        tplEmailBody: tplEmail.body,
        quickSnippets,
        formUrl,
        respUrl,
        statuses,
        notes,
        sent,
        via,
        phones,
        names,
        assignees,
        followUpDue,
        escalations,
        optOuts,
        rootCauses,
        history,
        carryLocalData: params.carryLocalData,
      });
      loadedDatasetVersionRef.current = params.carryLocalData && rows.length ? 1 : 0;
      setActiveWorkspaceId(params.workspaceId.trim());
      notify(`Ruang kerja "${params.name}" aktif & tersinkron real-time`, 'success');
    } catch (err) {
      const msg = markCloudQuotaHit(err);
      notify(msg, 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handleJoinCloudWorkspace = async (workspaceId: string, joinCode: string) => {
    if (!cloudUser) return;
    setIsBusyCloud(true);
    setCloudError(null);
    try {
      const meta = await joinTeamWorkspace(cloudUser, workspaceId, joinCode);
      loadedDatasetVersionRef.current = -1;
      setActiveWorkspaceId(meta.id);
      notify(`Bergabung ke ruang kerja "${meta.name}"`, 'success');
    } catch (err) {
      const msg = markCloudQuotaHit(err);
      notify(msg, 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handleSelectCloudWorkspace = async (workspaceId: string) => {
    if (!cloudUser) return;
    setIsBusyCloud(true);
    setCloudError(null);
    try {
      loadedDatasetVersionRef.current = -1;
      await ensureUserProfile(cloudUser, workspaceId);
      setActiveWorkspaceId(workspaceId);
      notify('Menghubungkan ke ruang kerja tim…', 'info');
    } catch (err) {
      const msg = markCloudQuotaHit(err);
      notify(msg, 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handleDisconnectCloudWorkspace = async () => {
    if (!cloudUser) return;
    setIsBusyCloud(true);
    try {
      await ensureUserProfile(cloudUser, '');
      setActiveWorkspaceId(null);
      setActiveWorkspaceMeta(null);
      setWorkspaceMembers([]);
      loadedDatasetVersionRef.current = -1;
      notify('Koneksi ruang kerja ditutup sementara (data tetap tersimpan di Cloud)', 'info');
    } catch (err) {
      notify(markCloudQuotaHit(err), 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handleLeaveCloudWorkspace = (workspaceId: string, isOwnerUser: boolean) => {
    setConfirmState({
      title: 'Tinggalkan Ruang Kerja Tim',
      message: 'Anda tidak lagi akan menerima pembaruan real-time dari ruang kerja ini hingga bergabung kembali dengan kode gabung. Lanjutkan?',
      confirmLabel: 'Tinggalkan',
      destructive: true,
      onConfirm: async () => {
        if (!cloudUser) return;
        setIsBusyCloud(true);
        try {
          await leaveTeamWorkspace(cloudUser, workspaceId, isOwnerUser);
          setActiveWorkspaceId(null);
          setActiveWorkspaceMeta(null);
          setWorkspaceMembers([]);
          loadedDatasetVersionRef.current = -1;
          notify('Anda telah keluar dari ruang kerja tim', 'info');
        } catch (err) {
          notify(markCloudQuotaHit(err), 'error');
        } finally {
          setIsBusyCloud(false);
        }
      },
    });
  };

  const handlePushLocalDatasetToCloud = async () => {
    if (!cloudUser || !activeWorkspaceMeta) return;
    setIsBusyCloud(true);
    setCloudError(null);
    try {
      const nextVer = await syncWorkspaceDataset(
        activeWorkspaceMeta.id,
        cloudUser,
        sourceName,
        rows,
        activeWorkspaceMeta.chunkCount,
        activeWorkspaceMeta.datasetVersion
      );
      loadedDatasetVersionRef.current = nextVer;
      notify(`Dataset "${sourceName}" (${rows.length} baris) disinkronkan ke tim`, 'success');
    } catch (err) {
      const msg = markCloudQuotaHit(err);
      notify(msg, 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handlePushLocalStateToCloud = async () => {
    if (!cloudUser || !activeWorkspaceMeta) return;
    setIsBusyCloud(true);
    setCloudError(null);
    try {
      const touched = collectTouchedTickets(
        activeWorkspaceMeta.id,
        cloudUser,
        rows,
        statuses,
        notes,
        sent,
        via,
        phones,
        names,
        history,
        assignees,
        followUpDue,
        escalations,
        optOuts,
        rootCauses
      );
      if (touched.length > 0) {
        await syncTicketStatesBatch(activeWorkspaceMeta.id, cloudUser, touched);
      }
      await syncWorkspaceSettings(activeWorkspaceMeta.id, cloudUser, {
        target,
        fuDaysThreshold,
        slaHoursThreshold,
        slaRating1Hours,
        slaWorkingHoursOnly,
        slaHolidays,
        clientContacts,
        template,
        tplLow: tplR.low,
        tplMid: tplR.mid,
        tplFollowup,
        tplReminder,
        tplEmailSubject: tplEmail.subject,
        tplEmailBody: tplEmail.body,
        quickSnippets,
        formUrl,
        respUrl,
      });
      notify(`${touched.length} tiket & pengaturan lokal digabungkan ke Cloud`, 'success');
    } catch (err) {
      const msg = markCloudQuotaHit(err);
      notify(msg, 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handleUpdateCloudWorkspaceInfo = async (name: string, joinCode: string) => {
    if (!cloudUser || !activeWorkspaceMeta) return;
    setIsBusyCloud(true);
    setCloudError(null);
    try {
      await syncWorkspaceSettings(activeWorkspaceMeta.id, cloudUser, { name, joinCode });
      notify('Pengaturan ruang kerja disimpan', 'success');
    } catch (err) {
      const msg = markCloudQuotaHit(err);
      notify(msg, 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handleChangeCloudMemberRole = async (memberUid: string, role: WorkspaceRole) => {
    if (!activeWorkspaceMeta) return;
    setIsBusyCloud(true);
    try {
      await updateMemberRole(activeWorkspaceMeta.id, memberUid, role);
      notify(`Peran anggota diperbarui menjadi ${role === 'leader' ? 'Leader' : 'PIC'}`, 'success');
    } catch (err) {
      notify(markCloudQuotaHit(err), 'error');
    } finally {
      setIsBusyCloud(false);
    }
  };

  const handleRemoveCloudMember = (member: WorkspaceMemberPresence) => {
    if (!activeWorkspaceMeta) return;
    setConfirmState({
      title: 'Keluarkan Anggota Tim',
      message: `Keluarkan ${member.displayName} dari ruang kerja "${activeWorkspaceMeta.name}"?`,
      confirmLabel: 'Keluarkan',
      destructive: true,
      onConfirm: async () => {
        setIsBusyCloud(true);
        try {
          await removeWorkspaceMember(activeWorkspaceMeta.id, member.uid);
          notify(`${member.displayName} dikeluarkan dari ruang kerja`, 'info');
        } catch (err) {
          notify(markCloudQuotaHit(err), 'error');
        } finally {
          setIsBusyCloud(false);
        }
      },
    });
  };

  const refreshDriveFiles = useCallback(
    async (tokenOverride?: string): Promise<boolean> => {
      const token = tokenOverride || getAccessToken();
      if (!token) {
        setNeedsDriveAuth(true);
        return false;
      }
      setIsLoadingDrive(true);
      try {
        const files = await listDriveDatasets(token);
        setDriveFiles(files);
        setDriveError(null);
        return true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat daftar file Drive';
        if (err instanceof DriveAuthError) {
          setNeedsDriveAuth(true);
          setDriveError(msg);
          logout().catch(() => {});
        } else {
          setDriveError(msg);
        }
        notify(msg, 'error');
        return false;
      } finally {
        setIsLoadingDrive(false);
      }
    },
    [notify]
  );

  const handleDriveSignIn = async () => {
    setIsLoggingInDrive(true);
    setDriveError(null);
    try {
      const res = await googleSignIn();
      if (res) {
        setGoogleUser(res.user);
        setNeedsDriveAuth(false);
        const ok = await refreshDriveFiles(res.accessToken);
        if (ok) {
          notify(`Terhubung ke Google Drive (${res.user.email || 'Google'})`, 'success');
        }
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google';
      setNeedsDriveAuth(true);
      setDriveError(msg);
      notify(msg, 'error');
    } finally {
      setIsLoggingInDrive(false);
    }
  };

  const handleDriveSignOut = async () => {
    await logout();
    setGoogleUser(null);
    setNeedsDriveAuth(true);
    setDriveFiles([]);
    setActiveDriveFileId(null);
    setSharingFile(null);
    setSharePermissions([]);
    setLastDriveSyncAt(null);
    setDriveError(null);
    notify('Keluar dari akun Google Drive', 'info');
  };

  const handleSwitchDriveAccount = async () => {
    await logout().catch(() => {});
    setGoogleUser(null);
    setNeedsDriveAuth(true);
    setDriveFiles([]);
    setActiveDriveFileId(null);
    setSharingFile(null);
    setSharePermissions([]);
    setLastDriveSyncAt(null);
    setDriveError(null);
    await handleDriveSignIn();
  };

  const loadShareState = useCallback(
    async (file: DriveFileItem, tokenOverride?: string) => {
      const token = tokenOverride || getAccessToken();
      if (!token) {
        setNeedsDriveAuth(true);
        notify('Sesi berakhir, silakan masuk kembali', 'warning');
        return;
      }
      setIsLoadingPermissions(true);
      try {
        const [perms, freshMeta] = await Promise.all([
          listDrivePermissions(token, file.id),
          getDriveFileMeta(token, file.id),
        ]);
        setSharePermissions(perms);
        setSharingFile(freshMeta);
        setDriveFiles((prev) => prev.map((f) => (f.id === freshMeta.id ? freshMeta : f)));
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat izin berbagi file';
        setDriveError(msg);
        if (err instanceof DriveAuthError) {
          setNeedsDriveAuth(true);
          logout().catch(() => {});
        }
        notify(msg, 'error');
      } finally {
        setIsLoadingPermissions(false);
      }
    },
    [notify]
  );

  const handleOpenShare = (file: DriveFileItem) => {
    if (sharingFile?.id === file.id) {
      setSharingFile(null);
      setSharePermissions([]);
      return;
    }
    setSharingFile(file);
    setSharePermissions([]);
    loadShareState(file);
  };

  const handleShareEmail = (
    file: DriveFileItem,
    email: string,
    role: 'reader' | 'writer'
  ) => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      notify('Alamat email Google tidak valid', 'warning');
      return;
    }
    setConfirmState({
      title: 'Bagikan File Google Drive',
      message: `Bagikan file "${file.name}" ke ${email} sebagai ${
        role === 'writer' ? 'Editor (bisa mengubah)' : 'Viewer (lihat & unduh)'
      }? Google akan mengirim notifikasi email ke penerima.`,
      confirmLabel: 'Ya, Bagikan',
      onConfirm: async () => {
        const token = getAccessToken();
        if (!token) {
          setNeedsDriveAuth(true);
          notify('Sesi berakhir, silakan masuk kembali', 'warning');
          return;
        }
        setIsSavingDrive(true);
        setDriveError(null);
        try {
          await shareDriveFileWithEmail(token, file.id, email, role);
          notify(`File "${file.name}" dibagikan ke ${email}`, 'success');
          await loadShareState(file, token);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal membagikan file Drive';
          setDriveError(msg);
          if (err instanceof DriveAuthError) {
            setNeedsDriveAuth(true);
            logout().catch(() => {});
          }
          notify(msg, 'error');
        } finally {
          setIsSavingDrive(false);
        }
      },
    });
  };

  const handleEnablePublicLink = (file: DriveFileItem) => {
    setConfirmState({
      title: 'Aktifkan Link Publik Google Drive',
      message: `Siapa saja yang memiliki link akan dapat melihat dan mengunduh file "${file.name}" (Viewer). Lanjutkan?`,
      confirmLabel: 'Aktifkan Link',
      onConfirm: async () => {
        const token = getAccessToken();
        if (!token) {
          setNeedsDriveAuth(true);
          notify('Sesi berakhir, silakan masuk kembali', 'warning');
          return;
        }
        setIsSavingDrive(true);
        setDriveError(null);
        try {
          await enableDriveLinkSharing(token, file.id, 'reader');
          notify('Link berbagi publik (Viewer) diaktifkan', 'success');
          await loadShareState(file, token);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal mengaktifkan link publik';
          setDriveError(msg);
          if (err instanceof DriveAuthError) {
            setNeedsDriveAuth(true);
            logout().catch(() => {});
          }
          notify(msg, 'error');
        } finally {
          setIsSavingDrive(false);
        }
      },
    });
  };

  const handleRevokePermission = (file: DriveFileItem, perm: DrivePermission) => {
    const label =
      perm.type === 'anyone'
        ? 'akses link publik (Siapa saja yang memiliki link)'
        : `akses untuk ${perm.emailAddress || perm.displayName || perm.type}`;
    setConfirmState({
      title: 'Cabut Akses Berbagi',
      message: `Hapus ${label} dari file "${file.name}"?`,
      confirmLabel: 'Cabut Akses',
      destructive: true,
      onConfirm: async () => {
        const token = getAccessToken();
        if (!token) {
          setNeedsDriveAuth(true);
          notify('Sesi berakhir, silakan masuk kembali', 'warning');
          return;
        }
        setIsSavingDrive(true);
        setDriveError(null);
        try {
          await revokeDrivePermission(token, file.id, perm.id);
          notify('Akses berbagi dicabut', 'info');
          await loadShareState(file, token);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal mencabut akses Drive';
          setDriveError(msg);
          if (err instanceof DriveAuthError) {
            setNeedsDriveAuth(true);
            logout().catch(() => {});
          }
          notify(msg, 'error');
        } finally {
          setIsSavingDrive(false);
        }
      },
    });
  };

  const handleCopyShareLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      notify('Link Google Drive disalin', 'success');
    } catch {
      notify('Gagal menyalin link otomatis; silakan salin manual dari kotak link', 'warning');
    }
  };

  const buildDrivePayload = useCallback(
    (
      includeWorkspace: boolean,
      overrideRows?: TicketRow[],
      overrideSourceName?: string
    ): DriveDatasetPayload => ({
      app: 'csat-l1dms',
      version: 2,
      savedAt: new Date().toISOString(),
      sourceName: overrideSourceName || sourceName,
      rows: overrideRows || rows,
      ...(includeWorkspace
        ? {
            workspace: {
              statuses,
              notes,
              sent,
              via,
              phones,
              names,
              clientContacts,
              assignees,
              escalations,
              optOuts,
              rootCauses,
              template,
              tplR,
              tplFollowup,
              tplReminder,
              tplEmail,
              quickSnippets,
              theme,
              formUrl,
              respUrl,
              target,
              slaHours: slaHoursThreshold,
              slaRating1Hours,
              slaWorkingHoursOnly,
              slaHolidays,
              followUpDue,
              periodSnapshots,
              history,
            },
          }
        : {}),
    }),
    [
      sourceName,
      rows,
      statuses,
      notes,
      sent,
      via,
      phones,
      names,
      clientContacts,
      assignees,
      escalations,
      optOuts,
      rootCauses,
      template,
      tplR,
      tplFollowup,
      tplReminder,
      tplEmail,
      quickSnippets,
      theme,
      formUrl,
      respUrl,
      target,
      slaHoursThreshold,
      slaRating1Hours,
      slaWorkingHoursOnly,
      slaHolidays,
      followUpDue,
      periodSnapshots,
      history,
    ]
  );

  const currentDriveFingerprint = useMemo(
    () =>
      JSON.stringify({
        sourceName,
        rows,
        statuses,
        notes,
        sent,
        via,
        phones,
        names,
        clientContacts,
        assignees,
        escalations,
        optOuts,
        rootCauses,
        template,
        tplR,
        tplFollowup,
        tplReminder,
        tplEmail,
        quickSnippets,
        target,
        formUrl,
        respUrl,
        slaHoursThreshold,
        slaRating1Hours,
        slaWorkingHoursOnly,
        slaHolidays,
        followUpDue,
        periodSnapshots,
        history,
      }),
    [
      sourceName,
      rows,
      statuses,
      notes,
      sent,
      via,
      phones,
      names,
      clientContacts,
      assignees,
      escalations,
      optOuts,
      rootCauses,
      template,
      tplR,
      tplFollowup,
      tplReminder,
      tplEmail,
      quickSnippets,
      target,
      formUrl,
      respUrl,
      slaHoursThreshold,
      slaRating1Hours,
      slaWorkingHoursOnly,
      slaHolidays,
      followUpDue,
      periodSnapshots,
      history,
    ]
  );

  useEffect(() => {
    if (syncedFingerprint === null) {
      setSyncedFingerprint(currentDriveFingerprint);
      return;
    }
    if (justSyncedRef.current) {
      setSyncedFingerprint(currentDriveFingerprint);
      justSyncedRef.current = false;
    }
  }, [currentDriveFingerprint, syncedFingerprint]);

  const hasUnsyncedDriveChanges =
    syncedFingerprint !== null && currentDriveFingerprint !== syncedFingerprint;

  const activeDriveFile = useMemo(
    () => driveFiles.find((f) => f.id === activeDriveFileId) || null,
    [driveFiles, activeDriveFileId]
  );

  const handleSaveNewDriveFile = async (
    fileName: string,
    includeWorkspace: boolean,
    overrideRows?: TicketRow[],
    overrideSourceName?: string
  ) => {
    const token = getAccessToken();
    if (!token) {
      setNeedsDriveAuth(true);
      notify('Silakan masuk dengan Google terlebih dahulu', 'warning');
      return;
    }
    setIsSavingDrive(true);
    setDriveError(null);
    try {
      const payload = buildDrivePayload(includeWorkspace, overrideRows, overrideSourceName);
      const created = await createDriveDataset(token, fileName, payload);
      setActiveDriveFileId(created.id);
      justSyncedRef.current = true;
      setSyncedFingerprint(currentDriveFingerprint);
      setLastDriveSyncAt(new Date());
      notify(`Tersimpan ke Google Drive: ${created.name}`, 'success');
      await refreshDriveFiles(token);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan ke Google Drive';
      setDriveError(msg);
      if (err instanceof DriveAuthError) {
        setNeedsDriveAuth(true);
        logout().catch(() => {});
      }
      notify(msg, 'error');
    } finally {
      setIsSavingDrive(false);
    }
  };

  const handleUpdateDriveFile = (file: DriveFileItem, includeWorkspace: boolean) => {
    setConfirmState({
      title: 'Perbarui File di Google Drive',
      message: `Timpa isi file "${file.name}" di Google Drive dengan data yang sedang aktif (${rows.length} baris)?`,
      confirmLabel: 'Perbarui File',
      onConfirm: async () => {
        const token = getAccessToken();
        if (!token) {
          setNeedsDriveAuth(true);
          notify('Sesi berakhir, silakan masuk kembali', 'warning');
          return;
        }
        setIsSavingDrive(true);
        setDriveError(null);
        try {
          const payload = buildDrivePayload(includeWorkspace);
          const updated = await updateDriveDataset(token, file.id, file.name, payload);
          setActiveDriveFileId(updated.id);
          setSyncedFingerprint(currentDriveFingerprint);
          setLastDriveSyncAt(new Date());
          notify(`File "${updated.name}" diperbarui di Google Drive`, 'success');
          await refreshDriveFiles(token);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal memperbarui file Drive';
          setDriveError(msg);
          if (err instanceof DriveAuthError) {
            setNeedsDriveAuth(true);
            logout().catch(() => {});
          }
          notify(msg, 'error');
        } finally {
          setIsSavingDrive(false);
        }
      },
    });
  };

  const handleQuickSyncDrive = () => {
    const token = getAccessToken();
    if (needsDriveAuth || !token) {
      setDriveOpen(true);
      notify('Masuk ke Google Drive terlebih dahulu untuk menyinkronkan data', 'info');
      return;
    }
    if (!activeDriveFile) {
      setDriveOpen(true);
      notify('Pilih atau simpan file baru di Google Drive terlebih dahulu', 'info');
      return;
    }
    setConfirmState({
      title: 'Sinkronkan ke Google Drive',
      message: `Perbarui file "${activeDriveFile.name}" di Google Drive dengan ${rows.length} baris data beserta status tindak lanjut, catatan, template, dan nomor/nama terbaru?`,
      confirmLabel: 'Sync Sekarang',
      onConfirm: async () => {
        const activeToken = getAccessToken();
        if (!activeToken) {
          setNeedsDriveAuth(true);
          setDriveOpen(true);
          notify('Sesi berakhir, silakan masuk kembali', 'warning');
          return;
        }
        setIsSavingDrive(true);
        setDriveError(null);
        try {
          const payload = buildDrivePayload(true);
          const updated = await updateDriveDataset(
            activeToken,
            activeDriveFile.id,
            activeDriveFile.name,
            payload
          );
          setActiveDriveFileId(updated.id);
          setSyncedFingerprint(currentDriveFingerprint);
          setLastDriveSyncAt(new Date());
          notify(`Berhasil sinkron ke Google Drive (${updated.name})`, 'success');
          await refreshDriveFiles(activeToken);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal sinkronisasi ke Google Drive';
          setDriveError(msg);
          if (err instanceof DriveAuthError) {
            setNeedsDriveAuth(true);
            logout().catch(() => {});
            setDriveOpen(true);
          }
          notify(msg, 'error');
        } finally {
          setIsSavingDrive(false);
        }
      },
    });
  };

  const handleLoadDriveFile = (file: DriveFileItem) => {
    setConfirmState({
      title: 'Muat Data dari Google Drive',
      message: `Muat data dari file "${file.name}"? Data yang sedang tampil${
        file.appProperties?.includesWorkspace === '1'
          ? ' beserta status, catatan, template, dan nomor diubah'
          : ''
      } akan diganti dengan isi file ini.`,
      confirmLabel: 'Muat Data',
      onConfirm: async () => {
        const token = getAccessToken();
        if (!token) {
          setNeedsDriveAuth(true);
          notify('Sesi berakhir, silakan masuk kembali', 'warning');
          return;
        }
        setIsSavingDrive(true);
        setDriveError(null);
        try {
          const data = await downloadDriveDataset(token, file.id);
          setRows(data.rows);
          setSourceName(data.sourceName || file.name);
          setActiveDriveFileId(file.id);
          writeJSON(STORAGE_KEYS.DATA, {
            name: data.sourceName || file.name,
            rows: data.rows,
          });

          if (data.workspace) {
            const w = data.workspace;
            setStatuses(w.statuses || {});
            setNotes(w.notes || {});
            setSent(w.sent || {});
            setVia(w.via || {});
            setPhones(w.phones || {});
            setNames(w.names || {});
            if (w.clientContacts && typeof w.clientContacts === 'object') {
              setClientContacts(w.clientContacts);
            }
            if (w.assignees && typeof w.assignees === 'object') {
              setAssignees(w.assignees);
            }
            if (w.escalations && typeof w.escalations === 'object') {
              setEscalations(w.escalations);
            }
            if (w.optOuts && typeof w.optOuts === 'object') {
              setOptOuts(w.optOuts);
            }
            if (w.rootCauses && typeof w.rootCauses === 'object') {
              setRootCauses(w.rootCauses);
            }
            if (w.template) setTemplate(w.template);
            if (w.tplR) setTplR(w.tplR);
            if (typeof w.tplFollowup === 'string' && w.tplFollowup.trim()) {
              setTplFollowup(w.tplFollowup);
            }
            if (typeof w.tplReminder === 'string' && w.tplReminder.trim()) {
              setTplReminder(w.tplReminder);
            }
            if (w.tplEmail && typeof w.tplEmail === 'object') {
              setTplEmail({
                subject: w.tplEmail.subject || DEFAULT_EMAIL_SUBJECT,
                body: w.tplEmail.body || DEFAULT_EMAIL_BODY,
              });
            }
            if (Array.isArray(w.quickSnippets)) {
              const cleanSnips = sanitizeQuickSnippets(w.quickSnippets);
              if (cleanSnips.length > 0) setQuickSnippets(cleanSnips);
            }
            if (w.theme) setTheme(w.theme);
            if (typeof w.formUrl === 'string' && w.formUrl.trim()) {
              setFormUrl(normalizeFormUrl(w.formUrl));
            }
            if (w.respUrl) setRespUrl(normalizeRespSheetUrl(w.respUrl));
            if (typeof w.target === 'number') setTarget(w.target);
            if (typeof w.slaHours === 'number' && w.slaHours >= 1) {
              setSlaHoursThreshold(w.slaHours);
            }
            if (typeof w.slaRating1Hours === 'number' && w.slaRating1Hours >= 1) {
              setSlaRating1Hours(w.slaRating1Hours);
            }
            if (typeof w.slaWorkingHoursOnly === 'boolean') {
              setSlaWorkingHoursOnly(w.slaWorkingHoursOnly);
            }
            if (Array.isArray(w.slaHolidays)) {
              setSlaHolidays(sanitizeSlaHolidays(w.slaHolidays));
            }
            if (w.followUpDue && typeof w.followUpDue === 'object') {
              setFollowUpDue(w.followUpDue);
            }
            if (Array.isArray(w.periodSnapshots)) {
              setPeriodSnapshots(w.periodSnapshots);
            }
            if (w.history && typeof w.history === 'object') {
              setHistory(w.history);
            }

            writeJSON(STORAGE_KEYS.STATUS, w.statuses || {});
            writeJSON(STORAGE_KEYS.NOTE, w.notes || {});
            writeJSON(STORAGE_KEYS.SENT, w.sent || {});
            writeJSON(STORAGE_KEYS.VIA, w.via || {});
            writeJSON(STORAGE_KEYS.PHONE, w.phones || {});
            writeJSON(STORAGE_KEYS.NAME, w.names || {});
            if (w.clientContacts && typeof w.clientContacts === 'object') {
              writeJSON(STORAGE_KEYS.CLIENT_CONTACTS, w.clientContacts);
            }
            if (w.assignees && typeof w.assignees === 'object') {
              writeJSON(STORAGE_KEYS.ASSIGNEE, w.assignees);
            }
            if (w.escalations && typeof w.escalations === 'object') {
              writeJSON(STORAGE_KEYS.ESCALATIONS, w.escalations);
            }
            if (w.optOuts && typeof w.optOuts === 'object') {
              writeJSON(STORAGE_KEYS.OPTOUTS, w.optOuts);
            }
            if (w.rootCauses && typeof w.rootCauses === 'object') {
              writeJSON(STORAGE_KEYS.ROOT_CAUSES, w.rootCauses);
            }
            if (Array.isArray(w.slaHolidays)) {
              writeJSON(STORAGE_KEYS.SLA_HOLIDAYS, sanitizeSlaHolidays(w.slaHolidays));
            }
            if (w.followUpDue && typeof w.followUpDue === 'object') {
              writeJSON(STORAGE_KEYS.FU_SCHEDULE, w.followUpDue);
            }
            if (Array.isArray(w.periodSnapshots)) {
              try {
                localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(w.periodSnapshots));
              } catch {
                // ignore
              }
            }
            if (w.history && typeof w.history === 'object') {
              writeJSON(STORAGE_KEYS.HISTORY, w.history);
            }
            try {
              if (w.template) localStorage.setItem(STORAGE_KEYS.TPL, w.template);
              localStorage.setItem(STORAGE_KEYS.TPL_R, JSON.stringify(w.tplR || {}));
              if (typeof w.tplFollowup === 'string' && w.tplFollowup.trim()) {
                localStorage.setItem(STORAGE_KEYS.TPL_FU, w.tplFollowup);
              }
              if (typeof w.tplReminder === 'string' && w.tplReminder.trim()) {
                localStorage.setItem(STORAGE_KEYS.TPL_REMINDER, w.tplReminder);
              }
              if (w.tplEmail && typeof w.tplEmail === 'object') {
                if (w.tplEmail.subject) {
                  localStorage.setItem(STORAGE_KEYS.TPL_EMAIL_SUBJ, w.tplEmail.subject);
                }
                if (w.tplEmail.body) {
                  localStorage.setItem(STORAGE_KEYS.TPL_EMAIL_BODY, w.tplEmail.body);
                }
              }
              if (Array.isArray(w.quickSnippets)) {
                const cleanSnips = sanitizeQuickSnippets(w.quickSnippets);
                if (cleanSnips.length > 0) writeJSON(STORAGE_KEYS.QUICK_SNIPPETS, cleanSnips);
              }
              if (typeof w.formUrl === 'string' && w.formUrl.trim()) {
                localStorage.setItem(STORAGE_KEYS.FORM_URL, normalizeFormUrl(w.formUrl));
              }
              if (w.respUrl) {
                localStorage.setItem(STORAGE_KEYS.RESP_URL, normalizeRespSheetUrl(w.respUrl));
              }
              if (typeof w.target === 'number') {
                localStorage.setItem(STORAGE_KEYS.TARGET, String(w.target));
              }
              if (typeof w.slaHours === 'number' && w.slaHours >= 1) {
                localStorage.setItem(STORAGE_KEYS.SLA_HOURS, String(w.slaHours));
              }
              if (typeof w.slaRating1Hours === 'number' && w.slaRating1Hours >= 1) {
                localStorage.setItem(STORAGE_KEYS.SLA_R1_HOURS, String(w.slaRating1Hours));
              }
              if (typeof w.slaWorkingHoursOnly === 'boolean') {
                localStorage.setItem(
                  STORAGE_KEYS.SLA_WORK_HOURS,
                  w.slaWorkingHoursOnly ? '1' : '0'
                );
              }
            } catch {
              // ignore quota limit since Drive holds the full copy
            }
            writeJSON(STORAGE_KEYS.THEME, w.theme || theme);
          }

          justSyncedRef.current = true;
          setLastDriveSyncAt(new Date());
          setDriveOpen(false);
          notify(`Data "${file.name}" (${data.rows.length} baris) dimuat`, 'success');
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal memuat file dari Drive';
          setDriveError(msg);
          if (err instanceof DriveAuthError) {
            setNeedsDriveAuth(true);
            logout().catch(() => {});
          }
          notify(msg, 'error');
        } finally {
          setIsSavingDrive(false);
        }
      },
    });
  };

  const handleDeleteDriveFile = (file: DriveFileItem) => {
    setConfirmState({
      title: 'Hapus File dari Google Drive',
      message: `Hapus file "${file.name}" secara permanen dari Google Drive Anda? Tindakan ini tidak dapat dibatalkan.`,
      confirmLabel: 'Hapus File',
      destructive: true,
      onConfirm: async () => {
        const token = getAccessToken();
        if (!token) {
          setNeedsDriveAuth(true);
          notify('Sesi berakhir, silakan masuk kembali', 'warning');
          return;
        }
        setIsSavingDrive(true);
        setDriveError(null);
        try {
          await deleteDriveDataset(token, file.id);
          if (activeDriveFileId === file.id) {
            setActiveDriveFileId(null);
            setLastDriveSyncAt(null);
          }
          if (sharingFile?.id === file.id) {
            setSharingFile(null);
            setSharePermissions([]);
          }
          notify(`File "${file.name}" dihapus dari Google Drive`, 'info');
          await refreshDriveFiles(token);
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Gagal menghapus file Drive';
          setDriveError(msg);
          if (err instanceof DriveAuthError) {
            setNeedsDriveAuth(true);
            logout().catch(() => {});
          }
          notify(msg, 'error');
        } finally {
          setIsSavingDrive(false);
        }
      },
    });
  };

  /* ===== Google Sheet & Form Responses Loader ===== */
  const markAllCurrentRespSeen = useCallback(() => {
    if (!resp.length) {
      setRespNotifOpen(false);
      return;
    }
    const fps = resp.map((item) => respFingerprint(item, respMap));
    const merged = [...new Set([...seenRespKeysRef.current, ...fps])];
    setSeenRespKeys(merged);
    writeJSON(STORAGE_KEYS.SEEN_RESP, merged);
    setRespNotifOpen(false);
  }, [resp, respMap]);

  const applyRespTable = useCallback(
    (table: string[][], src: string, opts?: { showPopupIfAny?: boolean }) => {
      if (!table.length) return;
      const head = table[0].map((x) => String(x == null ? '' : x).trim());
      const map = detectCols(head);
      const order = detectDateOrder(table.slice(1).map((r) => r[map.ts]));
      const parsed: FormResponse[] = table
        .slice(1)
        .filter((r) => r.some((c) => String(c == null ? '' : c).trim() !== ''))
        .map((r, i) => {
          const v = head.map((_, k) => String(r[k] == null ? '' : r[k]));
          return {
            v,
            i,
            d: parseRespDate(v[map.ts], order),
          };
        });

      setRespCols(head);
      setRespMap(map);
      setResp(parsed);

      const syncClock = new Date().toLocaleTimeString('id-ID');
      if (src === 'Google Sheet') {
        setLastSheetSyncAt(syncClock);
      }

      let msg = `${parsed.length} respons dimuat dari ${src} (${syncClock}).`;
      if (map.kode < 0) {
        msg += ' Kolom “Kode Distributor” tidak ditemukan, pencocokan ke tiket tidak aktif.';
      }
      setRespStatusMsg(msg);

      if (parsed.length > 0) {
        const fps = parsed.map((item) => respFingerprint(item, map));
        const seen = new Set(seenRespKeysRef.current);
        const hasUnseen = fps.some((fp) => !seen.has(fp));
        if (hasUnseen || opts?.showPopupIfAny) {
          setRespNotifOpen(true);
        }
        if (prevRespFingerprintsRef.current === null) {
          prevRespFingerprintsRef.current = new Set(fps);
        } else {
          const newlyArrived = fps.filter((fp) => !prevRespFingerprintsRef.current!.has(fp));
          prevRespFingerprintsRef.current = new Set(fps);
          if (newlyArrived.length > 0) {
            sendBrowserNotification(
              `${newlyArrived.length} Respons Google Form Baru`,
              `Diterima ${newlyArrived.length} jawaban baru dari Google Form CSAT L1 DMS.`
            );
          }
        }
      }
    },
    [sendBrowserNotification]
  );

  const loadFromSheet = useCallback(
    async (overrideUrl?: string, opts?: { silent?: boolean; manual?: boolean }) => {
      const url = (overrideUrl ?? respUrl).trim();
      const ref = sheetRef(url);
      if (!ref) {
        if (!opts?.silent) setRespStatusMsg('Link Google Sheet tidak valid.');
        return;
      }
      try {
        localStorage.setItem(STORAGE_KEYS.RESP_URL, url);
      } catch {
        // ignore
      }
      if (!opts?.silent) {
        setIsLoadingSheet(true);
        setRespStatusMsg('Memuat respons dari Google Sheet…');
      }

      let table: string[][] | null = null;
      let err = '';
      try {
        const res = await fetch(
          `https://docs.google.com/spreadsheets/d/${ref.id}/gviz/tq?tqx=out:csv&headers=1&gid=${ref.gid}`
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const txt = (await res.text()).replace(/^\uFEFF/, '');
        if (/^\s*</.test(txt)) throw new Error('sheet tidak publik');
        table = parseCSV(txt);
      } catch (e) {
        err = e instanceof Error ? e.message : String(e);
      }

      if (!table || !table.length) {
        try {
          table = await gvizJsonp(ref);
        } catch (e) {
          err += ' / ' + (e instanceof Error ? e.message : String(e));
        }
      }

      if (!opts?.silent) setIsLoadingSheet(false);
      if (!table || !table.length) {
        if (!opts?.silent) {
          setRespStatusMsg(
            `Gagal memuat dari Google Sheet (${err}). Pastikan sheet dibagikan “Siapa saja yang memiliki link” (Viewer) dan perangkat terhubung internet, atau gunakan tombol Upload.`
          );
        }
        return;
      }
      applyRespTable(table, 'Google Sheet', { showPopupIfAny: Boolean(opts?.manual) });
    },
    [respUrl, applyRespTable]
  );

  useEffect(() => {
    loadFromSheet(respUrl);
    if (respPollSec <= 0) return;
    const intervalId = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      loadFromSheet(respUrl, { silent: true });
    }, respPollSec * 1000);
    return () => window.clearInterval(intervalId);
    // Run on initial mount and whenever respUrl or polling interval changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [respUrl, respPollSec]);

  /* ===== Ticket Mutators & Activity History ===== */
  const formatActivityTime = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  const buildActivityEntry = useCallback(
    (
      type: TicketActivityType,
      detail: string,
      idx = 0,
      at = formatActivityTime()
    ): TicketActivityEntry => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      at,
      type,
      detail,
      ...(currentActorName ? { actorName: currentActorName } : {}),
    }),
    [currentActorName]
  );

  const buildTicketSyncPayload = useCallback(
    (
      ticketNo: string,
      overrides?: Partial<TicketSyncInput>
    ): TicketSyncInput => ({
      ticketNo,
      status: overrides?.status ?? (statuses[ticketNo] || (sent[ticketNo] ? 'Dikirim' : 'Belum')),
      note: overrides?.note ?? (notes[ticketNo] || ''),
      sentAt: overrides?.sentAt ?? (sent[ticketNo] || ''),
      via: overrides?.via ?? (via[ticketNo] === 'email' ? 'email' : ''),
      phoneOverride: overrides?.phoneOverride ?? (phones[ticketNo] || ''),
      nameOverride: overrides?.nameOverride ?? (names[ticketNo] || ''),
      assignee: overrides?.assignee !== undefined ? overrides.assignee : (assigneesRef.current[ticketNo] || ''),
      followUpDue:
        overrides?.followUpDue !== undefined
          ? overrides.followUpDue
          : (followUpDueRef.current[ticketNo] || ''),
      escalation:
        overrides?.escalation !== undefined
          ? overrides.escalation
          : (escalationsRef.current[ticketNo] ?? null),
      optOut:
        overrides?.optOut !== undefined ? overrides.optOut : (optOutsRef.current[ticketNo] ?? null),
      rootCause:
        overrides?.rootCause !== undefined
          ? overrides.rootCause
          : (rootCausesRef.current[ticketNo] ?? null),
      history: overrides?.history ?? (history[ticketNo] || []),
    }),
    [statuses, notes, sent, via, phones, names, history]
  );

  const appendHistoryBatch = useCallback(
    (items: Array<{ ticketNo: string; type: TicketActivityType; detail: string; entry?: TicketActivityEntry }>) => {
      if (!items.length) return;
      const at = formatActivityTime();
      setHistory((prev) => {
        const next = { ...prev };
        items.forEach((item, idx) => {
          const entry: TicketActivityEntry =
            item.entry || buildActivityEntry(item.type, item.detail, idx, at);
          next[item.ticketNo] = [entry, ...(next[item.ticketNo] || [])].slice(0, 50);
        });
        writeJSON(STORAGE_KEYS.HISTORY, next);
        return next;
      });
    },
    [buildActivityEntry]
  );

  const handleStatusChange = (row: TicketRow, newStatus: TicketStatus) => {
    const k = row['Ticket No'];
    const prevStatus = statusOf(row, statuses, sent);
    const nextStatuses = { ...statuses, [k]: newStatus };
    setStatuses(nextStatuses);
    let nextSentVal = sent[k] || '';
    let nextViaVal: '' | 'email' = via[k] === 'email' ? 'email' : '';
    if (newStatus === 'Belum') {
      const nextSent = { ...sent };
      delete nextSent[k];
      setSent(nextSent);
      writeJSON(STORAGE_KEYS.SENT, nextSent);
      nextSentVal = '';
      if (via[k]) {
        const nextVia = { ...via };
        delete nextVia[k];
        setVia(nextVia);
        writeJSON(STORAGE_KEYS.VIA, nextVia);
      }
      nextViaVal = '';
    }
    if (!writeJSON(STORAGE_KEYS.STATUS, nextStatuses)) {
      notify('Browser tidak bisa menyimpan status', 'error');
    }
    let nextHist = history[k] || [];
    if (prevStatus !== newStatus) {
      const entry = buildActivityEntry(
        'status_changed',
        `Status diubah dari "${prevStatus}" menjadi "${newStatus}"`
      );
      nextHist = [entry, ...nextHist].slice(0, 50);
      appendHistoryBatch([
        {
          ticketNo: k,
          type: 'status_changed',
          detail: entry.detail,
          entry,
        },
      ]);
    }
    pushTicketsToCloud([
      buildTicketSyncPayload(k, {
        status: newStatus,
        sentAt: nextSentVal,
        via: nextViaVal,
        history: nextHist,
      }),
    ]);
  };

  const handleNoteChange = (row: TicketRow, val: string) => {
    const k = row['Ticket No'];
    const nextNotes = { ...notes };
    if (val.trim()) nextNotes[k] = val;
    else delete nextNotes[k];
    setNotes(nextNotes);
    if (!writeJSON(STORAGE_KEYS.NOTE, nextNotes)) {
      notify('Browser tidak bisa menyimpan catatan', 'error');
    }
    if (cloudUser && activeWorkspaceId) {
      if (noteSyncTimersRef.current[k]) {
        window.clearTimeout(noteSyncTimersRef.current[k]);
      }
      noteSyncTimersRef.current[k] = window.setTimeout(() => {
        pushTicketsToCloud([buildTicketSyncPayload(k, { note: val })]);
        delete noteSyncTimersRef.current[k];
      }, 900);
    }
  };

  const handleCommitNoteHistory = (row: TicketRow, prevNote: string, nextNote: string) => {
    const k = row['Ticket No'];
    const cleanNext = nextNote.trim();
    const cleanPrev = prevNote.trim();
    if (noteSyncTimersRef.current[k]) {
      window.clearTimeout(noteSyncTimersRef.current[k]);
      delete noteSyncTimersRef.current[k];
    }
    if (cleanNext === cleanPrev) return;
    const entry = buildActivityEntry(
      'note_updated',
      cleanNext ? `Catatan disimpan: "${cleanNext}"` : 'Catatan dihapus'
    );
    const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
    appendHistoryBatch([
      {
        ticketNo: k,
        type: 'note_updated',
        detail: entry.detail,
        entry,
      },
    ]);
    pushTicketsToCloud([
      buildTicketSyncPayload(k, {
        note: nextNote,
        history: nextHist,
      }),
    ]);
  };

  const handleBulkStatusChange = (rowsToUpdate: TicketRow[], newStatus: TicketStatus) => {
    if (!rowsToUpdate.length) return;
    const nextStatuses = { ...statuses };
    const nextSent = { ...sent };
    const nextVia = { ...via };
    const logs: Array<{
      ticketNo: string;
      type: TicketActivityType;
      detail: string;
      entry: TicketActivityEntry;
    }> = [];
    const syncItems: TicketSyncInput[] = [];
    const at = formatActivityTime();

    rowsToUpdate.forEach((row, idx) => {
      const k = row['Ticket No'];
      const prevSt = statusOf(row, statuses, sent);
      nextStatuses[k] = newStatus;
      if (newStatus === 'Belum') {
        delete nextSent[k];
        delete nextVia[k];
      }
      const entry = buildActivityEntry(
        'bulk_status',
        `Ubah status massal: "${prevSt}" → "${newStatus}"`,
        idx,
        at
      );
      logs.push({
        ticketNo: k,
        type: 'bulk_status',
        detail: entry.detail,
        entry,
      });
      syncItems.push(
        buildTicketSyncPayload(k, {
          status: newStatus,
          sentAt: newStatus === 'Belum' ? '' : nextSent[k] || '',
          via: newStatus === 'Belum' ? '' : nextVia[k] === 'email' ? 'email' : '',
          history: [entry, ...(history[k] || [])].slice(0, 50),
        })
      );
    });

    setStatuses(nextStatuses);
    writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
    if (newStatus === 'Belum') {
      setSent(nextSent);
      setVia(nextVia);
      writeJSON(STORAGE_KEYS.SENT, nextSent);
      writeJSON(STORAGE_KEYS.VIA, nextVia);
    }
    appendHistoryBatch(logs);
    pushTicketsToCloud(syncItems);
    notify(`${rowsToUpdate.length} tiket diubah ke status "${newStatus}"`, 'success');
  };

  const handleBulkAddNote = (
    rowsToUpdate: TicketRow[],
    noteText: string,
    mode: BulkNoteMode
  ) => {
    const clean = noteText.trim();
    if (!rowsToUpdate.length || !clean) return;
    const nextNotes = { ...notes };
    const logs: Array<{
      ticketNo: string;
      type: TicketActivityType;
      detail: string;
      entry: TicketActivityEntry;
    }> = [];
    const syncItems: TicketSyncInput[] = [];
    const at = formatActivityTime();

    rowsToUpdate.forEach((row, idx) => {
      const k = row['Ticket No'];
      const existing = (nextNotes[k] || '').trim();
      const updated = mode === 'append' && existing ? `${existing}\n${clean}` : clean;
      nextNotes[k] = updated;
      const entry = buildActivityEntry(
        'bulk_note',
        mode === 'append' && existing
          ? `Catatan massal ditambahkan: "${clean}"`
          : `Catatan massal disimpan: "${clean}"`,
        idx,
        at
      );
      logs.push({
        ticketNo: k,
        type: 'bulk_note',
        detail: entry.detail,
        entry,
      });
      syncItems.push(
        buildTicketSyncPayload(k, {
          note: updated,
          history: [entry, ...(history[k] || [])].slice(0, 50),
        })
      );
    });

    setNotes(nextNotes);
    if (!writeJSON(STORAGE_KEYS.NOTE, nextNotes)) {
      notify('Browser tidak bisa menyimpan semua catatan massal', 'error');
    } else {
      notify(`Catatan diterapkan ke ${rowsToUpdate.length} tiket`, 'success');
    }
    appendHistoryBatch(logs);
    pushTicketsToCloud(syncItems);
  };

  const handleSetPhone = (row: TicketRow, raw: string, pushToCloud = true): boolean => {
    const d = normPhone(raw);
    const key = row['Ticket No'];
    if (String(raw).trim() && !validPhone(d)) {
      notify('Nomor tidak valid (contoh: 081234567890)', 'warning');
      return false;
    }
    const nextPhones = { ...phones };
    let finalOverride = '';
    if (!d || d === normPhone(row['Client Employee Phone Number'])) {
      delete nextPhones[key];
    } else {
      nextPhones[key] = d;
      finalOverride = d;
    }
    setPhones(nextPhones);
    if (!writeJSON(STORAGE_KEYS.PHONE, nextPhones)) {
      notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
    }
    if (pushToCloud) {
      pushTicketsToCloud([buildTicketSyncPayload(key, { phoneOverride: finalOverride })]);
    }
    return true;
  };

  const handleSavePhoneAndName = (
    row: TicketRow,
    rawName: string,
    rawPhone: string,
    saveToMaster = false
  ): boolean => {
    const d = normPhone(rawPhone);
    if (String(rawPhone).trim() && !validPhone(d)) {
      notify('Nomor tidak valid (contoh: 081234567890)', 'warning');
      return false;
    }
    const key = row['Ticket No'];
    const clean = String(rawName).replace(/\s+/g, ' ').trim();
    const codeKey = normalizeClientCodeKey(row['Client Code']);
    const canMaster = Boolean(saveToMaster && codeKey && codeKey !== '15000432');

    const nextPhones = { ...phones };
    const nextNames = { ...names };
    let phoneOverride = '';
    let nameOverride = '';

    if (canMaster) {
      const nextMaster = { ...clientContacts };
      if (!clean && !d) {
        delete nextMaster[codeKey];
      } else {
        nextMaster[codeKey] = {
          ...(clean ? { name: clean } : {}),
          ...(d ? { phone: d } : {}),
          clientName: row['Client Name'] || nextMaster[codeKey]?.clientName || '',
          updatedAt: new Date().toISOString(),
        };
      }
      setClientContacts(nextMaster);
      writeJSON(STORAGE_KEYS.CLIENT_CONTACTS, nextMaster);
      if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
        syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
          clientContacts: nextMaster,
        }).catch((err) => markCloudQuotaHit(err));
      }
      // Remove per-ticket overrides so ticket & future uploads inherit from Master DT cleanly
      delete nextPhones[key];
      delete nextNames[key];
    } else {
      if (!d || d === normPhone(row['Client Employee Phone Number'])) {
        delete nextPhones[key];
      } else {
        nextPhones[key] = d;
        phoneOverride = d;
      }
      if (!clean || clean === niceName(row['Request For Name'])) {
        delete nextNames[key];
      } else {
        nextNames[key] = clean;
        nameOverride = clean;
      }
    }

    setPhones(nextPhones);
    setNames(nextNames);
    if (!writeJSON(STORAGE_KEYS.PHONE, nextPhones) || !writeJSON(STORAGE_KEYS.NAME, nextNames)) {
      notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
    }
    pushTicketsToCloud([
      buildTicketSyncPayload(key, {
        phoneOverride,
        nameOverride,
      }),
    ]);
    notify(
      canMaster
        ? `Kontak disimpan ke Master DT ${row['Client Code']} (berlaku untuk semua tiket & upload berikutnya)`
        : 'Perubahan disimpan',
      'success'
    );
    return true;
  };

  const handleDeleteMasterContact = (clientCode: string) => {
    const codeKey = normalizeClientCodeKey(clientCode);
    if (!codeKey || !clientContacts[codeKey]) return;
    const nextMaster = { ...clientContacts };
    delete nextMaster[codeKey];
    setClientContacts(nextMaster);
    writeJSON(STORAGE_KEYS.CLIENT_CONTACTS, nextMaster);
    if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
      syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
        clientContacts: nextMaster,
      }).catch((err) => markCloudQuotaHit(err));
    }
    notify(`Master kontak DT ${codeKey} dihapus`, 'info');
  };

  const handleResetAllMasterContacts = () => {
    setConfirmState({
      title: 'Hapus Semua Master Kontak Distributor',
      message:
        'Hapus seluruh daftar Master Kontak per Kode Distributor? Tiket tanpa koreksi khusus akan kembali memakai nama dan nomor asli dari file.',
      confirmLabel: 'Hapus Semua Master',
      destructive: true,
      onConfirm: () => {
        setClientContacts({});
        try {
          localStorage.removeItem(STORAGE_KEYS.CLIENT_CONTACTS);
        } catch {
          // ignore
        }
        if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
          syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
            clientContacts: {},
          }).catch((err) => markCloudQuotaHit(err));
        }
        notify('Seluruh Master Kontak Distributor dihapus', 'success');
      },
    });
  };

  const handleResetPhoneRow = (row: TicketRow) => {
    const key = row['Ticket No'];
    const nextPhones = { ...phones };
    const nextNames = { ...names };
    delete nextPhones[key];
    delete nextNames[key];
    setPhones(nextPhones);
    setNames(nextNames);
    writeJSON(STORAGE_KEYS.PHONE, nextPhones);
    writeJSON(STORAGE_KEYS.NAME, nextNames);
    pushTicketsToCloud([
      buildTicketSyncPayload(key, {
        phoneOverride: '',
        nameOverride: '',
      }),
    ]);
    notify('Data asli dikembalikan', 'success');
  };

  const handleBatchSaveContacts = (
    updates: Array<{ row: TicketRow; name?: string; phone?: string }>,
    saveToMaster = false
  ): { updated: number; unchanged: number; invalidPhones: number } => {
    const nextPhones = { ...phones };
    const nextNames = { ...names };
    const nextMaster = { ...clientContacts };
    let masterChanged = false;
    const syncItems: TicketSyncInput[] = [];
    let updated = 0;
    let unchanged = 0;
    let invalidPhones = 0;

    updates.forEach(({ row, name, phone }) => {
      const k = row['Ticket No'];
      const codeKey = normalizeClientCodeKey(row['Client Code']);
      const canMaster = Boolean(saveToMaster && codeKey && codeKey !== '15000432');
      let rowChanged = false;
      let hasInvalidPhone = false;

      let resolvedPhone: string | undefined;
      if (phone !== undefined) {
        const rawP = String(phone).trim();
        const normP = normPhone(rawP);
        if (rawP && !validPhone(normP)) {
          invalidPhones += 1;
          hasInvalidPhone = true;
        } else {
          resolvedPhone = normP;
          const curPhone = phoneOf(row, nextPhones, nextMaster);
          const origPhone = normPhone(row['Client Employee Phone Number']);
          if (normP !== curPhone) {
            if (canMaster) {
              delete nextPhones[k];
            } else if (!normP || normP === origPhone) {
              delete nextPhones[k];
            } else {
              nextPhones[k] = normP;
            }
            rowChanged = true;
          }
        }
      }

      let resolvedName: string | undefined;
      if (name !== undefined) {
        const cleanN = String(name).replace(/\s+/g, ' ').trim();
        resolvedName = cleanN;
        const curName = nameOf(row, nextNames, nextMaster);
        const origName = niceName(row['Request For Name']);
        if (cleanN !== curName) {
          if (canMaster) {
            delete nextNames[k];
          } else if (!cleanN || cleanN === origName) {
            delete nextNames[k];
          } else {
            nextNames[k] = cleanN;
          }
          rowChanged = true;
        }
      }

      if (canMaster && !hasInvalidPhone && (resolvedPhone || resolvedName)) {
        const prevM = nextMaster[codeKey];
        const nextNameVal = resolvedName || prevM?.name;
        const nextPhoneVal = resolvedPhone || prevM?.phone;
        if (nextNameVal !== prevM?.name || nextPhoneVal !== prevM?.phone) {
          nextMaster[codeKey] = {
            ...(nextNameVal ? { name: nextNameVal } : {}),
            ...(nextPhoneVal ? { phone: nextPhoneVal } : {}),
            clientName: row['Client Name'] || prevM?.clientName || '',
            updatedAt: new Date().toISOString(),
          };
          masterChanged = true;
          rowChanged = true;
        }
      }

      if (rowChanged) {
        updated += 1;
        syncItems.push(
          buildTicketSyncPayload(k, {
            phoneOverride: nextPhones[k] || '',
            nameOverride: nextNames[k] || '',
          })
        );
      } else if (!hasInvalidPhone) {
        unchanged += 1;
      }
    });

    if (updated > 0 || masterChanged) {
      setPhones(nextPhones);
      setNames(nextNames);
      writeJSON(STORAGE_KEYS.PHONE, nextPhones);
      writeJSON(STORAGE_KEYS.NAME, nextNames);
      if (masterChanged) {
        setClientContacts(nextMaster);
        writeJSON(STORAGE_KEYS.CLIENT_CONTACTS, nextMaster);
        if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
          syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
            clientContacts: nextMaster,
          }).catch((err) => markCloudQuotaHit(err));
        }
      }
      if (syncItems.length > 0) pushTicketsToCloud(syncItems);
      notify(
        masterChanged
          ? `${updated} kontak diperbarui & disimpan ke Master Distributor`
          : `${updated} kontak berhasil diperbarui dari file koreksi`,
        'success'
      );
    } else if (invalidPhones > 0) {
      notify(`${invalidPhones} nomor tidak valid dilewati; tidak ada kontak berubah`, 'warning');
    } else {
      notify('Tidak ada perubahan kontak baru yang perlu disimpan', 'info');
    }

    return { updated, unchanged, invalidPhones };
  };

  const openWA = (
    idx: number,
    text: string,
    phoneOverride?: string,
    mode: 'initial' | 'followup' | 'reminder' = 'initial'
  ) => {
    const r = rows[idx];
    if (!r) return;
    if (optOuts[r['Ticket No']]) {
      notify('Tiket ini ditandai Opt-Out / Jangan Hubungi', 'warning');
      return;
    }
    const ph = phoneOverride ? normPhone(phoneOverride) : phoneOf(r, phones, clientContacts);
    if (!ph) {
      notify('Nomor HP kosong', 'warning');
      return;
    }
    openExternalLink(`https://wa.me/${ph}?text=${encodeURIComponent(text)}`);

    const k = r['Ticket No'];
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const stamp = `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;

    const nextSent = { ...sent, [k]: stamp };
    setSent(nextSent);
    writeJSON(STORAGE_KEYS.SENT, nextSent);

    if (via[k]) {
      const nextVia = { ...via };
      delete nextVia[k];
      setVia(nextVia);
      writeJSON(STORAGE_KEYS.VIA, nextVia);
    }

    let nextStatus = statusOf(r, statuses, sent);
    if (nextStatus === 'Belum' || !statuses[k]) {
      nextStatus = 'Dikirim';
      const nextStatuses = { ...statuses, [k]: 'Dikirim' as TicketStatus };
      setStatuses(nextStatuses);
      writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
    }

    const entry = buildActivityEntry(
      mode === 'reminder'
        ? 'wa_reminder'
        : mode === 'followup'
          ? 'wa_followup'
          : 'wa_sent',
      mode === 'reminder'
        ? `Pesan Reminder Follow-up WhatsApp dikirim ke +${ph}`
        : mode === 'followup'
          ? `Pesan follow-up WhatsApp dikirim ke +${ph}`
          : `Pesan evaluasi WhatsApp dikirim ke +${ph}`
    );
    const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
    appendHistoryBatch([
      {
        ticketNo: k,
        type: entry.type,
        detail: entry.detail,
        entry,
      },
    ]);
    pushTicketsToCloud([
      buildTicketSyncPayload(k, {
        status: nextStatus,
        sentAt: stamp,
        via: '',
        ...(phoneOverride
          ? {
              phoneOverride:
                normPhone(phoneOverride) === normPhone(r['Client Employee Phone Number'])
                  ? ''
                  : normPhone(phoneOverride),
            }
          : {}),
        history: nextHist,
      }),
    ]);
  };

  const handleCallDistributor = (idx: number) => {
    const r = rows[idx];
    if (!r) return;
    if (optOuts[r['Ticket No']]) {
      notify('Tiket ini ditandai Opt-Out / Jangan Hubungi', 'warning');
      return;
    }
    const ph = phoneOf(r, phones, clientContacts);
    if (!validPhone(ph)) {
      notify('Nomor telepon distributor belum valid', 'warning');
      return;
    }

    const a = document.createElement('a');
    a.href = `tel:+${ph}`;
    document.body.appendChild(a);
    a.click();
    a.remove();

    const reqName = nameOf(r, names, clientContacts);
    notify(`Memanggil +${ph} (Ka ${reqName})`, 'info');
    setCallResultTarget({ row: r, phone: ph });
  };

  const handleSaveCallResult = (payload: {
    outcomeLabel: string;
    noteText: string;
    appendNote: boolean;
    nextStatus: TicketStatus | null;
    openFormAfter: boolean;
    followUpAt?: string;
  }) => {
    if (!callResultTarget) return;
    const { row, phone } = callResultTarget;
    const k = row['Ticket No'];
    const reqName = nameOf(row, names);
    const cleanNote = payload.noteText.trim();

    let nextNoteVal = notes[k] || '';
    if (cleanNote) {
      const existing = nextNoteVal.trim();
      nextNoteVal =
        payload.appendNote && existing ? `${existing}\n${cleanNote}` : cleanNote;
      const nextNotes = { ...notes, [k]: nextNoteVal };
      setNotes(nextNotes);
      writeJSON(STORAGE_KEYS.NOTE, nextNotes);
    }

    const prevStatus = statusOf(row, statuses, sent);
    let finalStatus = prevStatus;
    let nextSentVal = sent[k] || '';
    let nextViaVal: '' | 'email' = via[k] === 'email' ? 'email' : '';

    if (payload.nextStatus && payload.nextStatus !== prevStatus) {
      finalStatus = payload.nextStatus;
      const nextStatuses = { ...statuses, [k]: payload.nextStatus };
      setStatuses(nextStatuses);
      writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
      if (payload.nextStatus === 'Belum') {
        const nextSent = { ...sent };
        delete nextSent[k];
        setSent(nextSent);
        writeJSON(STORAGE_KEYS.SENT, nextSent);
        nextSentVal = '';
        if (via[k]) {
          const nextVia = { ...via };
          delete nextVia[k];
          setVia(nextVia);
          writeJSON(STORAGE_KEYS.VIA, nextVia);
        }
        nextViaVal = '';
      }
    }

    const detailParts = [`Panggilan ke +${phone} (Ka ${reqName}) — ${payload.outcomeLabel}`];
    if (finalStatus !== prevStatus) {
      detailParts.push(`status: "${prevStatus}" → "${finalStatus}"`);
    }
    if (cleanNote) {
      detailParts.push(`catatan: "${cleanNote}"`);
    }
    if (payload.followUpAt !== undefined) {
      const cleanDue = payload.followUpAt.trim();
      const prevDue = followUpDue[k] || '';
      if (cleanDue !== prevDue) {
        const nextDue = { ...followUpDue };
        if (cleanDue) nextDue[k] = cleanDue;
        else delete nextDue[k];
        setFollowUpDue(nextDue);
        writeJSON(STORAGE_KEYS.FU_SCHEDULE, nextDue);
        detailParts.push(
          cleanDue
            ? `jadwal follow-up: ${cleanDue.replace('T', ' ')}`
            : 'jadwal follow-up dihapus'
        );
      }
    }
    const entry = buildActivityEntry('phone_call', detailParts.join(' · '));
    const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
    appendHistoryBatch([
      {
        ticketNo: k,
        type: 'phone_call',
        detail: entry.detail,
        entry,
      },
    ]);
    pushTicketsToCloud([
      buildTicketSyncPayload(k, {
        status: finalStatus,
        note: nextNoteVal,
        sentAt: nextSentVal,
        via: nextViaVal,
        ...(payload.followUpAt !== undefined ? { followUpDue: payload.followUpAt.trim() } : {}),
        history: nextHist,
      }),
    ]);

    setCallResultTarget(null);
    notify(`Hasil panggilan ${k} disimpan`, 'success');
    if (payload.openFormAfter) {
      setFormEmbedRow(row);
    }
  };

  const handleChangeSlaWorkingHoursOnly = useCallback(
    (next: boolean) => {
      setSlaWorkingHoursOnly(next);
      try {
        localStorage.setItem(STORAGE_KEYS.SLA_WORK_HOURS, next ? '1' : '0');
      } catch {
        // ignore
      }
      if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
        syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
          slaWorkingHoursOnly: next,
        }).catch((err) => markCloudQuotaHit(err));
      }
    },
    [cloudUser, activeWorkspaceId, cloudQuotaPaused, markCloudQuotaHit]
  );

  const handleChangeFollowUpDue = (row: TicketRow, dueAt: string) => {
    const k = row['Ticket No'];
    const cleanDue = dueAt.trim();
    const prevDue = followUpDue[k] || '';
    if (cleanDue === prevDue) return;
    const nextDue = { ...followUpDue };
    if (cleanDue) nextDue[k] = cleanDue;
    else delete nextDue[k];
    setFollowUpDue(nextDue);
    writeJSON(STORAGE_KEYS.FU_SCHEDULE, nextDue);

    const entry = buildActivityEntry(
      'note_updated',
      cleanDue
        ? `Jadwal follow-up diatur: ${cleanDue.replace('T', ' ')} WIB`
        : 'Jadwal follow-up dihapus'
    );
    const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
    appendHistoryBatch([
      {
        ticketNo: k,
        type: 'note_updated',
        detail: entry.detail,
        entry,
      },
    ]);
    pushTicketsToCloud([
      buildTicketSyncPayload(k, {
        followUpDue: cleanDue,
        history: nextHist,
      }),
    ]);
    notify(
      cleanDue
        ? `Jadwal follow-up ${k} disimpan (${cleanDue.replace('T', ' ')})`
        : `Jadwal follow-up ${k} dihapus`,
      cleanDue ? 'success' : 'info'
    );
  };

  const handleFocusAgentTasks = useCallback((agent: string) => {
    setTicketPic('');
    setTicketAgents([agent]);
    setTicketStatuses(['Belum', 'Dikirim']);
    setTicketRatings([]);
  }, []);

  const handleFocusPicTasks = useCallback((pic: string) => {
    setTicketAgents([]);
    setTicketRatings([]);
    setTicketSearch('');
    setDebouncedTicketSearch('');
    setTicketPic(pic);
    setTicketStatuses(['Belum', 'Dikirim']);
  }, []);

  const handleBulkSetRootCause = useCallback(
    (
      rowsToUpdate: TicketRow[],
      payload: {
        category: RootCauseCategory;
        internalStatus: RootCauseInternalStatus;
        actionPlan: string;
      }
    ) => {
      if (!rowsToUpdate.length) return;
      const at = formatActivityTime();
      const nextAll = { ...rootCauses };
      const logs: Array<{
        ticketNo: string;
        type: TicketActivityType;
        detail: string;
        entry: TicketActivityEntry;
      }> = [];
      const syncItems: TicketSyncInput[] = [];

      rowsToUpdate.forEach((row, idx) => {
        const k = row['Ticket No'];
        const nextRc: TicketRootCause = {
          category: payload.category,
          actionPlan: payload.actionPlan.trim(),
          internalStatus: payload.internalStatus,
          updatedAt: at,
          updatedBy: currentActorName,
        };
        nextAll[k] = nextRc;
        const entry = buildActivityEntry(
          'root_cause_updated',
          `Tag Masalah massal "${nextRc.category}" [${nextRc.internalStatus}]${
            nextRc.actionPlan ? ` — ${nextRc.actionPlan}` : ''
          }`,
          idx,
          at
        );
        logs.push({ ticketNo: k, type: 'root_cause_updated', detail: entry.detail, entry });
        syncItems.push(
          buildTicketSyncPayload(k, {
            rootCause: nextRc,
            history: [entry, ...(history[k] || [])].slice(0, 50),
          })
        );
      });

      setRootCauses(nextAll);
      writeJSON(STORAGE_KEYS.ROOT_CAUSES, nextAll);
      appendHistoryBatch(logs);
      pushTicketsToCloud(syncItems);
      notify(
        `Tag masalah "${payload.category}" diterapkan ke ${rowsToUpdate.length} tiket`,
        'success'
      );
    },
    [
      rootCauses,
      currentActorName,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleBulkSetFollowUpDue = useCallback(
    (rowsToUpdate: TicketRow[], dueAt: string) => {
      if (!rowsToUpdate.length) return;
      const cleanDue = dueAt.trim();
      const at = formatActivityTime();
      const nextDue = { ...followUpDue };
      const logs: Array<{
        ticketNo: string;
        type: TicketActivityType;
        detail: string;
        entry: TicketActivityEntry;
      }> = [];
      const syncItems: TicketSyncInput[] = [];

      rowsToUpdate.forEach((row, idx) => {
        const k = row['Ticket No'];
        if (cleanDue) nextDue[k] = cleanDue;
        else delete nextDue[k];
        const entry = buildActivityEntry(
          'note_updated',
          cleanDue
            ? `Jadwal follow-up massal diatur: ${cleanDue.replace('T', ' ')} WIB`
            : 'Jadwal follow-up massal dihapus',
          idx,
          at
        );
        logs.push({ ticketNo: k, type: 'note_updated', detail: entry.detail, entry });
        syncItems.push(
          buildTicketSyncPayload(k, {
            followUpDue: cleanDue,
            history: [entry, ...(history[k] || [])].slice(0, 50),
          })
        );
      });

      setFollowUpDue(nextDue);
      writeJSON(STORAGE_KEYS.FU_SCHEDULE, nextDue);
      appendHistoryBatch(logs);
      pushTicketsToCloud(syncItems);
      notify(
        cleanDue
          ? `Jadwal follow-up diterapkan ke ${rowsToUpdate.length} tiket`
          : `Jadwal follow-up dihapus dari ${rowsToUpdate.length} tiket`,
        cleanDue ? 'success' : 'info'
      );
    },
    [
      followUpDue,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleRescheduleFromAgenda = useCallback(
    (row: TicketRow, nextDueIso: string, detail?: string) => {
      const k = row['Ticket No'];
      const cleanDue = nextDueIso.trim();
      const nextDue = { ...followUpDue };
      if (cleanDue) nextDue[k] = cleanDue;
      else delete nextDue[k];
      setFollowUpDue(nextDue);
      writeJSON(STORAGE_KEYS.FU_SCHEDULE, nextDue);

      const entry = buildActivityEntry(
        'note_updated',
        detail
          ? `${detail}${cleanDue ? ` (${cleanDue.replace('T', ' ')} WIB)` : ''}`
          : cleanDue
            ? `Jadwal follow-up digeser ke ${cleanDue.replace('T', ' ')} WIB`
            : 'Jadwal follow-up dihapus'
      );
      const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
      appendHistoryBatch([{ ticketNo: k, type: 'note_updated', detail: entry.detail, entry }]);
      pushTicketsToCloud([
        buildTicketSyncPayload(k, {
          followUpDue: cleanDue,
          history: nextHist,
        }),
      ]);
      notify(
        cleanDue
          ? `Jadwal ${k} digeser ke ${cleanDue.replace('T', ' ')} WIB`
          : `Jadwal follow-up ${k} dihapus`,
        cleanDue ? 'success' : 'info'
      );
    },
    [
      followUpDue,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleChangeLocalActorName = useCallback(
    (name: string) => {
      const clean = name.trim() || 'Saya';
      setLocalPicName(clean);
      try {
        localStorage.setItem(STORAGE_KEYS.PIC_NAME, clean);
      } catch {
        // ignore
      }
      notify(`Nama PIC aktif diatur ke "${clean}"`, 'info');
    },
    [notify]
  );

  const handleAssignTickets = useCallback(
    (rowsToUpdate: TicketRow[], assigneeName: string) => {
      if (!rowsToUpdate.length) return;
      const cleanAssignee = assigneeName.trim();
      const nextAssignees = { ...assignees };
      const logs: Array<{
        ticketNo: string;
        type: TicketActivityType;
        detail: string;
        entry: TicketActivityEntry;
      }> = [];
      const syncItems: TicketSyncInput[] = [];
      const at = formatActivityTime();

      rowsToUpdate.forEach((row, idx) => {
        const k = row['Ticket No'];
        const prevPic = nextAssignees[k] || '';
        if (cleanAssignee) {
          nextAssignees[k] = cleanAssignee;
        } else {
          delete nextAssignees[k];
        }
        if (prevPic !== cleanAssignee) {
          const entry = buildActivityEntry(
            'assigned',
            cleanAssignee
              ? `Tiket ditugaskan ke PIC "${cleanAssignee}"`
              : `Klaim PIC "${prevPic}" dilepas`,
            idx,
            at
          );
          logs.push({ ticketNo: k, type: 'assigned', detail: entry.detail, entry });
          syncItems.push(
            buildTicketSyncPayload(k, {
              assignee: cleanAssignee,
              history: [entry, ...(history[k] || [])].slice(0, 50),
            })
          );
        }
      });

      setAssignees(nextAssignees);
      writeJSON(STORAGE_KEYS.ASSIGNEE, nextAssignees);
      if (logs.length > 0) appendHistoryBatch(logs);
      if (syncItems.length > 0) pushTicketsToCloud(syncItems);
      notify(
        cleanAssignee
          ? `${rowsToUpdate.length} tiket ditugaskan ke PIC "${cleanAssignee}"`
          : `Klaim PIC dilepas dari ${rowsToUpdate.length} tiket`,
        cleanAssignee ? 'success' : 'info'
      );
    },
    [assignees, history, buildActivityEntry, appendHistoryBatch, buildTicketSyncPayload, pushTicketsToCloud, notify]
  );

  const handleSaveEscalation = useCallback(
    (
      row: TicketRow,
      payload: { level: EscalationLevel; reason: string; l2Ticket: string; resolved: boolean }
    ) => {
      const k = row['Ticket No'];
      const at = formatActivityTime();
      const prev = escalations[k];
      const nextEsc: TicketEscalation = {
        level: payload.level,
        reason: payload.reason,
        l2Ticket: payload.l2Ticket || undefined,
        escalatedAt: prev?.escalatedAt || at,
        escalatedBy: prev?.escalatedBy || currentActorName,
        resolved: payload.resolved,
        ...(payload.resolved ? { resolvedAt: prev?.resolvedAt || at } : {}),
      };
      const nextAll = { ...escalations, [k]: nextEsc };
      setEscalations(nextAll);
      writeJSON(STORAGE_KEYS.ESCALATIONS, nextAll);

      const refTag = payload.l2Ticket ? ` [${payload.l2Ticket}]` : '';
      const entry = buildActivityEntry(
        'escalated',
        payload.resolved
          ? `Eskalasi ${payload.level}${refTag} ditandai selesai — ${payload.reason}`
          : `Dieskalasi ke ${payload.level}${refTag} — ${payload.reason}`
      );
      const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
      appendHistoryBatch([
        { ticketNo: k, type: 'escalated', detail: entry.detail, entry },
      ]);
      pushTicketsToCloud([
        buildTicketSyncPayload(k, {
          escalation: nextEsc,
          history: nextHist,
        }),
      ]);
      setEscalationRow(null);
      notify(
        payload.resolved
          ? `Eskalasi ${k} ditandai selesai`
          : `Tiket ${k} dieskalasikan ke ${payload.level}`,
        payload.resolved ? 'success' : 'warning'
      );
    },
    [escalations, currentActorName, history, buildActivityEntry, appendHistoryBatch, buildTicketSyncPayload, pushTicketsToCloud, notify]
  );

  const handleRemoveEscalation = useCallback(
    (row: TicketRow) => {
      const k = row['Ticket No'];
      const prev = escalations[k];
      if (!prev) {
        setEscalationRow(null);
        return;
      }
      const nextAll = { ...escalations };
      delete nextAll[k];
      setEscalations(nextAll);
      writeJSON(STORAGE_KEYS.ESCALATIONS, nextAll);

      const entry = buildActivityEntry(
        'escalated',
        `Status eskalasi (${prev.level}) dihapus dari tiket`
      );
      const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
      appendHistoryBatch([
        { ticketNo: k, type: 'escalated', detail: entry.detail, entry },
      ]);
      pushTicketsToCloud([
        buildTicketSyncPayload(k, {
          escalation: null,
          history: nextHist,
        }),
      ]);
      setEscalationRow(null);
      notify(`Status eskalasi ${k} dihapus`, 'info');
    },
    [escalations, history, buildActivityEntry, appendHistoryBatch, buildTicketSyncPayload, pushTicketsToCloud, notify]
  );

  const handleToggleEscalationResolved = useCallback(
    (row: TicketRow) => {
      const k = row['Ticket No'];
      const prev = escalations[k];
      if (!prev) return;
      const nextResolved = !prev.resolved;
      const at = formatActivityTime();
      const nextEsc: TicketEscalation = {
        ...prev,
        resolved: nextResolved,
        ...(nextResolved ? { resolvedAt: at } : { resolvedAt: undefined }),
      };
      if (!nextResolved) delete nextEsc.resolvedAt;
      const nextAll = { ...escalations, [k]: nextEsc };
      setEscalations(nextAll);
      writeJSON(STORAGE_KEYS.ESCALATIONS, nextAll);

      const refTag = prev.l2Ticket ? ` [${prev.l2Ticket}]` : '';
      const entry = buildActivityEntry(
        'escalated',
        nextResolved
          ? `Eskalasi ${prev.level}${refTag} ditandai selesai dari Monitor L2`
          : `Eskalasi ${prev.level}${refTag} dibuka kembali dari Monitor L2`
      );
      const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
      appendHistoryBatch([
        { ticketNo: k, type: 'escalated', detail: entry.detail, entry },
      ]);
      pushTicketsToCloud([
        buildTicketSyncPayload(k, {
          escalation: nextEsc,
          history: nextHist,
        }),
      ]);
      notify(
        nextResolved ? `Eskalasi ${k} ditandai selesai` : `Eskalasi ${k} dibuka kembali`,
        nextResolved ? 'success' : 'info'
      );
    },
    [
      escalations,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleToggleOptOut = useCallback(
    (rowsToUpdate: TicketRow[], enable: boolean, customReason?: string) => {
      if (!rowsToUpdate.length) return;
      const reason =
        customReason?.trim() || 'Permintaan distributor jangan dihubungi lagi';
      const at = formatActivityTime();
      const nextOpt = { ...optOuts };
      const logs: Array<{
        ticketNo: string;
        type: TicketActivityType;
        detail: string;
        entry: TicketActivityEntry;
      }> = [];
      const syncItems: TicketSyncInput[] = [];

      rowsToUpdate.forEach((row, idx) => {
        const k = row['Ticket No'];
        if (enable) {
          nextOpt[k] = { reason, markedAt: at, markedBy: currentActorName };
        } else {
          delete nextOpt[k];
        }
        const entry = buildActivityEntry(
          'optout_changed',
          enable
            ? `Ditandai Opt-Out (Jangan Hubungi): ${reason}`
            : 'Status Opt-Out dibuka (kontak diaktifkan kembali)',
          idx,
          at
        );
        logs.push({ ticketNo: k, type: 'optout_changed', detail: entry.detail, entry });
        syncItems.push(
          buildTicketSyncPayload(k, {
            optOut: enable ? nextOpt[k] : null,
            history: [entry, ...(history[k] || [])].slice(0, 50),
          })
        );
      });

      setOptOuts(nextOpt);
      writeJSON(STORAGE_KEYS.OPTOUTS, nextOpt);
      appendHistoryBatch(logs);
      pushTicketsToCloud(syncItems);
      notify(
        enable
          ? `${rowsToUpdate.length} tiket ditandai Opt-Out (dikecualikan dari antrean WA & SLA)`
          : `${rowsToUpdate.length} tiket diaktifkan kembali untuk dihubungi`,
        enable ? 'warning' : 'success'
      );
    },
    [optOuts, currentActorName, history, buildActivityEntry, appendHistoryBatch, buildTicketSyncPayload, pushTicketsToCloud, notify]
  );

  const handleSaveSlaConfig = useCallback(
    (patch: {
      slaHoursThreshold: number;
      slaRating1Hours: number;
      fuDaysThreshold: number;
      slaWorkingHoursOnly: boolean;
      slaHolidays: string[];
    }) => {
      const cleanHol = sanitizeSlaHolidays(patch.slaHolidays);
      setSlaHoursThreshold(patch.slaHoursThreshold);
      setSlaRating1Hours(patch.slaRating1Hours);
      setFuDaysThreshold(patch.fuDaysThreshold);
      setSlaWorkingHoursOnly(patch.slaWorkingHoursOnly);
      setSlaHolidays(cleanHol);
      try {
        localStorage.setItem(STORAGE_KEYS.SLA_HOURS, String(patch.slaHoursThreshold));
        localStorage.setItem(STORAGE_KEYS.SLA_R1_HOURS, String(patch.slaRating1Hours));
        localStorage.setItem(STORAGE_KEYS.FU_DAYS, String(patch.fuDaysThreshold));
        localStorage.setItem(STORAGE_KEYS.SLA_WORK_HOURS, patch.slaWorkingHoursOnly ? '1' : '0');
      } catch {
        // ignore
      }
      writeJSON(STORAGE_KEYS.SLA_HOLIDAYS, cleanHol);
      if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
        syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
          slaHoursThreshold: patch.slaHoursThreshold,
          slaRating1Hours: patch.slaRating1Hours,
          fuDaysThreshold: patch.fuDaysThreshold,
          slaWorkingHoursOnly: patch.slaWorkingHoursOnly,
          slaHolidays: cleanHol,
        }).catch((err) => markCloudQuotaHit(err));
      }
      notify(
        `Aturan SLA disimpan (R1 ${patch.slaRating1Hours}j · R2 ${patch.slaHoursThreshold}j · ${cleanHol.length} hari libur)`,
        'success'
      );
    },
    [cloudUser, activeWorkspaceId, cloudQuotaPaused, markCloudQuotaHit, notify]
  );

  const handleSaveRootCause = useCallback(
    (
      row: TicketRow,
      payload: {
        category: RootCauseCategory;
        actionPlan: string;
        internalStatus: RootCauseInternalStatus;
      }
    ) => {
      const k = row['Ticket No'];
      const at = formatActivityTime();
      const nextRc: TicketRootCause = {
        category: payload.category,
        actionPlan: payload.actionPlan.trim(),
        internalStatus: payload.internalStatus,
        updatedAt: at,
        updatedBy: currentActorName,
      };
      const nextAll = { ...rootCauses, [k]: nextRc };
      setRootCauses(nextAll);
      writeJSON(STORAGE_KEYS.ROOT_CAUSES, nextAll);

      const entry = buildActivityEntry(
        'root_cause_updated',
        `Tag Masalah "${nextRc.category}" [${nextRc.internalStatus}]${
          nextRc.actionPlan ? ` — ${nextRc.actionPlan}` : ''
        }`
      );
      const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
      appendHistoryBatch([
        { ticketNo: k, type: 'root_cause_updated', detail: entry.detail, entry },
      ]);
      pushTicketsToCloud([
        buildTicketSyncPayload(k, {
          rootCause: nextRc,
          history: nextHist,
        }),
      ]);
      setRootCauseTarget(null);
      notify(`Kategori masalah & action plan ${k} disimpan`, 'success');
    },
    [
      rootCauses,
      currentActorName,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleRemoveRootCause = useCallback(
    (row: TicketRow) => {
      const k = row['Ticket No'];
      if (!rootCauses[k]) {
        setRootCauseTarget(null);
        return;
      }
      const nextAll = { ...rootCauses };
      delete nextAll[k];
      setRootCauses(nextAll);
      writeJSON(STORAGE_KEYS.ROOT_CAUSES, nextAll);

      const entry = buildActivityEntry(
        'root_cause_updated',
        'Tag kategori masalah & action plan dihapus dari tiket'
      );
      const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
      appendHistoryBatch([
        { ticketNo: k, type: 'root_cause_updated', detail: entry.detail, entry },
      ]);
      pushTicketsToCloud([
        buildTicketSyncPayload(k, {
          rootCause: null,
          history: nextHist,
        }),
      ]);
      setRootCauseTarget(null);
      notify(`Tag masalah ${k} dihapus`, 'info');
    },
    [
      rootCauses,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleAutoTagRootCauses = useCallback(
    (rowsToTag: TicketRow[]) => {
      const untagged = rowsToTag.filter((r) => !rootCauses[r['Ticket No']]?.category);
      if (!untagged.length) {
        notify('Semua tiket rating ≤ 3★ sudah memiliki tag kategori masalah', 'info');
        return;
      }
      const at = formatActivityTime();
      const nextAll = { ...rootCauses };
      const logs: Array<{
        ticketNo: string;
        type: TicketActivityType;
        detail: string;
        entry: TicketActivityEntry;
      }> = [];
      const syncItems: TicketSyncInput[] = [];
      const catCounts = new Map<string, number>();

      untagged.forEach((row, idx) => {
        const k = row['Ticket No'];
        const suggestion = suggestRootCauseCategory(row);
        const nextRc: TicketRootCause = {
          category: suggestion.category,
          actionPlan: '',
          internalStatus: 'Terbuka',
          updatedAt: at,
          updatedBy: currentActorName,
        };
        nextAll[k] = nextRc;
        catCounts.set(suggestion.category, (catCounts.get(suggestion.category) || 0) + 1);
        const entry = buildActivityEntry(
          'root_cause_updated',
          `Auto-Tag Masalah "${suggestion.category}" [Terbuka] — ${suggestion.reason}`,
          idx,
          at
        );
        logs.push({ ticketNo: k, type: 'root_cause_updated', detail: entry.detail, entry });
        syncItems.push(
          buildTicketSyncPayload(k, {
            rootCause: nextRc,
            history: [entry, ...(history[k] || [])].slice(0, 50),
          })
        );
      });

      setRootCauses(nextAll);
      writeJSON(STORAGE_KEYS.ROOT_CAUSES, nextAll);
      appendHistoryBatch(logs);
      pushTicketsToCloud(syncItems);

      const topBreakdown = [...catCounts.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([c, n]) => `${c} (${n})`)
        .join(', ');
      notify(
        `${untagged.length} tiket otomatis di-tag kategori masalah: ${topBreakdown}`,
        'success'
      );
    },
    [
      rootCauses,
      currentActorName,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleToggleBrowserNotif = useCallback(async () => {
    if (browserNotifEnabled) {
      setBrowserNotifEnabled(false);
      try {
        localStorage.setItem(STORAGE_KEYS.BROWSER_NOTIF, '0');
      } catch {
        // ignore
      }
      notify('Notifikasi desktop browser dimatikan', 'info');
      return;
    }
    try {
      if (typeof window === 'undefined' || !('Notification' in window)) {
        notify('Browser ini tidak mendukung notifikasi desktop', 'warning');
        return;
      }
      let perm = Notification.permission;
      if (perm === 'default') {
        perm = await Notification.requestPermission();
      }
      if (perm !== 'granted') {
        notify('Izin notifikasi desktop ditolak browser — ubah izin di ikon gembok address bar', 'warning');
        return;
      }
      setBrowserNotifEnabled(true);
      try {
        localStorage.setItem(STORAGE_KEYS.BROWSER_NOTIF, '1');
      } catch {
        // ignore
      }
      notify('Notifikasi desktop aktif untuk jatuh tempo follow-up & respons baru', 'success');
      try {
        new Notification('CSAT L1 DMS — Notifikasi Aktif', {
          body: 'Pengingat jadwal follow-up & respons Google Form baru akan muncul di sini.',
          tag: 'csat-l1dms-test',
        });
      } catch {
        // ignore
      }
    } catch {
      notify('Notifikasi desktop tidak tersedia di lingkungan iframe ini', 'warning');
    }
  }, [browserNotifEnabled, notify]);

  const handleAutoDistributePic = useCallback(
    (assignments: Array<{ row: TicketRow; pic: string }>) => {
      if (!assignments.length) return;
      const nextAssignees = { ...assignees };
      const logs: Array<{
        ticketNo: string;
        type: TicketActivityType;
        detail: string;
        entry: TicketActivityEntry;
      }> = [];
      const syncItems: TicketSyncInput[] = [];
      const at = formatActivityTime();

      assignments.forEach(({ row, pic }, idx) => {
        const k = row['Ticket No'];
        const cleanPic = pic.trim();
        if (!cleanPic) return;
        nextAssignees[k] = cleanPic;
        const entry = buildActivityEntry(
          'assigned',
          `Dibagikan otomatis (Auto-Distribute) ke PIC "${cleanPic}"`,
          idx,
          at
        );
        logs.push({ ticketNo: k, type: 'assigned', detail: entry.detail, entry });
        syncItems.push(
          buildTicketSyncPayload(k, {
            assignee: cleanPic,
            history: [entry, ...(history[k] || [])].slice(0, 50),
          })
        );
      });

      setAssignees(nextAssignees);
      writeJSON(STORAGE_KEYS.ASSIGNEE, nextAssignees);
      if (logs.length > 0) appendHistoryBatch(logs);
      if (syncItems.length > 0) pushTicketsToCloud(syncItems);
      notify(`${syncItems.length} tiket berhasil dibagikan ke tim PIC`, 'success');
    },
    [
      assignees,
      history,
      buildActivityEntry,
      appendHistoryBatch,
      buildTicketSyncPayload,
      pushTicketsToCloud,
      notify,
    ]
  );

  const handleSavePeriodSnapshot = useCallback(
    (snapshot: PeriodSnapshot) => {
      setPeriodSnapshots((prev) => {
        const filtered = prev.filter((item) => item.id !== snapshot.id);
        const next = [snapshot, ...filtered].slice(0, 24);
        try {
          localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      notify(`Snapshot "${snapshot.label}" disimpan`, 'success');
    },
    [notify]
  );

  const handleDeletePeriodSnapshot = useCallback(
    (id: string) => {
      setPeriodSnapshots((prev) => {
        const next = prev.filter((item) => item.id !== id);
        try {
          localStorage.setItem(STORAGE_KEYS.SNAPSHOTS, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
      notify('Snapshot periode dihapus', 'info');
    },
    [notify]
  );

  const handleToggleAutoMarkResponded = useCallback((next: boolean) => {
    setAutoMarkResponded(next);
    try {
      localStorage.setItem(STORAGE_KEYS.AUTO_MARK_RESP, next ? '1' : '0');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (!autoMarkResponded || !resp.length || !rows.length) return;
    const matchedRows = rows.filter((r) => {
      const st = statusOf(r, statuses, sent);
      if (st !== 'Belum' && st !== 'Dikirim') return false;
      return findMatches(r, resp, respMap, rows).length > 0;
    });
    if (!matchedRows.length) return;

    const nextStatuses = { ...statuses };
    const at = formatActivityTime();
    const logs: Array<{
      ticketNo: string;
      type: TicketActivityType;
      detail: string;
      entry: TicketActivityEntry;
    }> = [];
    const syncItems: TicketSyncInput[] = [];

    matchedRows.forEach((r, idx) => {
      const k = r['Ticket No'];
      const prevSt = statusOf(r, statuses, sent);
      nextStatuses[k] = 'Dibalas';
      const entry = buildActivityEntry(
        'status_changed',
        `Status otomatis diubah "${prevSt}" → "Dibalas" (respons Google Form masuk)`,
        idx,
        at
      );
      logs.push({
        ticketNo: k,
        type: 'status_changed',
        detail: entry.detail,
        entry,
      });
      syncItems.push(
        buildTicketSyncPayload(k, {
          status: 'Dibalas',
          history: [entry, ...(history[k] || [])].slice(0, 50),
        })
      );
    });

    setStatuses(nextStatuses);
    writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
    appendHistoryBatch(logs);
    pushTicketsToCloud(syncItems);
    notify(
      `${matchedRows.length} tiket otomatis diubah ke "Dibalas" dari respons Google Form`,
      'success'
    );
  }, [
    autoMarkResponded,
    resp,
    rows,
    respMap,
    statuses,
    sent,
    history,
    buildActivityEntry,
    appendHistoryBatch,
    buildTicketSyncPayload,
    pushTicketsToCloud,
    notify,
  ]);

  const openEmail = (idx: number) => {
    const r = rows[idx];
    if (!r) return;
    const k = r['Ticket No'];
    if (optOuts[k]) {
      notify('Tiket ini ditandai Opt-Out / Jangan Hubungi', 'warning');
      return;
    }
    if (!canEmail(r, phones, clientContacts)) {
      notify('Follow-up email aktif bila nomor WA bermasalah dan email tersedia', 'warning');
      return;
    }
    const { subject, body: full } = buildEmailParts(
      r,
      tplEmail,
      names,
      truncateCase,
      maxCaseLen,
      sent,
      statuses,
      formUrl,
      clientContacts
    );
    let text = full;
    if (encodeURIComponent(text).length > 1800) {
      while (text.length > 50 && encodeURIComponent(text + '…').length > 1800) {
        text = text.slice(0, Math.floor(text.length * 0.95));
      }
      text += '…';
      navigator.clipboard
        .writeText(full)
        .then(() => notify('Pesan panjang dipotong; versi lengkap disalin ke clipboard', 'info'))
        .catch(() => notify('Pesan panjang dipotong oleh aplikasi email', 'warning'));
    }

    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const stamp = `${p(d.getDate())}/${p(d.getMonth() + 1)} ${p(d.getHours())}:${p(d.getMinutes())}`;
    const nextSent = { ...sent, [k]: stamp };
    const nextVia = { ...via, [k]: 'email' };
    setSent(nextSent);
    setVia(nextVia);
    writeJSON(STORAGE_KEYS.SENT, nextSent);
    writeJSON(STORAGE_KEYS.VIA, nextVia);

    let nextStatus = statusOf(r, statuses, sent);
    if (nextStatus === 'Belum' || !statuses[k]) {
      nextStatus = 'Dikirim';
      const nextStatuses = { ...statuses, [k]: 'Dikirim' as TicketStatus };
      setStatuses(nextStatuses);
      writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
    }

    const recipients = emailsOf(r).join(',');
    const entry = buildActivityEntry(
      'email_sent',
      `Follow-up email dibuka untuk ${recipients} (Subjek: ${subject})`
    );
    const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
    appendHistoryBatch([
      {
        ticketNo: k,
        type: 'email_sent',
        detail: entry.detail,
        entry,
      },
    ]);
    pushTicketsToCloud([
      buildTicketSyncPayload(k, {
        status: nextStatus,
        sentAt: stamp,
        via: 'email',
        history: nextHist,
      }),
    ]);

    window.location.href = `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  };

  /* ===== Sequential Queue ===== */
  const handleStartQueue = (
    indices: number[],
    mode: 'initial' | 'followup' | 'reminder' = 'initial'
  ) => {
    if (!indices.length) return;
    setPreviewMode(mode);
    setQueue({ list: indices, pos: 0, mode });
    setPreviewIdx(indices[0]);
  };

  const advanceQueue = () => {
    if (!queue) {
      setPreviewIdx(null);
      return;
    }
    const nextPos = queue.pos + 1;
    if (nextPos >= queue.list.length) {
      setQueue(null);
      setPreviewIdx(null);
      notify('Antrian selesai', 'success');
    } else {
      setQueue({ ...queue, pos: nextPos });
      setPreviewIdx(queue.list[nextPos]);
    }
  };

  /* ===== Excel / CSV Upload & Export ===== */
  const commitUploadedDataset = (
    nextRows: TicketRow[],
    nextSourceName: string,
    actionLabel: string
  ) => {
    setRows(nextRows);
    setSourceName(nextSourceName);
    setActiveDriveFileId(null);

    const saved = writeJSON(STORAGE_KEYS.DATA, { name: nextSourceName, rows: nextRows });
    if (cloudUser && activeWorkspaceMeta && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
      syncWorkspaceDataset(
        activeWorkspaceMeta.id,
        cloudUser,
        nextSourceName,
        nextRows,
        activeWorkspaceMeta.chunkCount,
        activeWorkspaceMeta.datasetVersion
      )
        .then((nextVer) => {
          loadedDatasetVersionRef.current = nextVer;
          notify(`${actionLabel} & disinkronkan ke tim Cloud`, 'success');
        })
        .catch((err) => {
          const msg = markCloudQuotaHit(err);
          notify(`Dimuat lokal, gagal sinkron ke Cloud: ${msg}`, 'warning');
        });
    }
    const activeToken = getAccessToken();
    if (activeToken && !activeWorkspaceMeta) {
      notify(actionLabel, 'success');
      setConfirmState({
        title: 'Simpan ke Google Drive?',
        message: `Dataset "${nextSourceName}" (${nextRows.length} baris) berhasil dimuat. Ingin langsung menyimpannya sebagai file baru di Google Drive?`,
        confirmLabel: 'Simpan ke Google Drive',
        cancelLabel: 'Nanti saja',
        onConfirm: () => {
          const cleanName = nextSourceName.replace(/\.(xlsx?|csv)$/i, '');
          handleSaveNewDriveFile(cleanName, true, nextRows, nextSourceName);
        },
      });
    } else if (!saved && banners.length > 0) {
      setConfirmState({
        title: 'Penyimpanan Browser Penuh',
        message:
          'Penyimpanan browser penuh (kemungkinan karena banner tambahan). Hapus banner tambahan agar data tiket baru bisa disimpan secara permanen, atau gunakan menu Google Drive di sidebar.',
        confirmLabel: 'Hapus Banner Tambahan & Simpan',
        destructive: true,
        onConfirm: () => {
          setBanners([]);
          try {
            localStorage.setItem(STORAGE_KEYS.BANNER, '[]');
          } catch {
            // ignore
          }
          const retry = writeJSON(STORAGE_KEYS.DATA, { name: nextSourceName, rows: nextRows });
          if (retry) notify('Banner tambahan dihapus & data berhasil disimpan', 'success');
        },
      });
    } else if (!saved) {
      try {
        localStorage.removeItem(STORAGE_KEYS.DATA);
      } catch {
        // ignore
      }
      if (!activeWorkspaceMeta) {
        notify('Penyimpanan browser penuh — gunakan Google Drive atau Tim Cloud untuk menyimpan data', 'warning');
      }
    } else if (!(cloudUser && activeWorkspaceMeta)) {
      notify(actionLabel, 'success');
    }
  };

  const handleUploadTicketFile = async (file: File) => {
    try {
      const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
      const ws = wb.Sheets[wb.SheetNames[0]];
      const rawData = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, {
        defval: '',
        raw: false,
      });
      const data: TicketRow[] = rawData.map((o) => {
        const n: Record<string, string> = {};
        Object.keys(o).forEach((k) => {
          n[k.trim()] = String(o[k] ?? '').trim();
        });
        return n as TicketRow;
      });
      if (!data.length || !('Ticket No' in data[0])) {
        setConfirmState({
          title: 'Format File Tidak Dikenali',
          message: "Kolom wajib 'Ticket No' tidak ditemukan pada baris header sheet pertama.",
          confirmLabel: 'Mengerti',
          cancelLabel: '',
          onConfirm: () => {},
        });
        return;
      }

      if (isCustomData && rows.length > 0) {
        setPendingUploadMerge(computeUploadMergeDiff(rows, data, file.name));
        return;
      }

      commitUploadedDataset(data, file.name, `${data.length} baris berhasil dimuat`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setConfirmState({
        title: 'Gagal Membaca File',
        message: `Terjadi kendala saat membaca file Excel/CSV: ${msg}`,
        confirmLabel: 'Tutup',
        cancelLabel: '',
        onConfirm: () => {},
      });
    }
  };

  const handleConfirmUploadMerge = (opts: { updateExisting: boolean; prependNew: boolean }) => {
    if (!pendingUploadMerge) return;
    const analysis = pendingUploadMerge;
    const merged = mergeTicketDatasets(rows, analysis.incomingRows, opts);
    setPendingUploadMerge(null);
    commitUploadedDataset(
      merged,
      analysis.fileName,
      `Mode Gabung: +${analysis.newRows.length} tiket baru (${merged.length} total)`
    );
  };

  const handleConfirmUploadReplace = () => {
    if (!pendingUploadMerge) return;
    const analysis = pendingUploadMerge;
    setPendingUploadMerge(null);
    commitUploadedDataset(
      analysis.incomingRows,
      analysis.fileName,
      `${analysis.incomingRows.length} baris dimuat (Mode Ganti Semua)`
    );
  };

  const handleExportTickets = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const name = `evaluasi-csat-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
    const baseCols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const head = baseCols.concat([
      'Nama Dipakai',
      'Nomor Penerima',
      'PIC Penanggung Jawab',
      'Status Tindak Lanjut',
      'Eskalasi L2',
      'Kategori Masalah',
      'Action Plan',
      'Opt-Out',
      'Catatan',
      'Waktu Kirim',
      'Isi Form',
      'Waktu Isi Form',
      'Alasan Rating',
      'Tahap Belum Sesuai',
      'Kanal Kirim',
    ]);
    const table = [head].concat(
      rows.map((r) => {
        const k = r['Ticket No'];
        const m = findMatches(r, resp, respMap, rows);
        const x = m[0];
        const esc = escalations[k];
        const rc = rootCauses[k];
        const opt = optOuts[k];
        return baseCols
          .map((c) => (r[c] == null ? '' : String(r[c])))
          .concat([
            nameOf(r, names, clientContacts),
            phoneOf(r, phones, clientContacts),
            assignees[k] || '',
            statusOf(r, statuses, sent),
            esc ? `${esc.level}${esc.resolved ? ' (Selesai)' : ' (Aktif)'}${esc.l2Ticket ? ` [${esc.l2Ticket}]` : ''}` : '',
            rc?.category || '',
            rc ? `[${rc.internalStatus}] ${rc.actionPlan || ''}`.trim() : '',
            opt ? `Ya (${opt.reason})` : '',
            notes[k] || '',
            sent[k] || '',
            x ? 'Sudah' : resp.length ? 'Belum' : 'Respons belum dimuat',
            x ? gVal(x, respMap, 'ts') : '',
            x ? gVal(x, respMap, 'alasan') : '',
            x ? gVal(x, respMap, 'tahap') : '',
            via[k] ? 'Email' : sent[k] ? 'WA' : '',
          ]);
      })
    );

    const auditTable = buildAuditTrailRows({
      rows,
      history,
      statuses,
      sent,
      via,
      assignees,
      escalations,
      optOuts,
      rootCauses,
    });

    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(
        wb,
        XLSX.utils.aoa_to_sheet(
          [['Ringkasan Evaluasi CSAT L1 DMS', '']].concat(
            summaryRows(rows, chartPeriod, target, statuses, sent).map(([k, v]) => [
              k,
              String(v),
            ])
          )
        ),
        'Ringkasan'
      );
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(table), 'Evaluasi CSAT');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(auditTable), 'Log Aktivitas Tim');
      XLSX.writeFile(wb, `${name}.xlsx`);
      notify('File Excel (3 sheet termasuk Log Aktivitas Tim) diekspor', 'success');
    } catch {
      const blob = new Blob(['\uFEFF' + toCSV(table)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${name}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      notify('Diunduh sebagai CSV', 'info');
    }
  };

  const handleExportAuditLog = () => {
    const auditTable = buildAuditTrailRows({
      rows,
      history,
      statuses,
      sent,
      via,
      assignees,
      escalations,
      optOuts,
      rootCauses,
    });
    if (auditTable.length <= 1) {
      notify('Belum ada riwayat aktivitas, penugasan PIC, eskalasi, atau opt-out yang tercatat', 'warning');
      return;
    }
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const fileName = `audit-log-aktivitas-csat-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(auditTable), 'Log Aktivitas Tim');
      XLSX.writeFile(wb, `${fileName}.xlsx`);
      notify(`${auditTable.length - 1} baris Audit Log Aktivitas diekspor ke Excel`, 'success');
    } catch {
      const blob = new Blob(['\uFEFF' + toCSV(auditTable)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${fileName}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      notify('Audit Log diunduh sebagai CSV', 'info');
    }
  };

  const handleExportScorecard = () => {
    const { agentSheet, picSheet } = buildScorecardWorkbookSheets({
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
      resp,
      respMap,
    });
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const dateStamp = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    const fileName = `Scorecard_Agent_PIC_${dateStamp}`;
    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(agentSheet), 'Scorecard Agent L1');
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(picSheet), 'Leaderboard PIC');
      XLSX.writeFile(wb, `${fileName}.xlsx`);
      notify('Scorecard Agent L1 & Leaderboard PIC diekspor ke Excel', 'success');
    } catch {
      const blob = new Blob(
        ['\uFEFF' + toCSV(agentSheet.map((row) => row.map((cell) => String(cell))))],
        { type: 'text/csv;charset=utf-8' }
      );
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${fileName}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      notify('Scorecard Agent L1 diunduh sebagai CSV', 'info');
    }
  };

  const handleUploadRespFile = async (file: File) => {
    try {
      if (/\.csv$/i.test(file.name)) {
        applyRespTable(parseCSV((await file.text()).replace(/^\uFEFF/, '')), file.name, {
          showPopupIfAny: true,
        });
      } else {
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const aoa = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[wb.SheetNames[0]], {
          header: 1,
          defval: '',
          raw: false,
        });
        applyRespTable(aoa, file.name, { showPopupIfAny: true });
      }
      notify('File respons form berhasil dimuat', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setConfirmState({
        title: 'Gagal Membaca File Respons',
        message: `Terjadi kendala: ${msg}`,
        confirmLabel: 'Tutup',
        cancelLabel: '',
        onConfirm: () => {},
      });
    }
  };

  const handleExportResp = (list: FormResponse[]) => {
    if (!list.length) {
      notify('Tidak ada respons untuk diexport', 'warning');
      return;
    }
    const table = [respCols.concat(['Tiket Cocok'])].concat(
      list.map((x) =>
        respCols
          .map((_, i) => (x.v[i] == null ? '' : String(x.v[i])))
          .concat([
            findMatchedTicketsForResp(x, rows, respMap)
              .map((r) => r['Ticket No'])
              .join(', '),
          ])
      )
    );
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const name = `respons-form-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;

    try {
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(table), 'Respons Form');
      XLSX.writeFile(wb, `${name}.xlsx`);
      notify('File respons diekspor ke Excel', 'success');
    } catch {
      const blob = new Blob(['\uFEFF' + toCSV(table)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `${name}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      notify('Diunduh sebagai CSV', 'info');
    }
  };

  /* ===== Backup, Restore, Reset, Banner ===== */
  const handleBackup = () => {
    const b = makeBackup();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(b)], { type: 'application/json' }));
    a.download = `cadangan-csat-${b.saved.slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    notify('File cadangan diunduh', 'success');
  };

  const handleRestoreFile = (file: File) => {
    setConfirmState({
      title: 'Pulihkan Cadangan',
      message:
        'Pulihkan akan MENGGANTI status, catatan, template, nama, nomor, dan data tiket di browser ini dengan isi file cadangan. Lanjutkan?',
      confirmLabel: 'Ya, Pulihkan Sekarang',
      destructive: true,
      onConfirm: async () => {
        try {
          applyBackup(await file.text());
          window.location.reload();
        } catch (err) {
          const msg = err instanceof Error ? err.message : String(err);
          notify(`Gagal memulihkan: ${msg}`, 'error');
        }
      },
    });
  };

  const handleResetStatuses = () => {
    setConfirmState({
      title: 'Reset Semua Status',
      message: "Kembalikan semua status tiket ke 'Belum'? Catatan tindak lanjut tidak akan dihapus.",
      confirmLabel: 'Reset Status',
      destructive: true,
      onConfirm: () => {
        const affectedKeys = [...new Set([...Object.keys(statuses), ...Object.keys(sent)])];
        setSent({});
        setStatuses({});
        setVia({});
        writeJSON(STORAGE_KEYS.SENT, {});
        writeJSON(STORAGE_KEYS.STATUS, {});
        writeJSON(STORAGE_KEYS.VIA, {});
        if (affectedKeys.length > 0) {
          pushTicketsToCloud(
            affectedKeys.map((k) =>
              buildTicketSyncPayload(k, { status: 'Belum', sentAt: '', via: '' })
            )
          );
        }
        notify('Semua status dikembalikan ke Belum', 'success');
      },
    });
  };

  const handleRevertDefaultData = () => {
    setConfirmState({
      title: 'Kembali ke Data Bawaan',
      message: 'Hapus data upload dari browser ini dan kembali menggunakan dataset bawaan?',
      confirmLabel: 'Gunakan Data Bawaan',
      destructive: true,
      onConfirm: () => {
        try {
          localStorage.removeItem(STORAGE_KEYS.DATA);
        } catch {
          // ignore
        }
        setRows(DEFAULT_DATA);
        setSourceName(DEFAULT_SOURCE);
        notify('Kembali ke data bawaan', 'success');
      },
    });
  };

  const handleAddBanners = async (files: FileList) => {
    const incoming = [...files];
    const next = [...banners];
    let added = 0;
    let failed = 0;
    for (const f of incoming) {
      if (next.length >= MAX_BANNER) break;
      try {
        next.push(await shrinkImage(f));
        added++;
      } catch {
        failed++;
      }
    }
    if (added > 0) {
      setBanners(next);
      const saved = writeJSON(STORAGE_KEYS.BANNER, next);
      if (!saved) {
        notify(
          'Banner tampil, tetapi penyimpanan browser penuh sehingga tidak tersimpan permanen',
          'warning'
        );
      } else {
        notify(
          `${added} banner ditambahkan${failed ? `, ${failed} gagal dibaca` : ''}${
            incoming.length - added - failed ? ` (maksimal ${MAX_BANNER})` : ''
          }`,
          'success'
        );
      }
    } else if (failed > 0) {
      notify('Gagal membaca file gambar', 'error');
    }
  };

  const handleDeleteBanner = (customIndex: number) => {
    setConfirmState({
      title: 'Hapus Banner Tambahan',
      message: 'Hapus banner tambahan yang sedang tampil? Banner utama akan tetap dipertahankan.',
      confirmLabel: 'Hapus Banner',
      destructive: true,
      onConfirm: () => {
        const next = banners.filter((_, idx) => idx !== customIndex);
        setBanners(next);
        writeJSON(STORAGE_KEYS.BANNER, next);
        notify('Banner tambahan dihapus', 'info');
      },
    });
  };

  const saveGitHubBannerConfig = useCallback((next: GitHubBannerConfig) => {
    setGithubBannerConfig(next);
    writeJSON(STORAGE_KEYS.GITHUB_BANNERS, next);
  }, []);

  const handleSyncGitHubFolder = useCallback(
    async (folderUrl: string, token?: string, silent = false) => {
      const cleanUrl = folderUrl.trim();
      if (!cleanUrl) return;
      setIsSyncingGitHub(true);
      if (!silent) setGithubBannerError(null);
      try {
        const result = await fetchGitHubFolderImages(cleanUrl, token);
        const next: GitHubBannerConfig = {
          ...githubBannerConfig,
          folderUrl: cleanUrl,
          urls: result.urls,
          lastSynced: new Date().toISOString(),
        };
        saveGitHubBannerConfig(next);
        setGithubBannerError(null);
        if (!silent) {
          notify(
            `Slideshow GitHub aktif: ${result.urls.length} gambar dimuat dari ${result.checkedPath}`,
            'success'
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat gambar dari GitHub';
        if (!silent) {
          setGithubBannerError(msg);
          notify(msg, 'error');
        }
      } finally {
        setIsSyncingGitHub(false);
      }
    },
    [githubBannerConfig, saveGitHubBannerConfig, notify]
  );

  useEffect(() => {
    if (githubBannerConfig.folderUrl) {
      handleSyncGitHubFolder(githubBannerConfig.folderUrl, undefined, true);
    }
    // Auto-sync saved GitHub banner folder once on startup
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAddGitHubManualUrls = (rawLines: string) => {
    const lines = rawLines
      .split(/\r?\n/)
      .map((l) => normalizeGitHubImageUrl(l))
      .filter((u): u is string => Boolean(u));
    if (!lines.length) {
      setGithubBannerError('Tidak ada link gambar GitHub yang valid ditemukan.');
      notify('Link gambar tidak valid', 'warning');
      return;
    }
    const merged = [...new Set([...githubBannerConfig.urls, ...lines])].slice(0, 20);
    saveGitHubBannerConfig({
      ...githubBannerConfig,
      urls: merged,
    });
    setGithubBannerError(null);
    notify(`${lines.length} link gambar GitHub ditambahkan ke slideshow`, 'success');
  };

  const handleImportPrivateGitHubUrls = async (urls: string[], token: string) => {
    setIsSyncingGitHub(true);
    setGithubBannerError(null);
    try {
      const imported = await importGitHubImagesWithToken(urls, token);
      const nextBanners = [...banners, ...imported].slice(0, MAX_BANNER);
      setBanners(nextBanners);
      writeJSON(STORAGE_KEYS.BANNER, nextBanners);
      // Clear raw private URLs so broken 404 slides aren't shown alongside imported copies
      saveGitHubBannerConfig({
        ...githubBannerConfig,
        urls: [],
      });
      setGithubBannerOpen(false);
      notify(`${imported.length} gambar banner GitHub berhasil diimpor ke slideshow`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengimpor gambar GitHub';
      setGithubBannerError(msg);
      notify(msg, 'error');
    } finally {
      setIsSyncingGitHub(false);
    }
  };

  const handleToggleGitHubIncludeDefault = (include: boolean) => {
    saveGitHubBannerConfig({
      ...githubBannerConfig,
      includeDefault: include,
    });
  };

  const handleDeleteGitHubBanner = (githubIndex: number, askConfirm = false) => {
    const doRemove = () => {
      const nextUrls = githubBannerConfig.urls.filter((_, idx) => idx !== githubIndex);
      saveGitHubBannerConfig({
        ...githubBannerConfig,
        urls: nextUrls,
      });
      notify('Banner GitHub dihapus dari slideshow', 'info');
    };
    if (!askConfirm) {
      doRemove();
      return;
    }
    setConfirmState({
      title: 'Hapus Banner GitHub',
      message: 'Hapus gambar banner GitHub yang sedang tampil dari daftar slideshow?',
      confirmLabel: 'Hapus Banner',
      destructive: true,
      onConfirm: doRemove,
    });
  };

  const handleClearGitHubBanners = () => {
    setConfirmState({
      title: 'Hapus Semua Banner GitHub',
      message: 'Hapus semua gambar banner GitHub dan link sinkronisasi folder dari slideshow?',
      confirmLabel: 'Hapus Semua',
      destructive: true,
      onConfirm: () => {
        saveGitHubBannerConfig({
          folderUrl: '',
          urls: [],
          includeDefault: true,
        });
        setGithubBannerError(null);
        notify('Semua banner GitHub dihapus', 'info');
      },
    });
  };

  const handleClearAllBanners = () => {
    setConfirmState({
      title: 'Hapus Semua Banner Tambahan',
      message: 'Hapus semua banner tambahan dari penyimpanan browser? Banner utama tetap ada.',
      confirmLabel: 'Hapus Semua',
      destructive: true,
      onConfirm: () => {
        setBanners([]);
        writeJSON(STORAGE_KEYS.BANNER, []);
        notify('Semua banner tambahan dihapus', 'info');
      },
    });
  };

  const handleSaveTemplate = (group: TemplateGroup, text: string, emailSubject?: string) => {
    const syncTpl = (patch: Parameters<typeof syncWorkspaceSettings>[2]) => {
      if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
        syncWorkspaceSettings(activeWorkspaceId, cloudUser, patch).catch((err) => {
          const msg = markCloudQuotaHit(err);
          notify(`Gagal sinkron template ke Cloud: ${msg}`, 'warning');
        });
      }
    };

    if (group === 'all') {
      setTemplate(text);
      try {
        if (text === DEFAULT_TEMPLATE) localStorage.removeItem(STORAGE_KEYS.TPL);
        else localStorage.setItem(STORAGE_KEYS.TPL, text);
        notify('Template umum disimpan', 'success');
      } catch {
        notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
      }
      syncTpl({ template: text });
    } else if (group === 'followup') {
      setTplFollowup(text);
      try {
        if (text === DEFAULT_FOLLOWUP_TEMPLATE) localStorage.removeItem(STORAGE_KEYS.TPL_FU);
        else localStorage.setItem(STORAGE_KEYS.TPL_FU, text);
        notify('Template pengingat follow-up WA disimpan', 'success');
      } catch {
        notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
      }
      syncTpl({ tplFollowup: text });
    } else if (group === 'reminder') {
      setTplReminder(text);
      try {
        if (text === DEFAULT_REMINDER_TEMPLATE) localStorage.removeItem(STORAGE_KEYS.TPL_REMINDER);
        else localStorage.setItem(STORAGE_KEYS.TPL_REMINDER, text);
        notify('Template Reminder Follow-up WA disimpan', 'success');
      } catch {
        notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
      }
      syncTpl({ tplReminder: text });
    } else if (group === 'email') {
      const nextEmail: EmailTemplateSettings = {
        subject: emailSubject ?? tplEmail.subject,
        body: text,
      };
      setTplEmail(nextEmail);
      try {
        if (nextEmail.subject === DEFAULT_EMAIL_SUBJECT) {
          localStorage.removeItem(STORAGE_KEYS.TPL_EMAIL_SUBJ);
        } else {
          localStorage.setItem(STORAGE_KEYS.TPL_EMAIL_SUBJ, nextEmail.subject);
        }
        if (nextEmail.body === DEFAULT_EMAIL_BODY) {
          localStorage.removeItem(STORAGE_KEYS.TPL_EMAIL_BODY);
        } else {
          localStorage.setItem(STORAGE_KEYS.TPL_EMAIL_BODY, nextEmail.body);
        }
        notify('Template email follow-up disimpan', 'success');
      } catch {
        notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
      }
      syncTpl({ tplEmailSubject: nextEmail.subject, tplEmailBody: nextEmail.body });
    } else {
      const next: TemplateRatings = {
        ...tplR,
        [group]: text.trim() ? text : '',
      };
      setTplR(next);
      try {
        if (!next.low && !next.mid) localStorage.removeItem(STORAGE_KEYS.TPL_R);
        else localStorage.setItem(STORAGE_KEYS.TPL_R, JSON.stringify(next));
        notify(
          next[group]
            ? `Template ${GROUP_LABELS[group]} disimpan`
            : `Template ${GROUP_LABELS[group]} dikosongkan, memakai template umum`,
          'success'
        );
      } catch {
        notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
      }
      syncTpl({ tplLow: next.low, tplMid: next.mid });
    }
  };

  const handleSaveFormUrl = (nextUrl: string) => {
    const normalized = normalizeFormUrl(nextUrl);
    setFormUrl(normalized);
    try {
      if (normalized === FORM_URL) localStorage.removeItem(STORAGE_KEYS.FORM_URL);
      else localStorage.setItem(STORAGE_KEYS.FORM_URL, normalized);
    } catch {
      // ignore
    }
    if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
      syncWorkspaceSettings(activeWorkspaceId, cloudUser, { formUrl: normalized }).catch(
        (err) => {
          const msg = markCloudQuotaHit(err);
          notify(`Gagal sinkron link form ke Cloud: ${msg}`, 'warning');
        }
      );
    }
    notify(
      normalized === FORM_URL
        ? 'Link Google Form dikembalikan ke bawaan'
        : 'Link Google Form berhasil disimpan & otomatis dipakai pada {link_form}',
      'success'
    );
  };

  const handleSaveQuickSnippets = useCallback(
    (next: QuickWaSnippet[]) => {
      const sanitized = sanitizeQuickSnippets(next);
      const finalList = sanitized.length > 0 ? sanitized : QUICK_WA_SNIPPETS;
      setQuickSnippets(finalList);
      writeJSON(STORAGE_KEYS.QUICK_SNIPPETS, finalList);
      if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
        syncWorkspaceSettings(activeWorkspaceId, cloudUser, { quickSnippets: finalList }).catch(
          (err) => {
            const msg = markCloudQuotaHit(err);
            notify(`Gagal sinkron balasan cepat ke Cloud: ${msg}`, 'warning');
          }
        );
      }
    },
    [cloudUser, activeWorkspaceId, cloudQuotaPaused, markCloudQuotaHit, notify]
  );

  const activeMeta = TAB_META.find((t) => t.key === activeTab) || TAB_META[0];
  const previewRow = previewIdx !== null ? rows[previewIdx] || null : null;

  const renderDataMenuItems = (closeAfter?: () => void) => (
    <>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          uploadInputRef.current?.click();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>Upload Excel / CSV</span>
      </button>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          openCloudCollabModal();
          setMobileMenuOpen(false);
        }}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <span className="flex items-center gap-2.5 truncate">
          <Users className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span className="truncate">Kolaborasi Tim Cloud</span>
        </span>
        {activeWorkspaceMeta ? (
          <span className="inline-flex items-center gap-1 rounded bg-[var(--success-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--success)]">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[var(--success)]" />
            Live
          </span>
        ) : (
          <span className="text-[10px] font-semibold text-[var(--muted)]">
            {cloudUser ? 'Gabung' : 'Masuk'}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          setDriveOpen(true);
          setMobileMenuOpen(false);
          if (!needsDriveAuth && getAccessToken()) {
            refreshDriveFiles();
          }
        }}
        className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <span className="flex items-center gap-2.5 truncate">
          <Cloud className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span className="truncate">Google Drive</span>
        </span>
        {hasUnsyncedDriveChanges ? (
          <span className="inline-flex items-center gap-1 rounded bg-[var(--warning-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--warning)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--warning)]" />
            Belum sync
          </span>
        ) : (
          <span
            className={`text-[10px] font-semibold ${
              needsDriveAuth ? 'text-[var(--muted)]' : 'text-[var(--success)]'
            }`}
          >
            {needsDriveAuth ? 'Masuk' : 'Aktif'}
          </span>
        )}
      </button>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          handleExportTickets();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>Export Excel</span>
      </button>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          handleExportAuditLog();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>Export Audit Log</span>
      </button>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          handleBackup();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <Save className="h-3.5 w-3.5 text-[var(--muted)]" />
        <span>Cadangkan JSON</span>
      </button>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          restoreInputRef.current?.click();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <RotateCcw className="h-3.5 w-3.5 text-[var(--muted)]" />
        <span>Pulihkan Cadangan</span>
      </button>
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          setStorageOpen(true);
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-subtle)]"
      >
        <HardDrive className="h-3.5 w-3.5 text-[var(--muted)]" />
        <span>Penyimpanan Browser</span>
      </button>
      {isCustomData && (
        <button
          type="button"
          onClick={() => {
            closeAfter?.();
            handleRevertDefaultData();
          }}
          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--warning)] hover:bg-[var(--warning-soft)]"
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span>Kembalikan Data Bawaan</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => {
          closeAfter?.();
          handleResetStatuses();
        }}
        className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-medium text-[var(--danger)] hover:bg-[var(--danger-soft)]"
      >
        <ShieldAlert className="h-3.5 w-3.5" />
        <span>Reset Semua Status</span>
      </button>
    </>
  );

  const renderAppearanceControls = (onAfterLayoutSelect?: () => void) => (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--muted)]">
          Tampilan
        </span>
        <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
          {(
            [
              { key: 'auto', icon: Monitor, title: 'Otomatis' },
              { key: 'light', icon: Sun, title: 'Terang' },
              { key: 'dark', icon: Moon, title: 'Gelap' },
            ] as Array<{
              key: ThemeMode;
              icon: React.ComponentType<{ className?: string }>;
              title: string;
            }>
          ).map(({ key, icon: ModeIcon, title }) => (
            <button
              key={key}
              type="button"
              title={title}
              aria-label={`Mode ${title}`}
              onClick={() => setTheme((prev) => ({ ...prev, mode: key }))}
              className={`rounded-md p-1.5 transition-colors ${
                theme.mode === key
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--muted)] hover:text-[var(--text)]'
              }`}
            >
              <ModeIcon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-[var(--muted)]">Aksen</span>
        <div className="flex items-center gap-1.5">
          {ACCENT_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              title={opt.label}
              aria-label={opt.label}
              onClick={() => setTheme((prev) => ({ ...prev, accent: opt.key as AccentKey }))}
              style={{ backgroundColor: opt.color }}
              className={`h-5 w-5 rounded-full transition-transform ${
                theme.accent === opt.key
                  ? 'scale-110 ring-2 ring-[var(--text)] ring-offset-2 ring-offset-[var(--surface-subtle)]'
                  : 'opacity-80 hover:opacity-100'
              }`}
            />
          ))}
        </div>
      </div>

      <div className="space-y-1.5 pt-1 border-t border-[var(--border)]">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-medium text-[var(--muted)]">Layout</span>
          <span className="text-[10px] font-semibold text-[var(--accent)]">
            {LAYOUT_OPTIONS.find((o) => o.key === layoutMode)?.label}
          </span>
        </div>
        <div
          role="group"
          aria-label="Pilih layout dashboard"
          className="grid grid-cols-3 gap-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5"
        >
          {LAYOUT_OPTIONS.map((opt) => {
            const active = layoutMode === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                title={opt.desc}
                onClick={() => {
                  setTheme((prev) => ({ ...prev, layout: opt.key }));
                  onAfterLayoutSelect?.();
                }}
                className={`rounded-md px-1.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--muted)] hover:text-[var(--text)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderQuickSyncButton = (compactLabel = false) => (
    <button
      type="button"
      onClick={handleQuickSyncDrive}
      disabled={isSavingDrive}
      title={
        activeDriveFile
          ? hasUnsyncedDriveChanges
            ? `Ada perubahan status/catatan yang belum disimpan ke ${activeDriveFile.name}`
            : `Tersinkron ke ${activeDriveFile.name}${
                lastDriveSyncAt
                  ? ` (${lastDriveSyncAt.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })})`
                  : ''
              }`
          : 'Sinkronkan atau simpan data saat ini ke Google Drive'
      }
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
        hasUnsyncedDriveChanges
          ? 'border-[var(--warning)]/60 bg-[var(--warning-soft)] text-[var(--warning)] hover:border-[var(--warning)]'
          : !needsDriveAuth && activeDriveFile
            ? 'border-[var(--success)]/40 bg-[var(--success-soft)] text-[var(--success)] hover:border-[var(--success)]'
            : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
      }`}
    >
      {isSavingDrive ? (
        <RefreshCw className="h-3.5 w-3.5 animate-spin" />
      ) : !hasUnsyncedDriveChanges && !needsDriveAuth && activeDriveFile ? (
        <CheckCircle2 className="h-3.5 w-3.5" />
      ) : (
        <Cloud className="h-3.5 w-3.5" />
      )}
      {!compactLabel && (
        <span className="hidden sm:inline">
          {isSavingDrive
            ? 'Menyinkronkan…'
            : hasUnsyncedDriveChanges
              ? 'Sync Drive'
              : !needsDriveAuth && activeDriveFile
                ? 'Tersinkron'
                : 'Sync Drive'}
        </span>
      )}
      {hasUnsyncedDriveChanges && !isSavingDrive && (
        <span
          aria-label="Ada perubahan belum tersimpan ke Drive"
          className="h-2 w-2 rounded-full bg-[var(--warning)]"
        />
      )}
    </button>
  );

  const renderRespNotifButton = () => (
    <button
      type="button"
      onClick={() => {
        if (resp.length > 0) setRespNotifOpen(true);
        else loadFromSheet(respUrl, { manual: true });
      }}
      title={
        unseenRespSet.size > 0
          ? `${unseenRespSet.size} respons form baru belum dibaca`
          : resp.length > 0
            ? `Lihat ${resp.length} respons form yang sudah isi`
            : 'Muat & cek respons form'
      }
      aria-label="Notifikasi Respons Form"
      className={`relative inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
        unseenRespSet.size > 0
          ? 'border-[var(--warning)]/70 bg-[var(--warning-soft)] text-[var(--warning)] hover:border-[var(--warning)]'
          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
      }`}
    >
      <BellRing className={`h-3.5 w-3.5 ${unseenRespSet.size > 0 ? 'animate-pulse' : ''}`} />
      <span className="hidden sm:inline">Respons</span>
      {resp.length > 0 && (
        <span
          className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none ${
            unseenRespSet.size > 0
              ? 'bg-[var(--warning)] text-white'
              : 'bg-[var(--accent-soft)] text-[var(--accent)]'
          }`}
        >
          {unseenRespSet.size > 0 ? `${unseenRespSet.size} baru` : resp.length}
        </span>
      )}
    </button>
  );

  const onlineTeammateCount = workspaceMembers.filter(
    (m) => m.lastSeenAt && Date.now() - m.lastSeenAt.getTime() < 10 * 60 * 1000
  ).length;

  const renderCloudCollabButton = () => (
    <button
      type="button"
      onClick={openCloudCollabModal}
      title={
        activeWorkspaceMeta
          ? `Terhubung ke "${activeWorkspaceMeta.name}" (${onlineTeammateCount} tim online)`
          : 'Kolaborasi tim multi-user real-time (Database Cloud)'
      }
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
        activeWorkspaceMeta
          ? 'border-[var(--success)]/45 bg-[var(--success-soft)] text-[var(--success)] hover:border-[var(--success)]'
          : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
      }`}
    >
      {activeWorkspaceMeta ? (
        <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--success)]" />
      ) : (
        <Users className="h-3.5 w-3.5" />
      )}
      <span className="hidden sm:inline max-w-[130px] truncate">
        {activeWorkspaceMeta ? activeWorkspaceMeta.name : 'Tim Cloud'}
      </span>
      {activeWorkspaceMeta && (
        <span className="rounded bg-[var(--success)] px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none text-white">
          {Math.max(1, onlineTeammateCount)}
        </span>
      )}
    </button>
  );

  const commandPaletteActions: CommandPaletteActionItem[] = [
    ...TAB_META.map((t) => ({
      id: `tab-${t.key}`,
      group: 'Tab' as const,
      label: `Buka Tab: ${t.label}`,
      subtitle: t.subtitle,
      keywords: `tab menu ${t.label}`,
      onSelect: () => selectTab(t.key),
    })),
    {
      id: 'act-agenda-fu',
      group: 'Aksi Cepat',
      label: 'Buka Agenda Follow-up & Telepon Ulang',
      subtitle: 'Jadwal terlewat, hari ini, besok, dan mendatang',
      keywords: 'agenda fu schedule telepon ulang',
      onSelect: () => setFollowUpAgendaOpen(true),
    },
    {
      id: 'act-monitor-l2',
      group: 'Aksi Cepat',
      label: 'Buka Monitor Eskalasi L2 & Aging',
      subtitle: 'Pantau seluruh tiket yang dieskalasi ke L2 DMS / Supervisor',
      keywords: 'eskalasi l2 supervisor monitor aging',
      onSelect: () => setEscalationMonitorOpen(true),
    },
    {
      id: 'act-watchlist-dt',
      group: 'Aksi Cepat',
      label: 'Buka Watchlist Kesehatan Distributor',
      subtitle: 'Distributor dengan keluhan berulang atau skor rendah',
      keywords: 'watchlist dt kesehatan distributor repeat case',
      onSelect: () => setDistributorHealthOpen(true),
    },
    {
      id: 'act-bagi-pic',
      group: 'Aksi Cepat',
      label: 'Bagi Tugas PIC Otomatis',
      subtitle: 'Distribusikan tiket belum diklaim ke PIC aktif secara adil',
      keywords: 'bagi tugas pic assign distribusi',
      onSelect: () => setAutoDistributeOpen(true),
    },
    {
      id: 'act-rekap-wa',
      group: 'Aksi Cepat',
      label: 'Buat Rekap WA Harian / Mingguan Leader',
      subtitle: 'Format ringkasan siap kirim ke grup WhatsApp',
      keywords: 'rekap digest wa harian mingguan leader',
      onSelect: () => setDailyDigestOpen(true),
    },
    {
      id: 'act-sla-holiday',
      group: 'Aksi Cepat',
      label: 'Pengaturan Jam Kerja SLA & Hari Libur Nasional',
      subtitle: 'Kelola tanggal merah agar SLA tetap akurat',
      keywords: 'sla libur nasional jam kerja',
      onSelect: () => setSlaHolidaysOpen(true),
    },
    {
      id: 'act-export-excel',
      group: 'Aksi Cepat',
      label: 'Export Data Tiket ke Excel (.xlsx)',
      subtitle: 'Unduh seluruh data tiket & progres tindak lanjut',
      keywords: 'export excel xlsx download',
      onSelect: handleExportTickets,
    },
    {
      id: 'act-export-scorecard',
      group: 'Aksi Cepat',
      label: 'Export Scorecard Agent L1 & PIC (.xlsx)',
      subtitle: 'Laporan 2 sheet performa agent dan beban kerja PIC',
      keywords: 'export scorecard agent pic leaderboard',
      onSelect: handleExportScorecard,
    },
    {
      id: 'act-export-audit',
      group: 'Aksi Cepat',
      label: 'Export Audit Log Aktivitas (.xlsx)',
      subtitle: 'Jejak riwayat telepon, WA, ubah status, dan eskalasi',
      keywords: 'export audit log riwayat',
      onSelect: handleExportAuditLog,
    },
    {
      id: 'act-presentasi',
      group: 'Aksi Cepat',
      label: 'Buka Mode Presentasi',
      subtitle: 'Tampilan layar penuh untuk rapat evaluasi CSAT',
      keywords: 'presentasi rapat meeting fullscreen',
      onSelect: () => {
        setPreviewIdx(null);
        setQueue(null);
        setPresentOpen(true);
      },
    },
    {
      id: 'act-tim-cloud',
      group: 'Aksi Cepat',
      label: 'Buka Workspace Tim Cloud Multi-User',
      subtitle: 'Masuk, gabung workspace, atau cek sinkronisasi tim',
      keywords: 'cloud tim workspace firestore sinkron',
      onSelect: openCloudCollabModal,
    },
  ];

  return (
    <div
      className={`min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col ${
        layoutMode === 'topnav' ? '' : 'lg:flex-row'
      }`}
    >
      {/* Hidden File Inputs */}
      <input
        ref={uploadInputRef}
        type="file"
        accept=".xls,.xlsx,.csv"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleUploadTicketFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={restoreInputRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleRestoreFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={bannerInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleAddBanners(e.target.files);
          }
          e.target.value = '';
        }}
      />

      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar Navigation: Full 260px in Klasik, 72px Icon Rail in Fokus, Mobile Drawer in Top Nav */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-[transform,width,padding] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
          layoutMode === 'topnav'
            ? 'w-[260px] lg:hidden'
            : layoutMode === 'compact'
              ? 'w-[260px] shrink-0 lg:sticky lg:top-0 lg:h-screen lg:w-[72px] lg:translate-x-0'
              : 'w-[260px] shrink-0 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div
          className={`flex items-center justify-between border-b border-[var(--border)] transition-all duration-300 ${
            layoutMode === 'compact' ? 'px-4 py-4 lg:justify-center lg:px-2 lg:py-3.5' : 'px-4 py-4'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                layoutMode === 'compact' ? 'h-16 w-16 lg:h-11 lg:w-11 lg:rounded-xl' : 'h-16 w-16'
              }`}
            >
              <img
                src="/assets/aistudio/Glossy_CSAT_Evaluation_Dashboard_Badge_4b490441.png"
                alt="Logo CSAT L1 DMS"
                referrerPolicy="no-referrer"
                className="h-full w-full scale-[1.03] object-cover"
              />
            </div>
            <div className={layoutMode === 'compact' ? 'lg:hidden' : ''}>
              <div className="text-sm font-extrabold leading-tight tracking-tight text-[var(--text)]">
                CSAT L1 DMS
              </div>
              <div className="text-[11px] font-medium text-[var(--muted)]">
                Evaluasi &amp; Tindak Lanjut
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Tutup navigasi"
            className="rounded-lg p-1 text-[var(--muted)] hover:text-[var(--text)] lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation Modules */}
        <div
          className={`flex-1 overflow-y-auto py-4 space-y-6 ${
            layoutMode === 'compact' ? 'px-3 lg:px-2 lg:space-y-3' : 'px-3'
          }`}
        >
          <nav aria-label="Menu utama" className="space-y-1">
            <div
              className={`px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)] ${
                layoutMode === 'compact' ? 'lg:hidden' : ''
              }`}
            >
              Workspace
            </div>
            {TAB_META.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  title={item.label}
                  data-active={isActive ? 'true' : 'false'}
                  onClick={() => {
                    selectTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`nav-item-motion flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold ${
                    layoutMode === 'compact'
                      ? 'justify-between lg:justify-center lg:px-0 lg:py-2.5'
                      : 'justify-between'
                  } ${
                    isActive
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 truncate">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span className={`truncate ${layoutMode === 'compact' ? 'lg:hidden' : ''}`}>
                      {item.label}
                    </span>
                  </span>
                  {item.key === 'tickets' && dueAlerts.totalCount > 0 && (
                    <span
                      title={`${dueAlerts.totalCount} jadwal follow-up jatuh tempo`}
                      className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] font-bold bg-[var(--warning-soft)] text-[var(--warning)] ${
                        layoutMode === 'compact' ? 'lg:hidden' : ''
                      }`}
                    >
                      {dueAlerts.totalCount}
                    </span>
                  )}
                  {item.key === 'resp' && (
                    <span
                      className={`font-mono-num text-xs font-bold text-[var(--accent)] ${
                        layoutMode === 'compact' ? 'lg:hidden' : ''
                      }`}
                    >
                      {resp.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Desktop Icon Shortcuts (Fokus layout only) */}
          {layoutMode === 'compact' && (
            <div className="hidden lg:flex lg:flex-col lg:items-center lg:gap-1.5 lg:border-t lg:border-[var(--border)] lg:pt-3">
              <button
                type="button"
                title="Upload Excel / CSV"
                onClick={() => uploadInputRef.current?.click()}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)]"
              >
                <Upload className="h-4 w-4 text-[var(--accent)]" />
              </button>
              <button
                type="button"
                title="Google Drive"
                onClick={() => {
                  setDriveOpen(true);
                  if (!needsDriveAuth && getAccessToken()) refreshDriveFiles();
                }}
                className="relative flex h-10 w-10 items-center justify-center rounded-lg text-[var(--text)] hover:bg-[var(--surface-subtle)]"
              >
                <Cloud className="h-4 w-4 text-[var(--accent)]" />
                {hasUnsyncedDriveChanges && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[var(--warning)]" />
                )}
              </button>
              <button
                type="button"
                title="Kelola Data"
                onClick={() => {
                  setAppearanceMenuOpen(false);
                  setDataMenuOpen((o) => !o);
                }}
                className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors ${
                  dataMenuOpen
                    ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                }`}
              >
                <Database className="h-4 w-4" />
              </button>
            </div>
          )}

          {/* Full Data & System Operations (shown in Klasik desktop & all mobile drawers) */}
          <div className={`space-y-1 ${layoutMode === 'compact' ? 'lg:hidden' : ''}`}>
            <div className="px-2.5 pb-1.5 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Kelola Data
            </div>
            {renderDataMenuItems(() => setMobileMenuOpen(false))}
            {(!needsDriveAuth || hasUnsyncedDriveChanges) && (
              <div className="mx-1 mt-1 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] p-2.5 space-y-2">
                <div className="flex items-start justify-between gap-1.5 text-[11px]">
                  <span className="min-w-0 truncate font-medium text-[var(--text)]">
                    {activeDriveFile
                      ? activeDriveFile.name
                      : needsDriveAuth
                        ? 'Perubahan lokal belum di-backup'
                        : 'Belum ada file Drive aktif'}
                  </span>
                  {!hasUnsyncedDriveChanges && activeDriveFile && (
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--success)]" />
                  )}
                </div>
                {lastDriveSyncAt && !hasUnsyncedDriveChanges && (
                  <div className="font-mono-num text-[10px] text-[var(--muted)]">
                    Tersinkron{' '}
                    {lastDriveSyncAt.toLocaleTimeString('id-ID', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                )}
                <button
                  type="button"
                  disabled={isSavingDrive}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleQuickSyncDrive();
                  }}
                  className={`flex w-full items-center justify-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                    hasUnsyncedDriveChanges
                      ? 'bg-[var(--warning)] text-white hover:opacity-90'
                      : 'border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
                  }`}
                >
                  <RefreshCw className={`h-3 w-3 ${isSavingDrive ? 'animate-spin' : ''}`} />
                  {isSavingDrive
                    ? 'Menyinkronkan…'
                    : activeDriveFile
                      ? hasUnsyncedDriveChanges
                        ? 'Sync Perubahan ke Drive'
                        : 'Sync Ulang Drive'
                      : 'Simpan ke Drive'}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Theme, Accent & Layout Footer */}
        <div
          className={`border-t border-[var(--border)] bg-[var(--surface-subtle)] ${
            layoutMode === 'compact' ? 'p-3.5 lg:flex lg:justify-center lg:p-2' : 'p-3.5'
          }`}
        >
          <div className={layoutMode === 'compact' ? 'lg:hidden' : ''}>
            {renderAppearanceControls(() => setMobileMenuOpen(false))}
          </div>
          {layoutMode === 'compact' && (
            <button
              type="button"
              title="Pengaturan Tampilan & Layout"
              onClick={() => {
                setDataMenuOpen(false);
                setAppearanceMenuOpen((o) => !o);
              }}
              className={`hidden h-10 w-10 items-center justify-center rounded-lg transition-colors lg:flex ${
                appearanceMenuOpen
                  ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                  : 'text-[var(--text)] hover:bg-[var(--surface)]'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4 text-[var(--accent)]" />
            </button>
          )}
        </div>

        {/* Compact Rail Floating Popovers */}
        {layoutMode === 'compact' && dataMenuOpen && (
          <div
            ref={dataMenuRef}
            className="anim-popover-left hidden lg:block fixed left-[80px] bottom-16 z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl space-y-1"
          >
            <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Kelola Data
            </div>
            {renderDataMenuItems(() => setDataMenuOpen(false))}
          </div>
        )}
        {layoutMode === 'compact' && appearanceMenuOpen && (
          <div
            ref={appearanceMenuRef}
            className="anim-popover-left hidden lg:block fixed left-[80px] bottom-3 z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 shadow-xl"
          >
            {renderAppearanceControls(() => setAppearanceMenuOpen(false))}
          </div>
        )}
      </aside>

      {/* Main Content Shell */}
      <div key={layoutMode} className="anim-layout-enter flex min-w-0 flex-1 flex-col">
        {layoutMode === 'topnav' ? (
          /* ===== Top Nav Layout Header ===== */
          <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
            {/* Row 1: Brand & Global Actions */}
            <div className="mx-auto flex max-w-[1540px] items-center justify-between gap-3 px-4 py-2 sm:px-6">
              {/* Brand */}
              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 shrink-0 overflow-hidden rounded-xl border border-[var(--border)] bg-white shadow-sm">
                    <img
                      src="/assets/aistudio/Glossy_CSAT_Evaluation_Dashboard_Badge_4b490441.png"
                      alt="Logo CSAT L1 DMS"
                      referrerPolicy="no-referrer"
                      className="h-full w-full scale-[1.03] object-cover"
                    />
                  </div>
                  <div className="leading-tight">
                    <div className="text-sm font-extrabold tracking-tight text-[var(--text)] whitespace-nowrap">
                      CSAT L1 DMS
                    </div>
                    <div className="hidden text-[10px] font-medium text-[var(--muted)] sm:block">
                      Evaluasi &amp; Tindak Lanjut
                    </div>
                  </div>
                </div>
                <span
                  aria-label="Hari, tanggal, dan waktu"
                  className="hidden items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 font-mono-num text-[11px] font-medium text-[var(--muted)] whitespace-nowrap xl:inline-flex"
                >
                  <Clock className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                  <span>{clockText}</span>
                </span>
              </div>

              {/* Right Actions & Popovers */}
              <div className="flex items-center gap-2 shrink-0">
                <div ref={dataMenuRef} className="relative hidden lg:block">
                  <button
                    type="button"
                    onClick={() => {
                      setAppearanceMenuOpen(false);
                      setDataMenuOpen((o) => !o);
                    }}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      dataMenuOpen
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <Database className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>Kelola Data</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </button>
                  {dataMenuOpen && (
                    <div className="anim-popover absolute right-0 top-[calc(100%+8px)] z-50 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl space-y-1">
                      {renderDataMenuItems(() => setDataMenuOpen(false))}
                    </div>
                  )}
                </div>

                <div ref={appearanceMenuRef} className="relative hidden lg:block">
                  <button
                    type="button"
                    onClick={() => {
                      setDataMenuOpen(false);
                      setAppearanceMenuOpen((o) => !o);
                    }}
                    title="Ubah mode, aksen warna, atau layout dashboard"
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      appearanceMenuOpen
                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <span>Tampilan</span>
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  </button>
                  {appearanceMenuOpen && (
                    <div className="anim-popover absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 shadow-xl">
                      {renderAppearanceControls(() => setAppearanceMenuOpen(false))}
                    </div>
                  )}
                </div>

                <span
                  aria-hidden="true"
                  className="hidden h-5 w-px bg-[var(--border)] lg:inline-block"
                />

                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  title="Cari tiket, buka tab, atau jalankan perintah cepat (Ctrl+K)"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text)] whitespace-nowrap shrink-0"
                >
                  <Search className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="hidden xl:inline">Cari Cepat</span>
                  <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--muted)]">
                    Ctrl+K
                  </kbd>
                </button>

                {renderRespNotifButton()}
                {renderCloudCollabButton()}
                {renderQuickSyncButton()}

                <button
                  type="button"
                  onClick={() => {
                    setPreviewIdx(null);
                    setQueue(null);
                    setPresentOpen(true);
                  }}
                  title="Mode Presentasi"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                >
                  <Presentation className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Mode Presentasi</span>
                </button>
              </div>
            </div>

            {/* Row 2: Dedicated Horizontal Navigation Tabs + Slim Dataset Info */}
            <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/80 px-4 sm:px-6">
              <div className="mx-auto flex max-w-[1540px] items-center justify-between gap-3">
                {/* Desktop Tabs (single horizontal line, no scrollbar) */}
                <nav
                  aria-label="Menu utama"
                  className="hidden lg:flex items-center gap-0.5 xl:gap-1 py-1.5 min-w-0 flex-nowrap"
                >
                  {TAB_META.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeTab === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => selectTab(item.key)}
                        className={`topnav-tab-motion relative inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 xl:px-2.5 text-[11.5px] xl:text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isActive
                            ? 'bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-[var(--accent)]/25'
                            : 'text-[var(--muted)] hover:bg-[var(--surface)] hover:text-[var(--text)]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                        {item.key === 'tickets' && dueAlerts.totalCount > 0 && (
                          <span
                            title={`${dueAlerts.totalCount} jadwal follow-up jatuh tempo`}
                            className="rounded px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none bg-[var(--warning-soft)] text-[var(--warning)]"
                          >
                            {dueAlerts.totalCount}
                          </span>
                        )}
                        {item.key === 'resp' && (
                          <span
                            className={`rounded px-1.5 py-0.5 font-mono-num text-[10px] font-bold leading-none ${
                              isActive
                                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                                : 'bg-[var(--surface)] text-[var(--accent)] border border-[var(--border)]'
                            }`}
                          >
                            {resp.length}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </nav>

                {/* Mobile/Tablet Active View Context */}
                <div className="flex min-w-0 items-center gap-2 py-1.5 text-xs lg:hidden">
                  <h1 className="font-bold text-[var(--text)] shrink-0">{activeMeta.label}</h1>
                  <span className="text-[var(--muted)]" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate font-mono-num text-[11px] text-[var(--muted)]">
                    {sourceName} · {rows.length} baris
                  </span>
                </div>

                {/* Right Dataset Status & Quick Upload */}
                <div className="flex items-center gap-2.5 py-1.5 shrink-0 text-xs">
                  <span
                    title={`Sumber data: ${sourceName} · ${rows.length} baris`}
                    className="hidden items-center gap-1.5 font-mono-num text-[11px] text-[var(--muted)] lg:inline-flex"
                  >
                    <span className="hidden max-w-[140px] truncate xl:inline 2xl:max-w-[200px]">
                      {sourceName}
                    </span>
                    <span className="hidden xl:inline" aria-hidden="true">
                      ·
                    </span>
                    <span>{rows.length} baris</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                  >
                    <Upload className="h-3 w-3" />
                    Upload Excel
                  </button>
                </div>
              </div>
            </div>
          </header>
        ) : (
          /* ===== Classic (Klasik) & Compact (Fokus) Header ===== */
          <header
            className={`sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 px-4 backdrop-blur-sm sm:px-6 ${
              layoutMode === 'compact' ? 'py-2' : 'py-3'
            }`}
          >
            <div
              className={`mx-auto flex flex-wrap items-center justify-between gap-3 ${
                layoutMode === 'compact' ? 'max-w-[1540px]' : 'max-w-[1380px]'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Buka menu"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] lg:hidden"
                >
                  <Menu className="h-4 w-4" />
                </button>
                <div className="min-w-0">
                  {layoutMode !== 'compact' && (
                    <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                      <span>Dashboard Evaluasi CSAT L1 DMS</span>
                      <span>/</span>
                      <span className="font-semibold text-[var(--accent)]">{activeMeta.label}</span>
                    </div>
                  )}
                  <h1
                    className={`truncate font-extrabold tracking-tight text-[var(--text)] ${
                      layoutMode === 'compact' ? 'text-base' : 'text-lg'
                    }`}
                  >
                    {activeMeta.label}
                  </h1>
                  <p className="truncate font-mono-num text-[11px] text-[var(--muted)]">
                    Sumber data: {sourceName} • {rows.length} baris
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div
                  aria-label="Hari, tanggal, dan waktu"
                  className="hidden items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 font-mono-num text-xs font-medium text-[var(--text)] md:inline-flex"
                >
                  <Clock className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{clockText}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setCommandPaletteOpen(true)}
                  title="Cari tiket, buka tab, atau jalankan perintah cepat (Ctrl+K)"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs font-medium text-[var(--muted)] transition-colors hover:border-[var(--accent)] hover:text-[var(--text)] whitespace-nowrap shrink-0"
                >
                  <Search className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="hidden lg:inline">Cari Cepat</span>
                  <kbd className="rounded border border-[var(--border)] bg-[var(--surface)] px-1.5 py-0.5 font-mono-num text-[10px] font-semibold text-[var(--muted)]">
                    Ctrl+K
                  </kbd>
                </button>

                {renderRespNotifButton()}
                {renderCloudCollabButton()}
                {renderQuickSyncButton()}

                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)] whitespace-nowrap shrink-0"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>Upload Excel</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setPreviewIdx(null);
                    setQueue(null);
                    setPresentOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-2 text-xs font-semibold text-[var(--accent-fg)] transition-colors hover:bg-[var(--accent-hover)] whitespace-nowrap shrink-0"
                >
                  <Presentation className="h-3.5 w-3.5" />
                  <span>Mode Presentasi</span>
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Viewport Content */}
        <main className={`flex-1 px-4 sm:px-6 ${layoutMode === 'compact' ? 'py-3' : 'py-5'}`}>
          <div
            className={`mx-auto ${
              layoutMode === 'sidebar'
                ? 'max-w-[1380px] space-y-5'
                : layoutMode === 'compact'
                  ? 'max-w-[1540px] space-y-3'
                  : 'max-w-[1540px] space-y-5'
            }`}
          >
            <BannerShowcase
              banners={banners}
              githubConfig={githubBannerConfig}
              isSyncingGitHub={isSyncingGitHub}
              compact={layoutMode === 'compact'}
              onAddBannerClick={() => bannerInputRef.current?.click()}
              onOpenGitHubModal={() => {
                setGithubBannerError(null);
                setGithubBannerOpen(true);
              }}
              onRefreshGitHub={() => handleSyncGitHubFolder(githubBannerConfig.folderUrl)}
              onDeleteLocalBanner={handleDeleteBanner}
              onDeleteGitHubBanner={(idx) => handleDeleteGitHubBanner(idx, true)}
            />

            <div key={activeTab} className="anim-tab-enter">
              {activeTab === 'tickets' && (
              <TicketsTab
                rows={rows}
                filteredAndSorted={filteredTicketItems}
                searchInput={ticketSearch}
                selectedRatings={ticketRatings}
                selectedStatuses={ticketStatuses}
                selectedAgents={ticketAgents}
                selectedPic={ticketPic}
                dateFrom={ticketDateFrom}
                dateTo={ticketDateTo}
                sortKey={ticketSortKey}
                sortDir={ticketSortDir}
                statuses={statuses}
                sent={sent}
                notes={notes}
                via={via}
                phones={phones}
                names={names}
                clientContacts={clientContacts}
                assignees={assignees}
                currentActorName={currentActorName}
                teamMemberNames={teamMemberNames}
                escalations={escalations}
                optOuts={optOuts}
                rootCauses={rootCauses}
                followUpDue={followUpDue}
                dueAlerts={dueAlerts}
                dueBannerDismissed={dueBannerDismissed}
                history={history}
                resp={resp}
                respMap={respMap}
                truncateCase={truncateCase}
                maxCaseLen={maxCaseLen}
                fuDaysThreshold={fuDaysThreshold}
                slaHoursThreshold={slaHoursThreshold}
                slaRating1Hours={slaRating1Hours}
                slaWorkingHoursOnly={slaWorkingHoursOnly}
                slaHolidays={slaHolidays}
                pageSize={pageSize}
                onChangeSearch={setTicketSearch}
                onChangeRatings={setTicketRatings}
                onChangeStatuses={setTicketStatuses}
                onChangeAgents={setTicketAgents}
                onChangePicFilter={setTicketPic}
                onChangeDateFrom={setTicketDateFrom}
                onChangeDateTo={setTicketDateTo}
                onClearAllFilters={handleClearTicketFilters}
                onChangeSort={(k, dir) => {
                  setTicketSortKey(k);
                  setTicketSortDir(dir);
                }}
                onChangeTruncate={setTruncateCase}
                onChangeMaxCaseLen={setMaxCaseLen}
                onChangeFuDays={(v) => {
                  setFuDaysThreshold(v);
                  try {
                    localStorage.setItem(STORAGE_KEYS.FU_DAYS, String(v));
                  } catch {
                    // ignore
                  }
                  if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
                    syncWorkspaceSettings(activeWorkspaceId, cloudUser, { fuDaysThreshold: v }).catch(
                      (err) => markCloudQuotaHit(err)
                    );
                  }
                }}
                onChangeSlaHours={(v) => {
                  setSlaHoursThreshold(v);
                  try {
                    localStorage.setItem(STORAGE_KEYS.SLA_HOURS, String(v));
                  } catch {
                    // ignore
                  }
                  if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
                    syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
                      slaHoursThreshold: v,
                    }).catch((err) => markCloudQuotaHit(err));
                  }
                }}
                onChangeSlaRating1Hours={(v) => {
                  setSlaRating1Hours(v);
                  try {
                    localStorage.setItem(STORAGE_KEYS.SLA_R1_HOURS, String(v));
                  } catch {
                    // ignore
                  }
                  if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
                    syncWorkspaceSettings(activeWorkspaceId, cloudUser, {
                      slaRating1Hours: v,
                    }).catch((err) => markCloudQuotaHit(err));
                  }
                }}
                onChangeSlaWorkingHoursOnly={handleChangeSlaWorkingHoursOnly}
                onChangePageSize={(v) => {
                  setPageSize(v);
                  try {
                    localStorage.setItem(STORAGE_KEYS.PAGE_SIZE, String(v));
                  } catch {
                    // ignore
                  }
                }}
                onChangeLocalActorName={handleChangeLocalActorName}
                onChangeStatus={handleStatusChange}
                onChangeNote={handleNoteChange}
                onCommitNoteHistory={handleCommitNoteHistory}
                onChangeFollowUpDue={handleChangeFollowUpDue}
                onFocusAgentTasks={handleFocusAgentTasks}
                onFocusPicTasks={handleFocusPicTasks}
                onBulkChangeStatus={handleBulkStatusChange}
                onBulkAddNote={handleBulkAddNote}
                onBulkSetRootCause={handleBulkSetRootCause}
                onBulkSetFollowUpDue={handleBulkSetFollowUpDue}
                onAssignTickets={handleAssignTickets}
                onOpenEscalation={setEscalationRow}
                onToggleOptOut={handleToggleOptOut}
                onOpenRootCause={setRootCauseTarget}
                onOpenHistory={setHistoryRow}
                onCallDistributor={handleCallDistributor}
                onSendWA={(i) =>
                  openWA(
                    i,
                    buildMessage(
                      rows[i],
                      template,
                      tplR,
                      names,
                      truncateCase,
                      maxCaseLen,
                      undefined,
                      formUrl,
                      clientContacts
                    ),
                    undefined,
                    'initial'
                  )
                }
                onSendReminderWA={(i) =>
                  openWA(
                    i,
                    buildReminderMessage(
                      rows[i],
                      tplReminder,
                      names,
                      truncateCase,
                      maxCaseLen,
                      sent,
                      statuses,
                      formUrl,
                      clientContacts
                    ),
                    undefined,
                    'reminder'
                  )
                }
                onSendFollowupWA={(i) =>
                  openWA(
                    i,
                    buildFollowupMessage(
                      rows[i],
                      tplFollowup,
                      names,
                      truncateCase,
                      maxCaseLen,
                      sent,
                      statuses,
                      formUrl,
                      clientContacts
                    ),
                    undefined,
                    'followup'
                  )
                }
                onOpenPreview={(i) => {
                  const row = rows[i];
                  setQueue(null);
                  setPreviewMode(
                    row && needFu(row, statuses, sent, fuDaysThreshold, optOuts)
                      ? 'followup'
                      : 'initial'
                  );
                  setPreviewIdx(i);
                }}
                onSendEmail={openEmail}
                onStartQueue={(indices) => handleStartQueue(indices, 'initial')}
                onStartFollowupQueue={(indices) => handleStartQueue(indices, 'followup')}
                onOpenRespDetail={setDetailResp}
                onOpenFormModal={setFormEmbedRow}
                onOpenRepeatCase={(clientCode, clientName, tickets) =>
                  setRepeatCaseData({ clientCode, clientName, tickets })
                }
                onOpenDailyDigest={() => setDailyDigestOpen(true)}
                onExportAuditLog={handleExportAuditLog}
                onOpenAutoDistribute={() => setAutoDistributeOpen(true)}
                onOpenDistributorHealth={() => setDistributorHealthOpen(true)}
                onOpenSlaHolidays={() => setSlaHolidaysOpen(true)}
                onOpenFollowUpAgenda={() => setFollowUpAgendaOpen(true)}
                onDismissDueBanner={() => setDueBannerDismissed(true)}
                browserNotifEnabled={browserNotifEnabled}
                onToggleBrowserNotif={handleToggleBrowserNotif}
                onOpenEscalationMonitor={() => setEscalationMonitorOpen(true)}
                onAutoTagRootCauses={handleAutoTagRootCauses}
                onExportScorecard={handleExportScorecard}
                savedViews={savedViews}
                onSaveFilterView={handleSaveFilterView}
                onDeleteFilterView={handleDeleteFilterView}
                onApplyFilterView={handleApplyFilterView}
              />
            )}

            {activeTab === 'chart' && (
              <ChartsTab
                rows={rows}
                sourceName={sourceName}
                resp={resp}
                respMap={respMap}
                statuses={statuses}
                sent={sent}
                via={via}
                notes={notes}
                history={history}
                optOuts={optOuts}
                rootCauses={rootCauses}
                slaHoursThreshold={slaHoursThreshold}
                slaRating1Hours={slaRating1Hours}
                slaWorkingHoursOnly={slaWorkingHoursOnly}
                slaHolidays={slaHolidays}
                target={target}
                onChangeTarget={(t) => {
                  setTarget(t);
                  try {
                    localStorage.setItem(STORAGE_KEYS.TARGET, String(t));
                  } catch {
                    // ignore
                  }
                  if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
                    syncWorkspaceSettings(activeWorkspaceId, cloudUser, { target: t }).catch(
                      (err) => markCloudQuotaHit(err)
                    );
                  }
                }}
                preset={chartPreset}
                fromStr={chartFrom}
                toStr={chartTo}
                period={chartPeriod}
                onChangePreset={setChartPreset}
                onChangeFrom={setChartFrom}
                onChangeTo={setChartTo}
                periodSnapshots={periodSnapshots}
                onSavePeriodSnapshot={handleSavePeriodSnapshot}
                onDeletePeriodSnapshot={handleDeletePeriodSnapshot}
                onNotify={notify}
              />
            )}

            {activeTab === 'resp' && (
              <ResponsesTab
                rows={rows}
                resp={resp}
                respCols={respCols}
                respMap={respMap}
                respUrl={respUrl}
                respStatusMsg={respStatusMsg}
                isLoadingSheet={isLoadingSheet}
                respPollSec={respPollSec}
                lastSheetSyncAt={lastSheetSyncAt}
                autoMarkResponded={autoMarkResponded}
                onChangeRespPollSec={handleChangeRespPollSec}
                onToggleAutoMarkResponded={handleToggleAutoMarkResponded}
                onChangeRespUrl={(u) => {
                  setRespUrl(u);
                  if (cloudUser && activeWorkspaceId && !cloudQuotaPaused && !isCloudWriteQuotaPausedToday()) {
                    syncWorkspaceSettings(activeWorkspaceId, cloudUser, { respUrl: u }).catch(
                      (err) => markCloudQuotaHit(err)
                    );
                  }
                }}
                onLoadSheet={(u) => loadFromSheet(u, { manual: true })}
                onUploadRespFile={handleUploadRespFile}
                onExportResp={handleExportResp}
                onOpenDetail={setDetailResp}
              />
            )}

            {activeTab === 'tpl' && (
              <TemplateTab
                rows={rows}
                names={names}
                clientContacts={clientContacts}
                statuses={statuses}
                sent={sent}
                template={template}
                tplR={tplR}
                tplFollowup={tplFollowup}
                tplReminder={tplReminder}
                tplEmail={tplEmail}
                quickSnippets={quickSnippets}
                formUrl={formUrl}
                truncateCase={truncateCase}
                maxCaseLen={maxCaseLen}
                onSaveTemplate={handleSaveTemplate}
                onSaveQuickSnippets={handleSaveQuickSnippets}
                onSaveFormUrl={handleSaveFormUrl}
                onNotify={notify}
              />
            )}

            {activeTab === 'phone' && (
              <PhonesTab
                rows={filteredTicketItems.map((x) => x.r)}
                totalRowCount={rows.length}
                activeFilterLabels={activeTicketFilterLabels}
                phones={phones}
                names={names}
                clientContacts={clientContacts}
                onClearTicketFilters={handleClearTicketFilters}
                onSaveRow={handleSavePhoneAndName}
                onBatchSaveContacts={handleBatchSaveContacts}
                onResetRow={handleResetPhoneRow}
                onDeleteMasterContact={handleDeleteMasterContact}
                onResetAllMasterContacts={handleResetAllMasterContacts}
                onResetAll={() =>
                  setConfirmState({
                    title: 'Kembalikan Semua Data Asli',
                    message:
                      'Kembalikan semua nama requestor dan nomor penerima WA ke data asli dari file?',
                    confirmLabel: 'Kembalikan Semua',
                    destructive: true,
                    onConfirm: () => {
                      const affected = [...new Set([...Object.keys(phones), ...Object.keys(names)])];
                      setPhones({});
                      setNames({});
                      try {
                        localStorage.removeItem(STORAGE_KEYS.PHONE);
                        localStorage.removeItem(STORAGE_KEYS.NAME);
                      } catch {
                        // ignore
                      }
                      if (affected.length > 0) {
                        pushTicketsToCloud(
                          affected.map((k) =>
                            buildTicketSyncPayload(k, { phoneOverride: '', nameOverride: '' })
                          )
                        );
                      }
                      notify('Semua nama dan nomor dikembalikan ke data asli', 'success');
                    },
                  })
                }
              />
            )}

              {activeTab === 'guide' && <GuideTab />}

              {activeTab === 'updates' && <UpdateLogTab />}
            </div>
          </div>
        </main>

        <footer className="border-t border-[var(--border)] bg-[var(--surface)] px-6 py-4 text-center text-xs text-[var(--muted)] print:hidden">
          &copy; {new Date().getFullYear()} Dashboard Evaluasi CSAT L1 DMS. Hak cipta dilindungi.
          Data bersifat rahasia, gunakan hanya untuk keperluan internal.
        </footer>
      </div>

      {/* Modals & Overlays */}
      <PreviewQueueModal
        row={previewRow}
        queueInfo={queue ? { pos: queue.pos, total: queue.list.length } : null}
        mode={queue ? queue.mode : previewMode}
        initialText={
          previewRow
            ? (queue ? queue.mode : previewMode) === 'reminder'
              ? buildReminderMessage(
                  previewRow,
                  tplReminder,
                  names,
                  truncateCase,
                  maxCaseLen,
                  sent,
                  statuses,
                  formUrl,
                  clientContacts
                )
              : (queue ? queue.mode : previewMode) === 'followup'
                ? buildFollowupMessage(
                    previewRow,
                    tplFollowup,
                    names,
                    truncateCase,
                    maxCaseLen,
                    sent,
                    statuses,
                    formUrl,
                    clientContacts
                  )
                : buildMessage(
                    previewRow,
                    template,
                    tplR,
                    names,
                    truncateCase,
                    maxCaseLen,
                    undefined,
                    formUrl,
                    clientContacts
                  )
            : ''
        }
        initialPhone={previewRow ? phoneOf(previewRow, phones, clientContacts) : ''}
        quickSnippets={quickSnippets}
        onClose={() => {
          setPreviewIdx(null);
          setQueue(null);
        }}
        onSavePhone={handleSetPhone}
        onResetTemplate={(r) =>
          (queue ? queue.mode : previewMode) === 'reminder'
            ? buildReminderMessage(
                r,
                tplReminder,
                names,
                truncateCase,
                maxCaseLen,
                sent,
                statuses,
                formUrl,
                clientContacts
              )
            : (queue ? queue.mode : previewMode) === 'followup'
              ? buildFollowupMessage(
                  r,
                  tplFollowup,
                  names,
                  truncateCase,
                  maxCaseLen,
                  sent,
                  statuses,
                  formUrl,
                  clientContacts
                )
              : buildMessage(
                  r,
                  template,
                  tplR,
                  names,
                  truncateCase,
                  maxCaseLen,
                  undefined,
                  formUrl,
                  clientContacts
                )
        }
        onFormatSnippet={(r, tpl) =>
          fillTemplate(tpl, r, names, truncateCase, maxCaseLen, {
            formUrl,
            clientContacts,
          })
        }
        onSendWA={(txt, ph) => {
          if (previewIdx === null || !previewRow) return;
          if (!handleSetPhone(previewRow, ph)) return;
          openWA(previewIdx, txt, ph, queue ? queue.mode : previewMode);
          if (queue) {
            advanceQueue();
          } else {
            setPreviewIdx(null);
          }
        }}
        onSkip={advanceQueue}
        onNotify={notify}
      />

      <TicketHistoryModal
        row={historyRow}
        entries={historyRow ? history[historyRow['Ticket No']] || [] : []}
        statuses={statuses}
        sent={sent}
        via={via}
        notes={notes}
        names={names}
        clientContacts={clientContacts}
        slaHoursThreshold={slaHoursThreshold}
        slaRating1Hours={slaRating1Hours}
        slaWorkingHoursOnly={slaWorkingHoursOnly}
        slaHolidays={slaHolidays}
        onClose={() => setHistoryRow(null)}
      />

      <FormResponseNotificationModal
        open={respNotifOpen}
        items={resp}
        unseenKeys={unseenRespSet}
        rows={rows}
        respMap={respMap}
        statuses={statuses}
        sent={sent}
        autoMarkResponded={autoMarkResponded}
        onToggleAutoMark={handleToggleAutoMarkResponded}
        onMarkSeenAndClose={markAllCurrentRespSeen}
        onRemindLater={() => setRespNotifOpen(false)}
        onGoToRespTab={() => {
          markAllCurrentRespSeen();
          selectTab('resp');
        }}
        onOpenDetail={setDetailResp}
        onMarkTicketsStatus={(tickets, newStatus) => {
          handleBulkStatusChange(tickets, newStatus);
        }}
      />

      <CallResultModal
        row={callResultTarget?.row || null}
        phone={callResultTarget?.phone || ''}
        reqName={callResultTarget ? nameOf(callResultTarget.row, names, clientContacts) : ''}
        currentStatus={
          callResultTarget ? statusOf(callResultTarget.row, statuses, sent) : 'Belum'
        }
        currentNote={
          callResultTarget ? notes[callResultTarget.row['Ticket No']] || '' : ''
        }
        currentFollowUpDue={
          callResultTarget ? followUpDue[callResultTarget.row['Ticket No']] || '' : ''
        }
        onClose={() => {
          if (callResultTarget) {
            const k = callResultTarget.row['Ticket No'];
            const reqName = nameOf(callResultTarget.row, names, clientContacts);
            const entry = buildActivityEntry(
              'phone_call',
              `Panggilan telepon dimulai ke +${callResultTarget.phone} (Ka ${reqName})`
            );
            const nextHist = [entry, ...(history[k] || [])].slice(0, 50);
            appendHistoryBatch([
              { ticketNo: k, type: 'phone_call', detail: entry.detail, entry },
            ]);
            pushTicketsToCloud([buildTicketSyncPayload(k, { history: nextHist })]);
          }
          setCallResultTarget(null);
        }}
        onSaveResult={handleSaveCallResult}
      />

      <FormEmbedModal
        row={formEmbedRow}
        formUrl={formUrl}
        hasResponded={
          formEmbedRow ? findMatches(formEmbedRow, resp, respMap, rows).length > 0 : false
        }
        isLoadingSheet={isLoadingSheet}
        onRefreshResponses={() => loadFromSheet(respUrl, { manual: true })}
        onNotify={notify}
        onClose={() => setFormEmbedRow(null)}
      />

      <RepeatCaseModal
        data={repeatCaseData}
        statuses={statuses}
        sent={sent}
        notes={notes}
        names={names}
        clientContacts={clientContacts}
        resp={resp}
        respMap={respMap}
        slaHoursThreshold={slaHoursThreshold}
        slaRating1Hours={slaRating1Hours}
        slaWorkingHoursOnly={slaWorkingHoursOnly}
        slaHolidays={slaHolidays}
        onFilterClient={(code) => {
          setTicketSearch(code);
          setDebouncedTicketSearch(code.toLowerCase());
        }}
        onOpenHistory={setHistoryRow}
        onOpenRespDetail={setDetailResp}
        onClose={() => setRepeatCaseData(null)}
      />

      <DailyDigestModal
        open={dailyDigestOpen}
        buildDigest={(mode) =>
          mode === 'weekly'
            ? buildWeeklyDigestText({
                rows,
                sourceName,
                statuses,
                sent,
                resp,
                respMap,
                target,
                fuDaysThreshold,
                slaHoursThreshold,
                slaRating1Hours,
                slaWorkingHoursOnly,
                slaHolidays,
                followUpDue,
                escalations,
                optOuts,
                rootCauses,
              })
            : buildDailyDigestText({
                rows,
                sourceName,
                statuses,
                sent,
                resp,
                respMap,
                target,
                fuDaysThreshold,
                slaHoursThreshold,
                slaRating1Hours,
                slaWorkingHoursOnly,
                slaHolidays,
                followUpDue,
                escalations,
                optOuts,
              })
        }
        onNotify={notify}
        onClose={() => setDailyDigestOpen(false)}
      />

      <EscalationModal
        row={escalationRow}
        existing={escalationRow ? escalations[escalationRow['Ticket No']] || null : null}
        note={escalationRow ? notes[escalationRow['Ticket No']] || '' : ''}
        reqName={escalationRow ? nameOf(escalationRow, names, clientContacts) : ''}
        reqPhone={escalationRow ? phoneOf(escalationRow, phones, clientContacts) : ''}
        onSave={(payload) => {
          if (escalationRow) handleSaveEscalation(escalationRow, payload);
        }}
        onRemove={
          escalationRow && escalations[escalationRow['Ticket No']]
            ? () => handleRemoveEscalation(escalationRow)
            : undefined
        }
        onNotify={notify}
        onClose={() => setEscalationRow(null)}
      />

      <EscalationMonitorModal
        open={escalationMonitorOpen}
        rows={rows}
        statuses={statuses}
        sent={sent}
        escalations={escalations}
        names={names}
        clientContacts={clientContacts}
        assignees={assignees}
        onToggleResolve={handleToggleEscalationResolved}
        onEditEscalation={(row) => setEscalationRow(row)}
        onNotify={notify}
        onClose={() => setEscalationMonitorOpen(false)}
      />

      <UploadMergeModal
        analysis={pendingUploadMerge}
        currentCount={rows.length}
        onConfirmMerge={handleConfirmUploadMerge}
        onConfirmReplace={handleConfirmUploadReplace}
        onClose={() => setPendingUploadMerge(null)}
      />

      <ResponseDetailModal
        item={detailResp}
        respCols={respCols}
        respMap={respMap}
        onClose={() => setDetailResp(null)}
      />

      <StorageModal
        open={storageOpen}
        bannerCount={banners.length}
        onClose={() => setStorageOpen(false)}
        onClearBanners={handleClearAllBanners}
      />

      <PresentationModal
        open={presentOpen}
        rows={rows}
        sourceName={sourceName}
        period={chartPeriod}
        target={target}
        statuses={statuses}
        sent={sent}
        onClose={() => setPresentOpen(false)}
      />

      <GoogleDriveModal
        open={driveOpen}
        user={googleUser}
        needsAuth={needsDriveAuth}
        isLoggingIn={isLoggingInDrive}
        driveFiles={driveFiles}
        isLoadingFiles={isLoadingDrive}
        isSaving={isSavingDrive}
        sourceName={sourceName}
        rowCount={rows.length}
        activeDriveFileId={activeDriveFileId}
        driveError={driveError}
        sharingFile={sharingFile}
        sharePermissions={sharePermissions}
        isLoadingPermissions={isLoadingPermissions}
        onClose={() => setDriveOpen(false)}
        onSignIn={handleDriveSignIn}
        onSwitchAccount={handleSwitchDriveAccount}
        onSignOut={handleDriveSignOut}
        onRefreshFiles={() => refreshDriveFiles()}
        onSaveNewFile={(fileName, includeWs) => handleSaveNewDriveFile(fileName, includeWs)}
        onUpdateFile={handleUpdateDriveFile}
        onLoadFile={handleLoadDriveFile}
        onDeleteFile={handleDeleteDriveFile}
        onOpenShare={handleOpenShare}
        onCloseShare={() => {
          setSharingFile(null);
          setSharePermissions([]);
        }}
        onShareEmail={handleShareEmail}
        onEnablePublicLink={handleEnablePublicLink}
        onRevokePermission={handleRevokePermission}
        onCopyLink={handleCopyShareLink}
      />

      <GitHubBannerModal
        open={githubBannerOpen}
        config={githubBannerConfig}
        isSyncing={isSyncingGitHub}
        error={githubBannerError}
        onClose={() => setGithubBannerOpen(false)}
        onSyncFolder={(url, tok) => handleSyncGitHubFolder(url, tok, false)}
        onAddManualUrls={handleAddGitHubManualUrls}
        onImportPrivateUrls={handleImportPrivateGitHubUrls}
        onToggleIncludeDefault={handleToggleGitHubIncludeDefault}
        onRemoveUrl={(idx) => handleDeleteGitHubBanner(idx, false)}
        onClearGitHub={handleClearGitHubBanners}
      />

      <TeamCollabModal
        open={cloudCollabOpen}
        user={cloudUser}
        isSigningIn={isSigningInCloud}
        isBusy={isBusyCloud}
        cloudError={cloudError}
        quotaPaused={cloudQuotaPaused}
        activeWorkspace={activeWorkspaceMeta}
        members={workspaceMembers}
        bookmarks={workspaceBookmarks}
        localSourceName={sourceName}
        localRowCount={rows.length}
        onClose={() => setCloudCollabOpen(false)}
        onRetryCloudSync={handleRetryCloudSync}
        onSignIn={handleCloudSignIn}
        onSignOut={handleCloudSignOut}
        onCreateWorkspace={handleCreateCloudWorkspace}
        onJoinWorkspace={handleJoinCloudWorkspace}
        onSelectWorkspace={handleSelectCloudWorkspace}
        onDisconnectWorkspace={handleDisconnectCloudWorkspace}
        onLeaveWorkspace={handleLeaveCloudWorkspace}
        onPushLocalDataset={handlePushLocalDatasetToCloud}
        onPushLocalWorkspaceState={handlePushLocalStateToCloud}
        onUpdateWorkspaceInfo={handleUpdateCloudWorkspaceInfo}
        onChangeMemberRole={handleChangeCloudMemberRole}
        onRemoveMember={handleRemoveCloudMember}
        onNotify={notify}
      />

      <AutoDistributeModal
        open={autoDistributeOpen}
        rows={rows}
        statuses={statuses}
        sent={sent}
        assignees={assignees}
        optOuts={optOuts}
        currentActorName={currentActorName}
        teamMemberNames={teamMemberNames}
        slaHoursThreshold={slaHoursThreshold}
        slaRating1Hours={slaRating1Hours}
        slaWorkingHoursOnly={slaWorkingHoursOnly}
        slaHolidays={slaHolidays}
        onConfirmDistribute={handleAutoDistributePic}
        onClose={() => setAutoDistributeOpen(false)}
      />

      <DistributorHealthModal
        open={distributorHealthOpen}
        rows={rows}
        statuses={statuses}
        sent={sent}
        escalations={escalations}
        optOuts={optOuts}
        resp={resp}
        respMap={respMap}
        slaHoursThreshold={slaHoursThreshold}
        slaRating1Hours={slaRating1Hours}
        slaWorkingHoursOnly={slaWorkingHoursOnly}
        slaHolidays={slaHolidays}
        onFilterClient={(code) => {
          setTicketSearch(code);
          setDebouncedTicketSearch(code.toLowerCase());
        }}
        onOpenRepeatCase={(clientCode, clientName, tickets) =>
          setRepeatCaseData({ clientCode, clientName, tickets })
        }
        onClose={() => setDistributorHealthOpen(false)}
      />

      <SlaHolidaysModal
        open={slaHolidaysOpen}
        slaHoursThreshold={slaHoursThreshold}
        slaRating1Hours={slaRating1Hours}
        fuDaysThreshold={fuDaysThreshold}
        slaWorkingHoursOnly={slaWorkingHoursOnly}
        slaHolidays={slaHolidays}
        onSave={handleSaveSlaConfig}
        onClose={() => setSlaHolidaysOpen(false)}
      />

      <FollowUpAgendaModal
        open={followUpAgendaOpen}
        rows={rows}
        statuses={statuses}
        sent={sent}
        followUpDue={followUpDue}
        optOuts={optOuts}
        names={names}
        phones={phones}
        clientContacts={clientContacts}
        assignees={assignees}
        currentActorName={currentActorName}
        onCallRow={(r) => {
          const idx = rows.findIndex((x) => x['Ticket No'] === r['Ticket No']);
          if (idx >= 0) handleCallDistributor(idx);
        }}
        onSendReminderWaRow={(r) => {
          const idx = rows.findIndex((x) => x['Ticket No'] === r['Ticket No']);
          if (idx >= 0) {
            openWA(
              idx,
              buildReminderMessage(
                r,
                tplReminder,
                names,
                truncateCase,
                maxCaseLen,
                sent,
                statuses,
                formUrl,
                clientContacts
              ),
              undefined,
              'reminder'
            );
          }
        }}
        onReschedule={handleRescheduleFromAgenda}
        onMarkDone={(r) => handleStatusChange(r, 'Selesai')}
        onClose={() => setFollowUpAgendaOpen(false)}
      />

      <RootCauseModal
        row={rootCauseTarget}
        existing={rootCauseTarget ? rootCauses[rootCauseTarget['Ticket No']] || null : null}
        onSave={(payload) => {
          if (rootCauseTarget) handleSaveRootCause(rootCauseTarget, payload);
        }}
        onRemove={
          rootCauseTarget && rootCauses[rootCauseTarget['Ticket No']]
            ? () => handleRemoveRootCause(rootCauseTarget)
            : undefined
        }
        onClose={() => setRootCauseTarget(null)}
      />

      <CommandPaletteModal
        open={commandPaletteOpen}
        rows={rows}
        statuses={statuses}
        sent={sent}
        names={names}
        clientContacts={clientContacts}
        actions={commandPaletteActions}
        onSelectTicket={(ticketNo) => {
          selectTab('tickets');
          handleClearTicketFilters();
          setTicketSearch(ticketNo);
          setDebouncedTicketSearch(ticketNo.toLowerCase());
        }}
        onClose={() => setCommandPaletteOpen(false)}
      />

      <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
      <ToastBar toasts={toasts} />
    </div>
  );
}
