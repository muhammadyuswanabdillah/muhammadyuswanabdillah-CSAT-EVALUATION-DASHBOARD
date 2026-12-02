import React from 'react';
import { CheckCircle2, AlertTriangle, MinusCircle } from 'lucide-react';
import { fmtAvg } from '../utils/csatHelpers';

interface CsatGaugeProps {
  ratings: number[];
  target: number;
  compact?: boolean;
}

export const CsatGauge: React.FC<CsatGaugeProps> = ({ ratings, target, compact = false }) => {
  const avg = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
  const pt = (v: number, rad: number) => {
    const a = Math.PI * (1 - (v - 1) / 4);
    return [120 + rad * Math.cos(a), 120 - rad * Math.sin(a)].map((n) => n.toFixed(1));
  };
  const ptStr = (v: number, rad: number) => pt(v, rad).join(' ');
  const arc = (a: number, b: number, strokeVar: string) =>
    `M ${ptStr(a, 90)} A 90 90 0 0 1 ${ptStr(b, 90)}`;

  const deg = (((avg === null ? 1 : avg) - 1) / 4) * 180 - 90;
  const meetsTarget = avg !== null && avg >= target;
  const avgText = fmtAvg(ratings);

  return (
    <div className="flex flex-col items-center">
      <svg
        className={compact ? 'w-full max-w-[340px]' : 'w-full max-w-[320px]'}
        viewBox="0 0 240 162"
        role="img"
        aria-label={`Rata-rata CSAT ${avgText} dari 5, target ${target}.`}
      >
        <path
          d={arc(1, 2.5, '--danger')}
          fill="none"
          stroke="var(--danger)"
          strokeWidth="20"
          strokeLinecap="butt"
          opacity={0.9}
        />
        <path
          d={arc(2.5, 3.5, '--warning')}
          fill="none"
          stroke="var(--warning)"
          strokeWidth="20"
          strokeLinecap="butt"
          opacity={0.9}
        />
        <path
          d={arc(3.5, 5, '--success')}
          fill="none"
          stroke="var(--success)"
          strokeWidth="20"
          strokeLinecap="butt"
          opacity={0.9}
        />

        {/* Target marker */}
        <path
          d={`M ${ptStr(target, 74)} L ${ptStr(target, 106)}`}
          stroke="var(--text)"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Scale labels */}
        {[1, 2, 3, 4, 5].map((v) => {
          const [x, y] = pt(v, 64);
          return (
            <text
              key={v}
              x={x}
              y={y}
              textAnchor="middle"
              dominantBaseline="middle"
              fontSize="10"
              fontWeight="600"
              fill="var(--muted)"
              style={{ fontFamily: 'var(--font-mono)' }}
            >
              {v}
            </text>
          );
        })}

        {/* Needle */}
        {avg !== null && (
          <g className="needle-anim" style={{ '--deg': `${deg}deg` } as React.CSSProperties}>
            <path d="M 116.5 120 L 120 42 L 123.5 120 Z" fill="var(--text)" />
          </g>
        )}
        <circle cx="120" cy="120" r="7.5" fill="var(--text)" />
        <circle cx="120" cy="120" r="3" fill="var(--surface)" />

        <text
          x="120"
          y="154"
          textAnchor="middle"
          fontSize="26"
          fontWeight="700"
          fill="var(--text)"
          style={{ fontFamily: 'var(--font-mono)', fontVariantNumeric: 'tabular-nums' }}
        >
          {avgText}
        </text>
      </svg>

      <div className="mt-2 flex items-center gap-1.5 text-sm font-medium">
        {avg === null ? (
          <>
            <MinusCircle className="h-4 w-4 text-[var(--muted)]" />
            <span className="text-[var(--muted)]">Belum ada rating</span>
          </>
        ) : meetsTarget ? (
          <>
            <CheckCircle2 className="h-4 w-4 text-[var(--success)]" />
            <span className="text-[var(--success)]">
              Mencapai target · <span className="font-mono-num">{target.toFixed(1)}</span>
            </span>
          </>
        ) : (
          <>
            <AlertTriangle className="h-4 w-4 text-[var(--warning)]" />
            <span className="text-[var(--warning)]">
              Di bawah target (kurang{' '}
              <span className="font-mono-num">{(target - avg).toFixed(2)}</span>) · target{' '}
              <span className="font-mono-num">{target.toFixed(1)}</span>
            </span>
          </>
        )}
      </div>
    </div>
  );
};
