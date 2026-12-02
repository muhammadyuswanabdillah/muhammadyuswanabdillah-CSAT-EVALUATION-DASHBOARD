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
} from 'lucide-react';
import {
  ACCENT_OPTIONS,
  DEFAULT_DATA,
  DEFAULT_EMAIL_BODY,
  DEFAULT_EMAIL_SUBJECT,
  DEFAULT_FOLLOWUP_TEMPLATE,
  DEFAULT_SOURCE,
  DEFAULT_TEMPLATE,
  GROUP_LABELS,
  LAYOUT_OPTIONS,
  MAX_BANNER,
  RESP_DEFAULT_URL,
  STORAGE_KEYS,
} from './data/defaults';
import type {
  AccentKey,
  BulkNoteMode,
  ConfirmState,
  EmailTemplateSettings,
  FormResponse,
  LayoutMode,
  PeriodPreset,
  RespColMap,
  SortKey,
  TabKey,
  TemplateGroup,
  TemplateRatings,
  ThemeMode,
  ThemeSettings,
  TicketActivityEntry,
  TicketActivityType,
  TicketRow,
  TicketStatus,
  ToastMessage,
} from './types/csat';
import {
  applyBackup,
  buildEmailParts,
  buildFollowupMessage,
  buildMessage,
  canEmail,
  describeActiveTicketFilters,
  detectCols,
  detectDateOrder,
  emailsOf,
  filterAndSortTickets,
  findMatches,
  fromIso,
  gVal,
  gvizJsonp,
  makeBackup,
  nameOf,
  needFu,
  niceName,
  normPhone,
  openExternalLink,
  parseCSV,
  parseRespDate,
  phoneOf,
  readJSON,
  sheetRef,
  shrinkImage,
  statusOf,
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
import {
  ConfirmDialog,
  PresentationModal,
  PreviewQueueModal,
  ResponseDetailModal,
  StorageModal,
  TicketHistoryModal,
  ToastBar,
} from './components/Modals';
import { GoogleDriveModal } from './components/GoogleDriveModal';
import { GitHubBannerModal } from './components/GitHubBannerModal';
import {
  DEFAULT_GITHUB_BANNER_CONFIG,
  fetchGitHubFolderImages,
  importGitHubImagesWithToken,
  normalizeGitHubImageUrl,
  type GitHubBannerConfig,
} from './utils/githubBanners';
import {
  getAccessToken,
  googleSignIn,
  initAuth,
  logout,
} from './utils/googleAuth';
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

  const filteredTicketItems = useMemo(
    () =>
      filterAndSortTickets({
        rows,
        search: debouncedTicketSearch,
        selectedRatings: ticketRatings,
        selectedStatuses: ticketStatuses,
        selectedAgents: ticketAgents,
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
      }),
    [
      rows,
      debouncedTicketSearch,
      ticketRatings,
      ticketStatuses,
      ticketAgents,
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
    ]
  );

  const activeTicketFilterLabels = useMemo(
    () =>
      describeActiveTicketFilters(
        debouncedTicketSearch,
        ticketRatings,
        ticketStatuses,
        ticketAgents,
        ticketDateFrom,
        ticketDateTo
      ),
    [
      debouncedTicketSearch,
      ticketRatings,
      ticketStatuses,
      ticketAgents,
      ticketDateFrom,
      ticketDateTo,
    ]
  );

  const handleClearTicketFilters = useCallback(() => {
    setTicketSearch('');
    setDebouncedTicketSearch('');
    setTicketRatings([]);
    setTicketStatuses([]);
    setTicketAgents([]);
    setTicketDateFrom('');
    setTicketDateTo('');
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

  // Responses Form state
  const [respUrl, setRespUrl] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.RESP_URL) || RESP_DEFAULT_URL;
    } catch {
      return RESP_DEFAULT_URL;
    }
  });
  const [resp, setResp] = useState<FormResponse[]>([]);
  const [respCols, setRespCols] = useState<string[]>([]);
  const [respMap, setRespMap] = useState<RespColMap>(EMPTY_RESP_MAP);
  const [respStatusMsg, setRespStatusMsg] = useState('');
  const [isLoadingSheet, setIsLoadingSheet] = useState(false);

  // Modals & Toasts
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  const [previewMode, setPreviewMode] = useState<'initial' | 'followup'>('initial');
  const [queue, setQueue] = useState<{
    list: number[];
    pos: number;
    mode: 'initial' | 'followup';
  } | null>(null);
  const [detailResp, setDetailResp] = useState<FormResponse | null>(null);
  const [historyRow, setHistoryRow] = useState<TicketRow | null>(null);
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
      if (detailResp) setDetailResp(null);
      if (historyRow) setHistoryRow(null);
      if (storageOpen) setStorageOpen(false);
      if (driveOpen) setDriveOpen(false);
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
    historyRow,
    storageOpen,
    driveOpen,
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

  /* ===== Google Auth Listener ===== */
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
              template,
              tplR,
              tplFollowup,
              tplEmail,
              theme,
              respUrl,
              target,
              slaHours: slaHoursThreshold,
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
      template,
      tplR,
      tplFollowup,
      tplEmail,
      theme,
      respUrl,
      target,
      slaHoursThreshold,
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
        template,
        tplR,
        tplFollowup,
        tplEmail,
        target,
        respUrl,
        slaHoursThreshold,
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
      template,
      tplR,
      tplFollowup,
      tplEmail,
      target,
      respUrl,
      slaHoursThreshold,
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
            if (w.template) setTemplate(w.template);
            if (w.tplR) setTplR(w.tplR);
            if (typeof w.tplFollowup === 'string' && w.tplFollowup.trim()) {
              setTplFollowup(w.tplFollowup);
            }
            if (w.tplEmail && typeof w.tplEmail === 'object') {
              setTplEmail({
                subject: w.tplEmail.subject || DEFAULT_EMAIL_SUBJECT,
                body: w.tplEmail.body || DEFAULT_EMAIL_BODY,
              });
            }
            if (w.theme) setTheme(w.theme);
            if (w.respUrl) setRespUrl(w.respUrl);
            if (typeof w.target === 'number') setTarget(w.target);
            if (typeof w.slaHours === 'number' && w.slaHours >= 1) {
              setSlaHoursThreshold(w.slaHours);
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
            if (w.history && typeof w.history === 'object') {
              writeJSON(STORAGE_KEYS.HISTORY, w.history);
            }
            try {
              if (w.template) localStorage.setItem(STORAGE_KEYS.TPL, w.template);
              localStorage.setItem(STORAGE_KEYS.TPL_R, JSON.stringify(w.tplR || {}));
              if (typeof w.tplFollowup === 'string' && w.tplFollowup.trim()) {
                localStorage.setItem(STORAGE_KEYS.TPL_FU, w.tplFollowup);
              }
              if (w.tplEmail && typeof w.tplEmail === 'object') {
                if (w.tplEmail.subject) {
                  localStorage.setItem(STORAGE_KEYS.TPL_EMAIL_SUBJ, w.tplEmail.subject);
                }
                if (w.tplEmail.body) {
                  localStorage.setItem(STORAGE_KEYS.TPL_EMAIL_BODY, w.tplEmail.body);
                }
              }
              if (w.respUrl) localStorage.setItem(STORAGE_KEYS.RESP_URL, w.respUrl);
              if (typeof w.target === 'number') {
                localStorage.setItem(STORAGE_KEYS.TARGET, String(w.target));
              }
              if (typeof w.slaHours === 'number' && w.slaHours >= 1) {
                localStorage.setItem(STORAGE_KEYS.SLA_HOURS, String(w.slaHours));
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
  const applyRespTable = useCallback((table: string[][], src: string) => {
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

    let msg = `${parsed.length} respons dimuat dari ${src} (${new Date().toLocaleTimeString('id-ID')}).`;
    if (map.kode < 0) {
      msg += ' Kolom “Kode Distributor” tidak ditemukan, pencocokan ke tiket tidak aktif.';
    }
    setRespStatusMsg(msg);
  }, []);

  const loadFromSheet = useCallback(
    async (overrideUrl?: string) => {
      const url = (overrideUrl ?? respUrl).trim();
      const ref = sheetRef(url);
      if (!ref) {
        setRespStatusMsg('Link Google Sheet tidak valid.');
        return;
      }
      try {
        localStorage.setItem(STORAGE_KEYS.RESP_URL, url);
      } catch {
        // ignore
      }
      setIsLoadingSheet(true);
      setRespStatusMsg('Memuat respons dari Google Sheet…');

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

      setIsLoadingSheet(false);
      if (!table || !table.length) {
        setRespStatusMsg(
          `Gagal memuat dari Google Sheet (${err}). Pastikan sheet dibagikan “Siapa saja yang memiliki link” (Viewer) dan perangkat terhubung internet, atau gunakan tombol Upload.`
        );
        return;
      }
      applyRespTable(table, 'Google Sheet');
    },
    [respUrl, applyRespTable]
  );

  useEffect(() => {
    loadFromSheet(respUrl);
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ===== Ticket Mutators & Activity History ===== */
  const formatActivityTime = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };

  const appendHistoryBatch = useCallback(
    (items: Array<{ ticketNo: string; type: TicketActivityType; detail: string }>) => {
      if (!items.length) return;
      const at = formatActivityTime();
      setHistory((prev) => {
        const next = { ...prev };
        items.forEach((item, idx) => {
          const entry: TicketActivityEntry = {
            id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
            at,
            type: item.type,
            detail: item.detail,
          };
          next[item.ticketNo] = [entry, ...(next[item.ticketNo] || [])].slice(0, 50);
        });
        writeJSON(STORAGE_KEYS.HISTORY, next);
        return next;
      });
    },
    []
  );

  const handleStatusChange = (row: TicketRow, newStatus: TicketStatus) => {
    const k = row['Ticket No'];
    const prevStatus = statusOf(row, statuses, sent);
    const nextStatuses = { ...statuses, [k]: newStatus };
    setStatuses(nextStatuses);
    if (newStatus === 'Belum') {
      const nextSent = { ...sent };
      delete nextSent[k];
      setSent(nextSent);
      writeJSON(STORAGE_KEYS.SENT, nextSent);
      if (via[k]) {
        const nextVia = { ...via };
        delete nextVia[k];
        setVia(nextVia);
        writeJSON(STORAGE_KEYS.VIA, nextVia);
      }
    }
    if (!writeJSON(STORAGE_KEYS.STATUS, nextStatuses)) {
      notify('Browser tidak bisa menyimpan status', 'error');
    }
    if (prevStatus !== newStatus) {
      appendHistoryBatch([
        {
          ticketNo: k,
          type: 'status_changed',
          detail: `Status diubah dari "${prevStatus}" menjadi "${newStatus}"`,
        },
      ]);
    }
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
  };

  const handleCommitNoteHistory = (row: TicketRow, prevNote: string, nextNote: string) => {
    const k = row['Ticket No'];
    const cleanNext = nextNote.trim();
    const cleanPrev = prevNote.trim();
    if (cleanNext === cleanPrev) return;
    appendHistoryBatch([
      {
        ticketNo: k,
        type: 'note_updated',
        detail: cleanNext ? `Catatan disimpan: "${cleanNext}"` : 'Catatan dihapus',
      },
    ]);
  };

  const handleBulkStatusChange = (rowsToUpdate: TicketRow[], newStatus: TicketStatus) => {
    if (!rowsToUpdate.length) return;
    const nextStatuses = { ...statuses };
    const nextSent = { ...sent };
    const nextVia = { ...via };
    const logs: Array<{ ticketNo: string; type: TicketActivityType; detail: string }> = [];

    rowsToUpdate.forEach((row) => {
      const k = row['Ticket No'];
      const prevSt = statusOf(row, statuses, sent);
      nextStatuses[k] = newStatus;
      if (newStatus === 'Belum') {
        delete nextSent[k];
        delete nextVia[k];
      }
      logs.push({
        ticketNo: k,
        type: 'bulk_status',
        detail: `Ubah status massal: "${prevSt}" → "${newStatus}"`,
      });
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
    const logs: Array<{ ticketNo: string; type: TicketActivityType; detail: string }> = [];

    rowsToUpdate.forEach((row) => {
      const k = row['Ticket No'];
      const existing = (nextNotes[k] || '').trim();
      const updated = mode === 'append' && existing ? `${existing}\n${clean}` : clean;
      nextNotes[k] = updated;
      logs.push({
        ticketNo: k,
        type: 'bulk_note',
        detail:
          mode === 'append' && existing
            ? `Catatan massal ditambahkan: "${clean}"`
            : `Catatan massal disimpan: "${clean}"`,
      });
    });

    setNotes(nextNotes);
    if (!writeJSON(STORAGE_KEYS.NOTE, nextNotes)) {
      notify('Browser tidak bisa menyimpan semua catatan massal', 'error');
    } else {
      notify(`Catatan diterapkan ke ${rowsToUpdate.length} tiket`, 'success');
    }
    appendHistoryBatch(logs);
  };

  const handleSetPhone = (row: TicketRow, raw: string): boolean => {
    const d = normPhone(raw);
    const key = row['Ticket No'];
    if (String(raw).trim() && !validPhone(d)) {
      notify('Nomor tidak valid (contoh: 081234567890)', 'warning');
      return false;
    }
    const nextPhones = { ...phones };
    if (!d || d === normPhone(row['Client Employee Phone Number'])) {
      delete nextPhones[key];
    } else {
      nextPhones[key] = d;
    }
    setPhones(nextPhones);
    if (!writeJSON(STORAGE_KEYS.PHONE, nextPhones)) {
      notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
    }
    return true;
  };

  const handleSavePhoneAndName = (row: TicketRow, rawName: string, rawPhone: string): boolean => {
    if (!handleSetPhone(row, rawPhone)) return false;
    const key = row['Ticket No'];
    const clean = String(rawName).replace(/\s+/g, ' ').trim();
    const nextNames = { ...names };
    if (!clean || clean === niceName(row['Request For Name'])) {
      delete nextNames[key];
    } else {
      nextNames[key] = clean;
    }
    setNames(nextNames);
    if (!writeJSON(STORAGE_KEYS.NAME, nextNames)) {
      notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
    }
    notify('Perubahan disimpan', 'success');
    return true;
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
    notify('Data asli dikembalikan', 'success');
  };

  const openWA = (
    idx: number,
    text: string,
    phoneOverride?: string,
    mode: 'initial' | 'followup' = 'initial'
  ) => {
    const r = rows[idx];
    if (!r) return;
    const ph = phoneOverride ? normPhone(phoneOverride) : phoneOf(r, phones);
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

    if (statusOf(r, statuses, sent) === 'Belum' || !statuses[k]) {
      const nextStatuses = { ...statuses, [k]: 'Dikirim' as TicketStatus };
      setStatuses(nextStatuses);
      writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
    }

    appendHistoryBatch([
      {
        ticketNo: k,
        type: mode === 'followup' ? 'wa_followup' : 'wa_sent',
        detail:
          mode === 'followup'
            ? `Pesan follow-up WhatsApp dikirim ke +${ph}`
            : `Pesan evaluasi WhatsApp dikirim ke +${ph}`,
      },
    ]);
  };

  const openEmail = (idx: number) => {
    const r = rows[idx];
    if (!r) return;
    const k = r['Ticket No'];
    if (!canEmail(r, phones)) {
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
      statuses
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

    if (statusOf(r, statuses, sent) === 'Belum' || !statuses[k]) {
      const nextStatuses = { ...statuses, [k]: 'Dikirim' as TicketStatus };
      setStatuses(nextStatuses);
      writeJSON(STORAGE_KEYS.STATUS, nextStatuses);
    }

    const recipients = emailsOf(r).join(',');
    appendHistoryBatch([
      {
        ticketNo: k,
        type: 'email_sent',
        detail: `Follow-up email dibuka untuk ${recipients} (Subjek: ${subject})`,
      },
    ]);

    window.location.href = `mailto:${recipients}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(text)}`;
  };

  /* ===== Sequential Queue ===== */
  const handleStartQueue = (indices: number[], mode: 'initial' | 'followup' = 'initial') => {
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

      setRows(data);
      setSourceName(file.name);
      setActiveDriveFileId(null);

      const saved = writeJSON(STORAGE_KEYS.DATA, { name: file.name, rows: data });
      const activeToken = getAccessToken();
      if (activeToken) {
        notify(`${data.length} baris dimuat`, 'success');
        setConfirmState({
          title: 'Simpan ke Google Drive?',
          message: `File "${file.name}" (${data.length} baris) berhasil dimuat. Ingin langsung menyimpannya sebagai file baru di Google Drive?`,
          confirmLabel: 'Simpan ke Google Drive',
          cancelLabel: 'Nanti saja',
          onConfirm: () => {
            const cleanName = file.name.replace(/\.(xlsx?|csv)$/i, '');
            handleSaveNewDriveFile(cleanName, true, data, file.name);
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
            const retry = writeJSON(STORAGE_KEYS.DATA, { name: file.name, rows: data });
            if (retry) notify('Banner tambahan dihapus & data berhasil disimpan', 'success');
          },
        });
      } else if (!saved) {
        try {
          localStorage.removeItem(STORAGE_KEYS.DATA);
        } catch {
          // ignore
        }
        notify('Penyimpanan browser penuh — gunakan Google Drive di sidebar untuk menyimpan data', 'warning');
      } else {
        notify(`${data.length} baris berhasil dimuat`, 'success');
      }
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

  const handleExportTickets = () => {
    const d = new Date();
    const p = (n: number) => String(n).padStart(2, '0');
    const name = `evaluasi-csat-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}`;
    const baseCols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
    const head = baseCols.concat([
      'Nama Dipakai',
      'Nomor Penerima',
      'Status Tindak Lanjut',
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
        const m = findMatches(r, resp, respMap);
        const x = m[0];
        return baseCols
          .map((c) => (r[c] == null ? '' : String(r[c])))
          .concat([
            nameOf(r, names),
            phoneOf(r, phones),
            statusOf(r, statuses, sent),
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
      XLSX.writeFile(wb, `${name}.xlsx`);
      notify('File Excel diekspor', 'success');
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

  const handleUploadRespFile = async (file: File) => {
    try {
      if (/\.csv$/i.test(file.name)) {
        applyRespTable(parseCSV((await file.text()).replace(/^\uFEFF/, '')), file.name);
      } else {
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const aoa = XLSX.utils.sheet_to_json<string[]>(wb.Sheets[wb.SheetNames[0]], {
          header: 1,
          defval: '',
          raw: false,
        });
        applyRespTable(aoa, file.name);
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
            rows
              .filter((r) => findMatches(r, resp, respMap)[0] === x)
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
        setSent({});
        setStatuses({});
        setVia({});
        writeJSON(STORAGE_KEYS.SENT, {});
        writeJSON(STORAGE_KEYS.STATUS, {});
        writeJSON(STORAGE_KEYS.VIA, {});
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
    if (group === 'all') {
      setTemplate(text);
      try {
        if (text === DEFAULT_TEMPLATE) localStorage.removeItem(STORAGE_KEYS.TPL);
        else localStorage.setItem(STORAGE_KEYS.TPL, text);
        notify('Template umum disimpan', 'success');
      } catch {
        notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
      }
    } else if (group === 'followup') {
      setTplFollowup(text);
      try {
        if (text === DEFAULT_FOLLOWUP_TEMPLATE) localStorage.removeItem(STORAGE_KEYS.TPL_FU);
        else localStorage.setItem(STORAGE_KEYS.TPL_FU, text);
        notify('Template pengingat follow-up WA disimpan', 'success');
      } catch {
        notify('Browser tidak bisa menyimpan; berlaku sampai halaman ditutup', 'warning');
      }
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
    }
  };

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
        <span>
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
        className={`fixed inset-y-0 left-0 z-50 flex flex-col border-r border-[var(--border)] bg-[var(--surface)] transition-transform duration-200 ${
          layoutMode === 'topnav'
            ? 'w-[260px] lg:hidden'
            : layoutMode === 'compact'
              ? 'w-[260px] shrink-0 lg:sticky lg:top-0 lg:h-screen lg:w-[72px] lg:translate-x-0'
              : 'w-[260px] shrink-0 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0'
        } ${mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand */}
        <div
          className={`flex items-center justify-between border-b border-[var(--border)] ${
            layoutMode === 'compact' ? 'px-4 py-4 lg:justify-center lg:px-2 lg:py-3.5' : 'px-4 py-4'
          }`}
        >
          <div className="flex items-center gap-3">
            <div
              className={`shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-sm ${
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
                  onClick={() => {
                    setActiveTab(item.key);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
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
            className="hidden lg:block fixed left-[80px] bottom-16 z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl space-y-1"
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
            className="hidden lg:block fixed left-[80px] bottom-3 z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 shadow-xl"
          >
            {renderAppearanceControls(() => setAppearanceMenuOpen(false))}
          </div>
        )}
      </aside>

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {layoutMode === 'topnav' ? (
          /* ===== Top Nav Layout Header ===== */
          <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface)]/95 backdrop-blur-sm">
            <div className="mx-auto flex max-w-[1540px] items-center justify-between gap-4 px-4 py-2.5 sm:px-6">
              {/* Brand */}
              <div className="flex items-center gap-3 shrink-0">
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
                  <span className="text-sm font-extrabold tracking-tight text-[var(--text)] whitespace-nowrap">
                    CSAT L1 DMS
                  </span>
                </div>
              </div>

              {/* Horizontal Workspace Tabs */}
              <nav
                aria-label="Menu utama"
                className="hidden lg:flex items-center gap-1 overflow-x-auto"
              >
                {TAB_META.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => setActiveTab(item.key)}
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'text-[var(--muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text)]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{item.label}</span>
                      {item.key === 'resp' && (
                        <span className="font-mono-num text-[11px] font-bold text-[var(--accent)]">
                          {resp.length}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>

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
                    <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-60 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-xl space-y-1">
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
                    <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] p-3.5 shadow-xl">
                      {renderAppearanceControls(() => setAppearanceMenuOpen(false))}
                    </div>
                  )}
                </div>

                {renderQuickSyncButton()}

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
                  <span className="hidden sm:inline">Mode Presentasi</span>
                </button>
              </div>
            </div>

            {/* Slim Contextual Info Strip */}
            <div className="border-t border-[var(--border)] bg-[var(--surface-subtle)]/80 px-4 py-1.5 sm:px-6">
              <div className="mx-auto flex max-w-[1540px] flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <h1 className="font-bold text-[var(--text)]">{activeMeta.label}</h1>
                  <span className="text-[var(--muted)]" aria-hidden="true">
                    ·
                  </span>
                  <span className="truncate font-mono-num text-[11px] text-[var(--muted)]">
                    Sumber data: {sourceName} · {rows.length} baris
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden items-center gap-1.5 font-mono-num text-[11px] text-[var(--muted)] md:inline-flex">
                    <Clock className="h-3 w-3 text-[var(--accent)]" />
                    {clockText}
                  </span>
                  <button
                    type="button"
                    onClick={() => uploadInputRef.current?.click()}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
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

            {activeTab === 'tickets' && (
              <TicketsTab
                rows={rows}
                filteredAndSorted={filteredTicketItems}
                searchInput={ticketSearch}
                selectedRatings={ticketRatings}
                selectedStatuses={ticketStatuses}
                selectedAgents={ticketAgents}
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
                history={history}
                resp={resp}
                respMap={respMap}
                truncateCase={truncateCase}
                maxCaseLen={maxCaseLen}
                fuDaysThreshold={fuDaysThreshold}
                slaHoursThreshold={slaHoursThreshold}
                pageSize={pageSize}
                onChangeSearch={setTicketSearch}
                onChangeRatings={setTicketRatings}
                onChangeStatuses={setTicketStatuses}
                onChangeAgents={setTicketAgents}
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
                }}
                onChangeSlaHours={(v) => {
                  setSlaHoursThreshold(v);
                  try {
                    localStorage.setItem(STORAGE_KEYS.SLA_HOURS, String(v));
                  } catch {
                    // ignore
                  }
                }}
                onChangePageSize={(v) => {
                  setPageSize(v);
                  try {
                    localStorage.setItem(STORAGE_KEYS.PAGE_SIZE, String(v));
                  } catch {
                    // ignore
                  }
                }}
                onChangeStatus={handleStatusChange}
                onChangeNote={handleNoteChange}
                onCommitNoteHistory={handleCommitNoteHistory}
                onBulkChangeStatus={handleBulkStatusChange}
                onBulkAddNote={handleBulkAddNote}
                onOpenHistory={setHistoryRow}
                onSendWA={(i) =>
                  openWA(
                    i,
                    buildMessage(rows[i], template, tplR, names, truncateCase, maxCaseLen),
                    undefined,
                    'initial'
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
                      statuses
                    ),
                    undefined,
                    'followup'
                  )
                }
                onOpenPreview={(i) => {
                  const row = rows[i];
                  setQueue(null);
                  setPreviewMode(
                    row && needFu(row, statuses, sent, fuDaysThreshold) ? 'followup' : 'initial'
                  );
                  setPreviewIdx(i);
                }}
                onSendEmail={openEmail}
                onStartQueue={(indices) => handleStartQueue(indices, 'initial')}
                onStartFollowupQueue={(indices) => handleStartQueue(indices, 'followup')}
                onOpenRespDetail={setDetailResp}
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
                notes={notes}
                slaHoursThreshold={slaHoursThreshold}
                target={target}
                onChangeTarget={(t) => {
                  setTarget(t);
                  try {
                    localStorage.setItem(STORAGE_KEYS.TARGET, String(t));
                  } catch {
                    // ignore
                  }
                }}
                preset={chartPreset}
                fromStr={chartFrom}
                toStr={chartTo}
                period={chartPeriod}
                onChangePreset={setChartPreset}
                onChangeFrom={setChartFrom}
                onChangeTo={setChartTo}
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
                onChangeRespUrl={setRespUrl}
                onLoadSheet={loadFromSheet}
                onUploadRespFile={handleUploadRespFile}
                onExportResp={handleExportResp}
                onOpenDetail={setDetailResp}
              />
            )}

            {activeTab === 'tpl' && (
              <TemplateTab
                rows={rows}
                names={names}
                statuses={statuses}
                sent={sent}
                template={template}
                tplR={tplR}
                tplFollowup={tplFollowup}
                tplEmail={tplEmail}
                truncateCase={truncateCase}
                maxCaseLen={maxCaseLen}
                onSaveTemplate={handleSaveTemplate}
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
                onClearTicketFilters={handleClearTicketFilters}
                onSaveRow={handleSavePhoneAndName}
                onResetRow={handleResetPhoneRow}
                onResetAll={() =>
                  setConfirmState({
                    title: 'Kembalikan Semua Data Asli',
                    message:
                      'Kembalikan semua nama requestor dan nomor penerima WA ke data asli dari file?',
                    confirmLabel: 'Kembalikan Semua',
                    destructive: true,
                    onConfirm: () => {
                      setPhones({});
                      setNames({});
                      try {
                        localStorage.removeItem(STORAGE_KEYS.PHONE);
                        localStorage.removeItem(STORAGE_KEYS.NAME);
                      } catch {
                        // ignore
                      }
                      notify('Semua nama dan nomor dikembalikan ke data asli', 'success');
                    },
                  })
                }
              />
            )}

            {activeTab === 'guide' && <GuideTab />}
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
            ? (queue ? queue.mode : previewMode) === 'followup'
              ? buildFollowupMessage(
                  previewRow,
                  tplFollowup,
                  names,
                  truncateCase,
                  maxCaseLen,
                  sent,
                  statuses
                )
              : buildMessage(previewRow, template, tplR, names, truncateCase, maxCaseLen)
            : ''
        }
        initialPhone={previewRow ? phoneOf(previewRow, phones) : ''}
        onClose={() => {
          setPreviewIdx(null);
          setQueue(null);
        }}
        onSavePhone={handleSetPhone}
        onResetTemplate={(r) =>
          (queue ? queue.mode : previewMode) === 'followup'
            ? buildFollowupMessage(r, tplFollowup, names, truncateCase, maxCaseLen, sent, statuses)
            : buildMessage(r, template, tplR, names, truncateCase, maxCaseLen)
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
        slaHoursThreshold={slaHoursThreshold}
        onClose={() => setHistoryRow(null)}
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

      <ConfirmDialog state={confirmState} onCancel={() => setConfirmState(null)} />
      <ToastBar toasts={toasts} />
    </div>
  );
}
