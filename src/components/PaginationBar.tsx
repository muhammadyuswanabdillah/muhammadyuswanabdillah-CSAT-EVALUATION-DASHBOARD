import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationBarProps {
  page: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  pageSizeOptions?: number[];
  onPageSizeChange?: (nextSize: number) => void;
  itemLabel?: string;
  compact?: boolean;
  className?: string;
}

export const PaginationBar: React.FC<PaginationBarProps> = ({
  page,
  totalItems,
  pageSize,
  onPageChange,
  pageSizeOptions,
  onPageSizeChange,
  itemLabel = 'data',
  compact = false,
  className = '',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / Math.max(1, pageSize)));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const pageNums = useMemo(() => {
    const nums: number[] = [];
    for (let p = 1; p <= totalPages; p++) {
      if (p === 1 || p === totalPages || Math.abs(p - safePage) <= 1) {
        nums.push(p);
      }
    }
    return nums;
  }, [totalPages, safePage]);

  const hasSizePicker = Boolean(pageSizeOptions && pageSizeOptions.length > 0 && onPageSizeChange);
  if (totalItems <= 0) return null;
  if (compact && totalPages <= 1 && !hasSizePicker) return null;

  const startItem = (safePage - 1) * pageSize + 1;
  const endItem = Math.min(totalItems, safePage * pageSize);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2.5 ${
        compact
          ? 'border-t border-[var(--border)] pt-3 text-[11px]'
          : 'rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-xs'
      } ${className}`}
    >
      <div className="font-mono-num text-[var(--muted)]">
        Menampilkan <strong className="text-[var(--text)]">{startItem}–{endItem}</strong> dari{' '}
        <strong className="text-[var(--text)]">{totalItems}</strong> {itemLabel}
      </div>

      {hasSizePicker && pageSizeOptions && onPageSizeChange && (
        <label className="flex items-center gap-2 text-[var(--muted)]">
          <span>Tampilkan</span>
          <select
            value={pageSize}
            onChange={(e) => {
              onPageSizeChange(Number(e.target.value));
              onPageChange(1);
            }}
            aria-label={`Jumlah ${itemLabel} per halaman`}
            className={`rounded-md border border-[var(--border)] bg-[var(--surface-subtle)] px-2 font-mono-num font-semibold text-[var(--text)] focus:border-[var(--accent)] focus:outline-none ${
              compact ? 'py-0.5 text-[11px]' : 'py-1 text-xs'
            }`}
          >
            {pageSizeOptions.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
          <span>per halaman</span>
        </label>
      )}

      {totalPages > 1 && (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            aria-label="Halaman sebelumnya"
            className={`inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${
              compact ? 'h-7 w-7' : 'h-8 w-8'
            }`}
          >
            <ChevronLeft className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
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
                  onClick={() => onPageChange(p)}
                  aria-label={`Halaman ${p}`}
                  aria-current={p === safePage ? 'page' : undefined}
                  className={`rounded-lg border font-mono-num font-semibold transition-colors ${
                    compact ? 'h-7 min-w-[28px] px-1.5 text-[11px]' : 'h-8 min-w-[32px] px-2 text-xs'
                  } ${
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
            onClick={() => onPageChange(safePage + 1)}
            aria-label="Halaman berikutnya"
            className={`inline-flex items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-colors hover:border-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-40 ${
              compact ? 'h-7 w-7' : 'h-8 w-8'
            }`}
          >
            <ChevronRight className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
          </button>
        </div>
      )}
    </div>
  );
};
