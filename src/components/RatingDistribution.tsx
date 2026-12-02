import React from 'react';
import { Star } from 'lucide-react';

interface RatingDistributionProps {
  ratings: number[];
}

export const RatingDistribution: React.FC<RatingDistributionProps> = ({ ratings }) => {
  const dist = [1, 2, 3, 4, 5].map((n) => ratings.filter((x) => x === n).length);
  const max = Math.max(1, ...dist);
  const total = ratings.length;

  return (
    <div>
      <div className="mt-3 grid grid-cols-5 gap-2 sm:gap-3">
        {dist.map((c, i) => {
          const pct = total ? Math.round((c / total) * 100) : 0;
          const barHeight = Math.round((c / max) * 140);
          const barColor =
            i + 1 <= 2
              ? 'bg-[var(--danger)]'
              : i + 1 === 3
                ? 'bg-[var(--warning)]'
                : 'bg-[var(--accent)]';

          return (
            <div
              key={i}
              className="group flex flex-col items-center text-center"
              title={`Rating ${i + 1}: ${c} tiket (${pct}%)`}
            >
              <div className="flex h-[174px] w-full flex-col items-center justify-end border-b border-[var(--border)] px-1">
                <div className="mb-1.5 text-xs leading-tight">
                  <span className="font-mono-num font-bold text-[var(--text)]">{c}</span>
                  <span className="block text-[11px] font-mono-num text-[var(--muted)] sm:inline">
                    {' '}
                    ({pct}%)
                  </span>
                </div>
                <div
                  className={`w-full max-w-[44px] rounded-t-md transition-all duration-300 group-hover:opacity-80 ${barColor}`}
                  style={{ height: `${c > 0 ? Math.max(6, barHeight) : 0}px` }}
                />
              </div>
              <div className="mt-2 flex items-center gap-1 text-xs font-semibold text-[var(--text)] font-mono-num">
                <span>{i + 1}</span>
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-2 text-center text-xs text-[var(--muted)]">Rating CSAT (Skala 1 – 5)</div>
    </div>
  );
};
