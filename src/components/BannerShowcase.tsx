import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Trash2,
  ChevronUp,
  ChevronDown,
  ImagePlus,
  FolderGit2,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { DEFAULT_BANNER_SRC } from '../data/defaults';
import type { GitHubBannerConfig } from '../utils/githubBanners';

interface BannerShowcaseProps {
  banners: string[];
  githubConfig: GitHubBannerConfig;
  isSyncingGitHub: boolean;
  compact?: boolean;
  onAddBannerClick: () => void;
  onOpenGitHubModal: () => void;
  onRefreshGitHub: () => void;
  onDeleteLocalBanner: (customIndex: number) => void;
  onDeleteGitHubBanner: (githubIndex: number) => void;
}

interface SlideItem {
  src: string;
  alt: string;
  kind: 'default' | 'github' | 'local';
  indexInKind: number;
}

export const BannerShowcase: React.FC<BannerShowcaseProps> = ({
  banners,
  githubConfig,
  isSyncingGitHub,
  compact = false,
  onAddBannerClick,
  onOpenGitHubModal,
  onRefreshGitHub,
  onDeleteLocalBanner,
  onDeleteGitHubBanner,
}) => {
  const [slide, setSlide] = useState(0);
  const [hover, setHover] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [playing, setPlaying] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return true;
    return !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  const hasCustomOrGitHub = githubConfig.urls.length > 0 || banners.length > 0;
  const allSlides: SlideItem[] = [
    ...(githubConfig.includeDefault || !hasCustomOrGitHub
      ? [{ src: DEFAULT_BANNER_SRC, alt: 'Banner utama CSAT L1 DMS', kind: 'default' as const, indexInKind: 0 }]
      : []),
    ...githubConfig.urls.map((src, idx) => ({
      src,
      alt: `Banner GitHub ${idx + 1}`,
      kind: 'github' as const,
      indexInKind: idx,
    })),
    ...banners.map((src, idx) => ({
      src,
      alt: `Banner lokal ${idx + 1}`,
      kind: 'local' as const,
      indexInKind: idx,
    })),
  ];

  const safeSlide = Math.min(slide, allSlides.length - 1);
  const activeSlide = allSlides[safeSlide];

  useEffect(() => {
    if (slide >= allSlides.length) setSlide(Math.max(0, allSlides.length - 1));
  }, [allSlides.length, slide]);

  useEffect(() => {
    setFailedUrls({});
  }, [githubConfig.urls]);

  useEffect(() => {
    if (!playing || hover || allSlides.length <= 1 || collapsed) return;
    const id = setInterval(() => {
      setSlide((s) => (s + 1) % allSlides.length);
    }, 5000);
    return () => clearInterval(id);
  }, [playing, hover, allSlides.length, collapsed]);

  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2 text-xs">
        <div className="flex items-center gap-2 font-medium text-[var(--muted)]">
          <span>Banner Operasional</span>
          <span className="font-mono-num text-[11px]">
            ({safeSlide + 1} / {allSlides.length})
          </span>
          {activeSlide?.kind === 'github' && (
            <span className="rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
              GitHub
            </span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {githubConfig.folderUrl && (
            <button
              type="button"
              onClick={onRefreshGitHub}
              disabled={isSyncingGitHub}
              title="Segarkan gambar banner terbaru dari GitHub"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
            >
              <RefreshCw className={`h-3 w-3 ${isSyncingGitHub ? 'animate-spin' : ''}`} />
              Segarkan
            </button>
          )}
          <button
            type="button"
            onClick={onOpenGitHubModal}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <FolderGit2 className="h-3 w-3" />
            Dari GitHub{githubConfig.urls.length > 0 ? ` (${githubConfig.urls.length})` : ''}
          </button>
          <button
            type="button"
            onClick={onAddBannerClick}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ImagePlus className="h-3 w-3" />
            Upload Lokal
          </button>
          {activeSlide && activeSlide.kind !== 'default' && (
            <button
              type="button"
              onClick={() =>
                activeSlide.kind === 'github'
                  ? onDeleteGitHubBanner(activeSlide.indexInKind)
                  : onDeleteLocalBanner(activeSlide.indexInKind)
              }
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11px] font-medium text-[var(--danger)] hover:border-[var(--danger)]"
            >
              <Trash2 className="h-3 w-3" />
              Hapus
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--muted)] hover:text-[var(--text)]"
          >
            {collapsed ? (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                Tampilkan
              </>
            ) : (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                Sembunyikan
              </>
            )}
          </button>
        </div>
      </div>

      <div className="anim-accordion" data-collapsed={collapsed ? 'true' : 'false'}>
        <div>
          <div
            className="relative"
            role="region"
            aria-label="Slide show banner"
            aria-hidden={collapsed}
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
          >
            <div
              className={`relative w-full overflow-hidden bg-[var(--surface)] transition-[aspect-ratio,max-height] duration-300 ${
                compact ? 'aspect-[14/3] max-h-[175px]' : 'aspect-[8/3]'
              }`}
            >
              {allSlides.map((item, idx) => {
                const isActive = idx === safeSlide;
                const isFailed = Boolean(failedUrls[item.src]);
                return (
                  <React.Fragment key={`${item.kind}-${idx}-${item.src.slice(0, 40)}`}>
                    <img
                      src={item.src}
                      alt={item.alt}
                      referrerPolicy="no-referrer"
                      aria-hidden={!isActive || isFailed}
                      onLoad={() => {
                        if (failedUrls[item.src]) {
                          setFailedUrls((prev) => ({ ...prev, [item.src]: false }));
                        }
                      }}
                      onError={() => {
                        setFailedUrls((prev) => ({ ...prev, [item.src]: true }));
                      }}
                      className={`absolute inset-0 h-full w-full object-contain transition-[opacity,transform] duration-500 ease-out ${
                        isActive && !isFailed
                          ? 'opacity-100 scale-100'
                          : 'pointer-events-none opacity-0 scale-[1.015]'
                      }`}
                    />
                    {isActive && isFailed && item.kind === 'github' && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[var(--surface-subtle)] px-6 text-center">
                        <AlertCircle className="h-6 w-6 text-[var(--warning)]" />
                        <div className="max-w-lg space-y-1">
                          <p className="text-xs font-bold text-[var(--text)]">
                            Gambar GitHub belum dapat dimuat (repositori bersifat Private)
                          </p>
                          <p className="text-[11px] text-[var(--muted)]">
                            Ubah visibilitas repositori GitHub menjadi <strong>Public</strong> agar
                            gambar tampil otomatis, atau klik tombol di bawah untuk mengimpornya
                            menggunakan Token GitHub.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={onOpenGitHubModal}
                          className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                        >
                          <FolderGit2 className="h-3.5 w-3.5" />
                          Buka Pengaturan GitHub
                        </button>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {allSlides.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setSlide((s) => (s - 1 + allSlides.length) % allSlides.length)}
                  aria-label="Banner sebelumnya"
                  className="absolute left-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--text)] shadow-sm backdrop-blur-sm transition-transform duration-150 hover:scale-105 hover:border-[var(--accent)] active:scale-95"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSlide((s) => (s + 1) % allSlides.length)}
                  aria-label="Banner berikutnya"
                  className="absolute right-3 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--surface)]/90 text-[var(--text)] shadow-sm backdrop-blur-sm transition-transform duration-150 hover:scale-105 hover:border-[var(--accent)] active:scale-95"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>

                <div className="flex items-center justify-center gap-3 border-t border-[var(--border)] bg-[var(--surface-subtle)] px-4 py-2">
                  <div className="flex items-center gap-1.5">
                    {allSlides.map((_, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setSlide(idx)}
                        aria-label={`Banner ${idx + 1}`}
                        className={`h-2.5 rounded-full transition-all duration-300 ${
                          idx === safeSlide
                            ? 'w-6 bg-[var(--accent)]'
                            : 'w-2.5 bg-[var(--border)] hover:bg-[var(--muted)]'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--surface)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text)] hover:border-[var(--accent)]"
                  >
                    {playing ? (
                      <>
                        <Pause className="h-3 w-3" /> Jeda
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3" /> Putar
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
