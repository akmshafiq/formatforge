import React, { useMemo, useState } from 'react';
import { Check, Copy, Trash2 } from 'lucide-react';

const STOP_WORDS = new Set([
  'the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on', 'with',
  'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her',
  'she', 'or', 'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up',
  'out', 'if', 'about', 'who', 'get', 'which', 'go', 'me', 'is', 'are', 'was', 'were', 'has', 'had',
]);

const SAMPLE_TEXT = `FormatForge brings everyday document, image, QR, and calculation utilities into a single browser workspace. Because files are processed directly on your device, sensitive PDFs and photos never leave your computer.

Start typing or paste any article, essay, or product copy here to measure exact word count, reading time, sentence structure, and the most frequently repeated keywords.`;

export function WordCounterTool() {
  const [text, setText] = useState('');
  const [copied, setCopied] = useState(false);

  const stats = useMemo(() => {
    const trimmed = text.trim();
    const wordsArray = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const wordCount = wordsArray.length;
    const charCount = text.length;
    const charNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed
      ? trimmed.split(/[.!?]+(?:\s|$)/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
      : 0;

    const readingMinutes = wordCount === 0 ? 0 : Math.ceil((wordCount / 200) * 60);
    const speakingMinutes = wordCount === 0 ? 0 : Math.ceil((wordCount / 130) * 60);

    const freq = new Map<string, number>();
    for (const rawWord of wordsArray) {
      const normalized = rawWord.toLowerCase().replace(/[^a-z0-9'-]/g, '');
      if (normalized.length >= 3 && !STOP_WORDS.has(normalized)) {
        freq.set(normalized, (freq.get(normalized) ?? 0) + 1);
      }
    }

    const topKeywords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);

    return {
      wordCount,
      charCount,
      charNoSpaces,
      sentences,
      paragraphs,
      readingSeconds: readingMinutes,
      speakingSeconds: speakingMinutes,
      topKeywords,
    };
  }, [text]);

  const formatDuration = (seconds: number) => {
    if (seconds === 0) return '0s';
    if (seconds < 60) return `${seconds}s`;
    const mins = Math.floor(seconds / 60);
    const rem = seconds % 60;
    return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
  };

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
          ['Words', stats.wordCount.toLocaleString()],
          ['Characters', stats.charCount.toLocaleString()],
          ['No Spaces', stats.charNoSpaces.toLocaleString()],
          ['Sentences', stats.sentences.toLocaleString()],
          ['Paragraphs', stats.paragraphs.toLocaleString()],
          ['Read Time', formatDuration(stats.readingSeconds)],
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
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="word-counter-input" className="text-xs font-medium text-slate-700 dark:text-slate-300">
            Paste or write your text
          </label>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setText(SAMPLE_TEXT)}
              className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
            >
              Load sample
            </button>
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
          id="word-counter-input"
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Start typing or paste text here…"
          className="w-full rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
        />
      </div>

      <div className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900/50">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          Speaking time (~130 wpm):{' '}
          <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {formatDuration(stats.speakingSeconds)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-400">
          <span className="font-medium text-slate-700 dark:text-slate-300">Top keywords:</span>
          {stats.topKeywords.length > 0 ? (
            stats.topKeywords.map(([word, count]) => (
              <span key={word} className="font-mono tabular-nums">
                {word} ({count})
              </span>
            ))
          ) : (
            <span>Enter text to analyze keywords</span>
          )}
        </div>
      </div>
    </div>
  );
}
