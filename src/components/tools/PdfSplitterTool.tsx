import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { Archive, CheckCircle2, Download, FileText, Loader2, Scissors } from 'lucide-react';
import { Dropzone } from '../Dropzone';
import { downloadBlob, downloadUint8Array, formatBytes, stripExtension, validateFile } from '../../utils/fileHelpers';

const PDF_RULE = {
  allowedMimeTypes: ['application/pdf'],
  allowedExtensions: ['.pdf'],
  maxSizeBytes: 50 * 1024 * 1024,
  label: 'PDF',
};

interface SplitPageResult {
  pageNumber: number;
  bytes: Uint8Array;
  filename: string;
}

function parsePageSelection(input: string, maxPages: number): { pages: number[] | null; error: string | null } {
  const cleaned = input.trim();
  if (!cleaned) {
    return { pages: null, error: 'Enter at least one page number or range (for example: 1-3, 5).' };
  }

  const parts = cleaned.split(',').map((p) => p.trim()).filter(Boolean);
  const selected = new Set<number>();

  for (const part of parts) {
    if (/^\d+$/.test(part)) {
      const page = Number(part);
      if (page < 1 || page > maxPages) {
        return { pages: null, error: `Page ${page} is out of range (1–${maxPages}).` };
      }
      selected.add(page);
    } else if (/^(\d+)\s*-\s*(\d+)$/.test(part)) {
      const match = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (!match) continue;
      const start = Number(match[1]);
      const end = Number(match[2]);
      if (start < 1 || end < 1 || start > maxPages || end > maxPages) {
        return { pages: null, error: `Range "${part}" must stay between 1 and ${maxPages}.` };
      }
      if (start > end) {
        return { pages: null, error: `Range "${part}" has a start page higher than its end page.` };
      }
      for (let p = start; p <= end; p++) {
        selected.add(p);
      }
    } else {
      return {
        pages: null,
        error: `Invalid format "${part}". Use single pages or ranges separated by commas (e.g., 1-3, 5).`,
      };
    }
  }

  return { pages: Array.from(selected).sort((a, b) => a - b), error: null };
}

export function PdfSplitterTool() {
  const [sourceFile, setSourceFile] = useState<{
    name: string;
    size: number;
    bytes: Uint8Array;
    pageCount: number;
  } | null>(null);
  const [mode, setMode] = useState<'extract' | 'all'>('extract');
  const [rangeInput, setRangeInput] = useState('1');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSplitting, setIsSplitting] = useState(false);

  const [extractedResult, setExtractedResult] = useState<{
    bytes: Uint8Array;
    filename: string;
    pageCount: number;
  } | null>(null);
  const [individualResults, setIndividualResults] = useState<SplitPageResult[]>([]);

  const handleFileSelected = async (files: File[]) => {
    const file = files[0];
    setError(null);
    setExtractedResult(null);
    setIndividualResults([]);

    const validationError = validateFile(file, PDF_RULE);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsLoading(true);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const doc = await PDFDocument.load(bytes);
      const count = doc.getPageCount();
      setSourceFile({
        name: file.name,
        size: file.size,
        bytes,
        pageCount: count,
      });
      setRangeInput(count > 1 ? `1-${Math.min(2, count)}` : '1');
    } catch {
      setError(`"${file.name}" could not be read. It may be corrupted or encrypted with a password.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSplit = async () => {
    if (!sourceFile) return;
    setError(null);
    setExtractedResult(null);
    setIndividualResults([]);

    if (mode === 'extract') {
      const parsed = parsePageSelection(rangeInput, sourceFile.pageCount);
      if (parsed.error || !parsed.pages) {
        setError(parsed.error);
        return;
      }

      setIsSplitting(true);
      try {
        const srcDoc = await PDFDocument.load(sourceFile.bytes);
        const outDoc = await PDFDocument.create();
        const zeroBased = parsed.pages.map((p) => p - 1);
        const copied = await outDoc.copyPages(srcDoc, zeroBased);
        copied.forEach((p) => outDoc.addPage(p));
        const saved = await outDoc.save();
        const filename = `${stripExtension(sourceFile.name)}-pages.pdf`;

        setExtractedResult({
          bytes: saved,
          filename,
          pageCount: parsed.pages.length,
        });
        downloadUint8Array(saved, filename, 'application/pdf');
      } catch {
        setError('Could not extract the selected pages from this PDF.');
      } finally {
        setIsSplitting(false);
      }
      return;
    }

    // Split every page into separate PDFs
    setIsSplitting(true);
    try {
      const srcDoc = await PDFDocument.load(sourceFile.bytes);
      const baseName = stripExtension(sourceFile.name);
      const results: SplitPageResult[] = [];

      for (let i = 0; i < sourceFile.pageCount; i++) {
        const pageDoc = await PDFDocument.create();
        const [copied] = await pageDoc.copyPages(srcDoc, [i]);
        pageDoc.addPage(copied);
        const bytes = await pageDoc.save();
        results.push({
          pageNumber: i + 1,
          bytes,
          filename: `${baseName}-page-${i + 1}.pdf`,
        });
      }
      setIndividualResults(results);
    } catch {
      setError('Failed to split this PDF into individual pages.');
    } finally {
      setIsSplitting(false);
    }
  };

  const handleDownloadZip = async () => {
    if (!sourceFile || individualResults.length === 0) return;
    const zip = new JSZip();
    for (const item of individualResults) {
      zip.file(item.filename, item.bytes);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${stripExtension(sourceFile.name)}-split-pages.zip`);
  };

  return (
    <div className="space-y-6">
      <Dropzone
        accept=".pdf,application/pdf"
        title="Drop a PDF file here or click to browse"
        subtitle="Supports PDF documents up to 50 MB · Processed locally in your browser"
        error={error}
        disabled={isLoading || isSplitting}
        onFilesSelected={handleFileSelected}
      />

      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
          <span>Inspecting PDF pages…</span>
        </div>
      )}

      {sourceFile && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="h-5 w-5 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {sourceFile.name}
                </p>
                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  {sourceFile.pageCount} {sourceFile.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(sourceFile.size)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSourceFile(null);
                setExtractedResult(null);
                setIndividualResults([]);
                setError(null);
              }}
              className="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
            >
              Remove file
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1 w-fit dark:bg-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode('extract');
                setError(null);
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'extract'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Extract page range
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('all');
                setError(null);
              }}
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'all'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-950 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
              }`}
            >
              Split every page
            </button>
          </div>

          {mode === 'extract' ? (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <label htmlFor="split-range" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Pages to extract (1–{sourceFile.pageCount})
              </label>
              <input
                id="split-range"
                type="text"
                value={rangeInput}
                onChange={(e) => setRangeInput(e.target.value)}
                placeholder="e.g. 1-3, 5, 7-8"
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2 font-mono text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {sourceFile.pageCount > 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setRangeInput(`1-${Math.ceil(sourceFile.pageCount / 2)}`)}
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    First half
                  </button>
                  <button
                    type="button"
                    onClick={() => setRangeInput(`${Math.ceil(sourceFile.pageCount / 2) + 1}-${sourceFile.pageCount}`)}
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Second half
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setRangeInput(
                        Array.from({ length: sourceFile.pageCount }, (_, i) => i + 1)
                          .filter((n) => n % 2 === 1)
                          .join(', ')
                      )
                    }
                    className="rounded-md border border-slate-200 px-2.5 py-1 text-xs text-slate-600 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:text-slate-300"
                  >
                    Odd pages
                  </button>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Splits all <span className="font-mono font-semibold tabular-nums">{sourceFile.pageCount}</span> pages into individual PDF files ready to download separately or as a single ZIP archive.
            </p>
          )}

          <button
            type="button"
            onClick={handleSplit}
            disabled={isSplitting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            {isSplitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Splitting PDF…</span>
              </>
            ) : (
              <>
                <Scissors className="h-4 w-4" aria-hidden="true" />
                <span>{mode === 'extract' ? 'Extract Selected Pages' : `Split into ${sourceFile.pageCount} Files`}</span>
              </>
            )}
          </button>
        </div>
      )}

      {extractedResult && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Extracted {extractedResult.pageCount} {extractedResult.pageCount === 1 ? 'page' : 'pages'}
              </p>
              <p className="text-xs text-emerald-700 tabular-nums dark:text-emerald-300">
                {extractedResult.filename} · {formatBytes(extractedResult.bytes.byteLength)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => downloadUint8Array(extractedResult.bytes, extractedResult.filename, 'application/pdf')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download PDF</span>
          </button>
        </div>
      )}

      {individualResults.length > 0 && (
        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {individualResults.length} split pages ready
            </p>
            <button
              type="button"
              onClick={handleDownloadZip}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Archive className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download All (.zip)</span>
            </button>
          </div>

          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {individualResults.map((item) => (
              <li
                key={item.pageNumber}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs dark:border-slate-800"
              >
                <span className="truncate font-mono text-slate-700 tabular-nums dark:text-slate-300">
                  Page {item.pageNumber} · {formatBytes(item.bytes.byteLength)}
                </span>
                <button
                  type="button"
                  onClick={() => downloadUint8Array(item.bytes, item.filename, 'application/pdf')}
                  className="inline-flex items-center gap-1 font-medium text-blue-600 hover:text-blue-700 shrink-0 dark:text-blue-400"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Save</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
