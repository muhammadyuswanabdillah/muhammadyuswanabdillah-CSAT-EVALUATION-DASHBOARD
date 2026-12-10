import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  History,
  Search,
  Sparkles,
  Wrench,
  Zap,
  X,
} from 'lucide-react';
import { CHANGELOG_RELEASES, type UpdateCategory } from '../data/changelog';
import { PaginationBar } from './PaginationBar';

const CATEGORY_OPTIONS: Array<'Semua' | UpdateCategory> = [
  'Semua',
  'Fitur Baru',
  'Peningkatan',
  'Perbaikan',
];

function getCategoryStyle(category: UpdateCategory) {
  switch (category) {
    case 'Fitur Baru':
      return {
        badgeClass:
          'border border-[var(--accent)]/30 bg-[var(--accent-soft)] text-[var(--accent)]',
        Icon: Sparkles,
      };
    case 'Peningkatan':
      return {
        badgeClass:
          'border border-sky-500/30 bg-sky-500/10 text-sky-600 dark:text-sky-400',
        Icon: Zap,
      };
    case 'Perbaikan':
      return {
        badgeClass:
          'border border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300',
        Icon: Wrench,
      };
  }
}

export const UpdateLogTab: React.FC = () => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | UpdateCategory>('Semua');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(2);
  const timelineTopRef = useRef<HTMLDivElement | null>(null);

  const totals = useMemo(() => {
    let all = 0;
    let fitur = 0;
    let peningkatan = 0;
    let perbaikan = 0;
    for (const rel of CHANGELOG_RELEASES) {
      for (const item of rel.items) {
        all++;
        if (item.category === 'Fitur Baru') fitur++;
        else if (item.category === 'Peningkatan') peningkatan++;
        else if (item.category === 'Perbaikan') perbaikan++;
      }
    }
    return { all, fitur, peningkatan, perbaikan };
  }, []);

  const filteredReleases = useMemo(() => {
    const q = search.trim().toLowerCase();
    return CHANGELOG_RELEASES.map((rel) => {
      const dateMatch =
        q !== '' &&
        (rel.date.toLowerCase().includes(q) ||
          rel.version.toLowerCase().includes(q) ||
          rel.summary.toLowerCase().includes(q));

      const items = rel.items.filter((item) => {
        if (categoryFilter !== 'Semua' && item.category !== categoryFilter) {
          return false;
        }
        if (!q || dateMatch) return true;
        const haystack = [
          item.title,
          item.description,
          item.area,
          item.category,
          ...(item.details || []),
        ]
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      });

      return { ...rel, items };
    }).filter((rel) => rel.items.length > 0);
  }, [search, categoryFilter]);

  const latestRelease = CHANGELOG_RELEASES[0];

  useEffect(() => {
    setPage(1);
  }, [search, categoryFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredReleases.length / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageReleases = useMemo(
    () => filteredReleases.slice((safePage - 1) * pageSize, safePage * pageSize),
    [filteredReleases, safePage, pageSize]
  );

  const goPage = (nextPage: number) => {
    setPage(nextPage);
    timelineTopRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--accent-soft)] text-[var(--accent)]">
                <History className="h-4 w-4" />
              </div>
              <h2 className="text-base font-bold text-[var(--text)]">Log Update Dashboard</h2>
              {latestRelease && (
                <span className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-2 py-0.5 font-mono-num text-[11px] font-semibold text-[var(--accent)]">
                  <CheckCircle2 className="h-3 w-3" />
                  Terbaru: {latestRelease.date} ({latestRelease.version})
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--muted)]">
              Catatan kronologis setiap pembaruan dashboard berisi tanggal rilis serta detail fitur
              baru, peningkatan, dan perbaikan yang telah diterapkan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-center">
              <div className="font-mono-num text-sm font-bold text-[var(--text)]">
                {CHANGELOG_RELEASES.length}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Tanggal Rilis</div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-center">
              <div className="font-mono-num text-sm font-bold text-[var(--accent)]">
                {totals.fitur}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Fitur Baru</div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-center">
              <div className="font-mono-num text-sm font-bold text-sky-600 dark:text-sky-400">
                {totals.peningkatan}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Peningkatan</div>
            </div>
            <div className="rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-center">
              <div className="font-mono-num text-sm font-bold text-amber-600 dark:text-amber-400">
                {totals.perbaikan}
              </div>
              <div className="text-[11px] text-[var(--muted)]">Perbaikan</div>
            </div>
          </div>
        </div>

        {/* Search & Category Filter */}
        <div className="mt-4 flex flex-col gap-3 border-t border-[var(--border)] pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari tanggal atau fitur yang diupdate..."
              className="w-full rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] py-2 pl-9 pr-8 text-xs text-[var(--text)] placeholder:text-[var(--muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--muted)] hover:text-[var(--text)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CATEGORY_OPTIONS.map((cat) => {
              const active = categoryFilter === cat;
              const count =
                cat === 'Semua'
                  ? totals.all
                  : cat === 'Fitur Baru'
                    ? totals.fitur
                    : cat === 'Peningkatan'
                      ? totals.peningkatan
                      : totals.perbaikan;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--text)]'
                  }`}
                >
                  <span>{cat}</span>
                  <span className="font-mono-num text-[11px] opacity-80">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Release Timeline */}
      <div ref={timelineTopRef} />
      {filteredReleases.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[var(--border)] bg-[var(--surface)] px-6 py-12 text-center">
          <p className="text-sm font-semibold text-[var(--text)]">
            Tidak ada catatan update yang cocok dengan pencarian Anda.
          </p>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Coba ubah kata kunci atau pilih filter kategori Semua.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {pageReleases.map((release) => (
            <section
              key={release.id}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5"
            >
              {/* Date & Release Header */}
              <div className="flex flex-col gap-2 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--text)]">
                    <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
                    <time dateTime={release.isoDate}>{release.date}</time>
                  </div>
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 py-1 font-mono-num text-[11px] font-bold text-[var(--muted)]">
                    {release.version}
                  </span>
                  {release.isLatest && (
                    <span className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-[11px] font-bold text-[var(--accent-fg)]">
                      Update Terbaru
                    </span>
                  )}
                </div>

                <span className="font-mono-num text-xs font-semibold text-[var(--muted)]">
                  {release.items.length} pembaruan tercatat
                </span>
              </div>

              <p className="mt-3 text-[13px] leading-relaxed text-[var(--muted)]">
                {release.summary}
              </p>

              {/* Feature Update Cards */}
              <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
                {release.items.map((item) => {
                  const { badgeClass, Icon } = getCategoryStyle(item.category);
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)]/70 p-4"
                    >
                      <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold ${badgeClass}`}
                          >
                            <Icon className="h-3 w-3" />
                            {item.category}
                          </span>
                          <span className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
                            {item.area}
                          </span>
                        </div>

                        <h3 className="text-sm font-bold text-[var(--text)]">{item.title}</h3>
                        <p className="mt-1 text-[13px] leading-relaxed text-[var(--text)]/90">
                          {item.description}
                        </p>

                        {item.details && item.details.length > 0 && (
                          <ul className="mt-2.5 list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--muted)] marker:text-[var(--accent)]">
                            {item.details.map((detail, idx) => (
                              <li key={idx}>{detail}</li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}

          <PaginationBar
            page={safePage}
            totalItems={filteredReleases.length}
            pageSize={pageSize}
            onPageChange={goPage}
            pageSizeOptions={[1, 2, 3, 5]}
            onPageSizeChange={(n) => {
              setPageSize(n);
              setPage(1);
            }}
            itemLabel="rilis"
          />
        </div>
      )}
    </div>
  );
};
