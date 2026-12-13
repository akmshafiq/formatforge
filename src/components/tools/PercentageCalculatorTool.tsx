import React, { useState } from 'react';

function fmt(n: number): string {
  if (!Number.isFinite(n)) return '—';
  return Number(n.toFixed(4)).toLocaleString();
}

export function PercentageCalculatorTool() {
  // Mode 1: What is X% of Y?
  const [m1Pct, setM1Pct] = useState('15');
  const [m1Val, setM1Val] = useState('240');

  // Mode 2: X is what % of Y?
  const [m2Part, setM2Part] = useState('45');
  const [m2Whole, setM2Whole] = useState('180');

  // Mode 3: Percentage change from X to Y
  const [m3From, setM3From] = useState('120');
  const [m3To, setM3To] = useState('150');

  const r1 = (Number(m1Pct) / 100) * Number(m1Val);
  const r2 = Number(m2Whole) !== 0 ? (Number(m2Part) / Number(m2Whole)) * 100 : NaN;
  const r3 = Number(m3From) !== 0 ? ((Number(m3To) - Number(m3From)) / Math.abs(Number(m3From))) * 100 : NaN;

  return (
    <div className="space-y-6">
      {/* Card 1 */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          01. Percentage of a number
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <span>What is</span>
          <input
            aria-label="Percentage value"
            type="number"
            value={m1Pct}
            onChange={(e) => setM1Pct(e.target.value)}
            className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <span>% of</span>
          <input
            aria-label="Base value"
            type="number"
            value={m1Val}
            onChange={(e) => setM1Val(e.target.value)}
            className="w-32 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <span>=</span>
          <span className="font-mono text-xl font-bold text-blue-600 tabular-nums dark:text-blue-400">
            {m1Pct !== '' && m1Val !== '' ? fmt(r1) : '—'}
          </span>
        </div>
      </div>

      {/* Card 2 */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          02. Find the percentage ratio
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <input
            aria-label="Part value"
            type="number"
            value={m2Part}
            onChange={(e) => setM2Part(e.target.value)}
            className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <span>is what % of</span>
          <input
            aria-label="Whole value"
            type="number"
            value={m2Whole}
            onChange={(e) => setM2Whole(e.target.value)}
            className="w-32 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <span>=</span>
          <span className="font-mono text-xl font-bold text-blue-600 tabular-nums dark:text-blue-400">
            {m2Part !== '' && m2Whole !== ''
              ? Number(m2Whole) === 0
                ? 'Cannot divide by 0'
                : `${fmt(r2)}%`
              : '—'}
          </span>
        </div>
      </div>

      {/* Card 3 */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          03. Percentage increase or decrease
        </h3>
        <div className="mt-4 flex flex-wrap items-center gap-3 text-sm text-slate-700 dark:text-slate-300">
          <span>From</span>
          <input
            aria-label="Initial value"
            type="number"
            value={m3From}
            onChange={(e) => setM3From(e.target.value)}
            className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <span>to</span>
          <input
            aria-label="New value"
            type="number"
            value={m3To}
            onChange={(e) => setM3To(e.target.value)}
            className="w-28 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          <span>=</span>
          {m3From !== '' && m3To !== '' ? (
            Number(m3From) === 0 ? (
              <span className="font-mono text-sm font-semibold text-amber-600 dark:text-amber-400">
                Initial value cannot be 0
              </span>
            ) : (
              <span
                className={`font-mono text-xl font-bold tabular-nums ${
                  r3 > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : r3 < 0
                    ? 'text-red-600 dark:text-red-400'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {r3 > 0 ? `+${fmt(r3)}% (Increase)` : r3 < 0 ? `${fmt(r3)}% (Decrease)` : '0% (No change)'}
              </span>
            )
          ) : (
            <span className="font-mono text-xl font-bold text-slate-400">—</span>
          )}
        </div>
      </div>
    </div>
  );
}
