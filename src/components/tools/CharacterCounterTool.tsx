import React, { useMemo, useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';

const PLATFORM_LIMITS = [
  { name: 'SEO Title Tag', limit: 60 },
  { name: 'SEO Meta Description', limit: 160 },
  { name: 'SMS Segment', limit: 160 },
  { name: 'X / Post', limit: 280 },
  { name: 'LinkedIn Post', limit: 3000 },
];

export function CharacterCounterTool() {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  const metrics = useMemo(() => {
    const total = text.length;
    const withoutSpaces = text.replace(/\s/g, '').length;
    const spaces = (text.match(/ /g) || []).length;
    const lines = text === '' ? 0 : text.split(/\r\n|\r|\n/).length;
    const letters = (text.match(/[a-zA-Z]/g) || []).length;
    const digits = (text.match(/[0-9]/g) || []).length;
    const bytes = new TextEncoder().encode(text).length;

    return { total, withoutSpaces, spaces, lines, letters, digits, bytes };
  }, [text]);

  const handleCopy = async () => {
    if (!text) return;
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          ['Total Characters', metrics.total.toLocaleString()],
          ['Without Spaces', metrics.withoutSpaces.toLocaleString()],
          ['Letters', metrics.letters.toLocaleString()],
          ['Digits', metrics.digits.toLocaleString()],
          ['Lines', metrics.lines.toLocaleString()],
          ['UTF-8 Bytes', metrics.bytes.toLocaleString()],
        ].map(([label, val]) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{label}</p>
            <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-white">
              {val}
            </p>
          </div>
        ))}
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label htmlFor="char-counter-input" className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Text input
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!text}
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
            >
              {copied ? <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
            <button
              type="button"
              disabled={!text}
              onClick={() => setText('')}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-red-300 hover:text-red-600 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>

        <textarea
          id="char-counter-input"
          rows={7}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Type or paste copy to check exact character counts and platform limits…"
          className="w-full rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Platform & SEO Length Limits
        </h3>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {PLATFORM_LIMITS.map((item) => {
            const pct = Math.min(100, Math.round((metrics.total / item.limit) * 100));
            const remaining = item.limit - metrics.total;
            const isOver = remaining < 0;

            return (
              <div key={item.name} className="py-2.5 first:pt-1 last:pb-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800 dark:text-slate-200">{item.name}</span>
                  <span
                    className={`font-mono tabular-nums ${
                      isOver
                        ? 'font-semibold text-red-600 dark:text-red-400'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {metrics.total} / {item.limit} ·{' '}
                    {isOver ? `${Math.abs(remaining)} over limit` : `${remaining} left`}
                  </span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full transition-all duration-150 ${
                      isOver ? 'bg-red-600 dark:bg-red-500' : 'bg-blue-600 dark:bg-blue-500'
                    }`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
