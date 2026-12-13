import React, { useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { ArrowDown, ArrowUp, CheckCircle2, Download, FileText, Loader2, Trash2 } from 'lucide-react';
import { Dropzone } from '../Dropzone';
import { downloadUint8Array, formatBytes, validateFile } from '../../utils/fileHelpers';

interface PdfItem {
  id: string;
  file: File;
  bytes: Uint8Array;
  pageCount: number;
}

const PDF_RULE = {
  allowedMimeTypes: ['application/pdf'],
  allowedExtensions: ['.pdf'],
  maxSizeBytes: 50 * 1024 * 1024,
  label: 'PDF',
};

export function PdfMergerTool() {
  const [items, setItems] = useState<PdfItem[]>([]);
  const [outputName, setOutputName] = useState('merged-document');
  const [error, setError] = useState<string | null>(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(false);
  const [isMerging, setIsMerging] = useState(false);
  const [mergedResult, setMergedResult] = useState<{
    bytes: Uint8Array;
    pageCount: number;
    filename: string;
  } | null>(null);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    setMergedResult(null);
    setIsLoadingFiles(true);

    const newItems: PdfItem[] = [];
    const errors: string[] = [];

    for (const file of files) {
      const validationError = validateFile(file, PDF_RULE);
      if (validationError) {
        errors.push(validationError);
        continue;
      }

      try {
        const buffer = await file.arrayBuffer();
        const bytes = new Uint8Array(buffer);
        const doc = await PDFDocument.load(bytes);
        newItems.push({
          id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
          file,
          bytes,
          pageCount: doc.getPageCount(),
        });
      } catch {
        errors.push(`"${file.name}" appears corrupted or password-protected and could not be loaded.`);
      }
    }

    if (newItems.length > 0) {
      setItems((prev) => [...prev, ...newItems]);
    }
    if (errors.length > 0) {
      setError(errors.join(' '));
    }
    setIsLoadingFiles(false);
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= items.length) return;
    setMergedResult(null);
    setItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeItem = (id: string) => {
    setMergedResult(null);
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMerge = async () => {
    if (items.length < 2) {
      setError('Please upload at least two PDF files to merge.');
      return;
    }
    setError(null);
    setIsMerging(true);

    try {
      const mergedDoc = await PDFDocument.create();
      for (const item of items) {
        const sourceDoc = await PDFDocument.load(item.bytes);
        const indices = sourceDoc.getPageIndices();
        const copiedPages = await mergedDoc.copyPages(sourceDoc, indices);
        copiedPages.forEach((page) => mergedDoc.addPage(page));
      }

      const savedBytes = await mergedDoc.save();
      const safeName = (outputName.trim() || 'merged-document').replace(/\.pdf$/i, '') + '.pdf';

      setMergedResult({
        bytes: savedBytes,
        pageCount: mergedDoc.getPageCount(),
        filename: safeName,
      });

      downloadUint8Array(savedBytes, safeName, 'application/pdf');
    } catch {
      setError('Failed to merge the selected PDF files. One of the documents may have unsupported features.');
    } finally {
      setIsMerging(false);
    }
  };

  const totalPages = items.reduce((sum, item) => sum + item.pageCount, 0);
  const totalSize = items.reduce((sum, item) => sum + item.file.size, 0);

  return (
    <div className="space-y-6">
      <Dropzone
        accept=".pdf,application/pdf"
        multiple
        title="Drop PDF files here or click to browse"
        subtitle="Supports multiple PDFs up to 50 MB each · Processed locally in your browser"
        error={error}
        disabled={isLoadingFiles || isMerging}
        onFilesSelected={handleFilesSelected}
      />

      {isLoadingFiles && (
        <div className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" aria-hidden="true" />
          <span>Reading PDF page counts…</span>
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
            <div className="text-sm text-slate-700 dark:text-slate-300">
              <span className="font-semibold tabular-nums">{items.length}</span>{' '}
              {items.length === 1 ? 'document' : 'documents'}
              <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{totalPages}</span> total pages
              <span className="mx-2 text-slate-400" aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{formatBytes(totalSize)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setItems([]);
                setMergedResult(null);
                setError(null);
              }}
              className="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
            >
              Clear all
            </button>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {items.map((item, idx) => (
              <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-medium text-slate-700 tabular-nums dark:bg-slate-800 dark:text-slate-300">
                    {idx + 1}
                  </span>
                  <FileText className="h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {item.pageCount} {item.pageCount === 1 ? 'page' : 'pages'} · {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveItem(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move ${item.file.name} up`}
                    className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveItem(idx, 1)}
                    disabled={idx === items.length - 1}
                    aria-label={`Move ${item.file.name} down`}
                    className="rounded-md p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeItem(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="rounded-md p-2 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:flex-row sm:items-end sm:justify-between dark:border-slate-800 dark:bg-slate-900/50">
            <div className="flex-1">
              <label htmlFor="merge-filename" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Output file name
              </label>
              <div className="mt-1.5 flex items-center rounded-lg border border-slate-200 bg-white focus-within:border-blue-600 dark:border-slate-700 dark:bg-slate-950">
                <input
                  id="merge-filename"
                  type="text"
                  value={outputName}
                  onChange={(e) => setOutputName(e.target.value)}
                  placeholder="merged-document"
                  className="w-full bg-transparent px-3 py-2 text-sm text-slate-900 outline-none dark:text-slate-100"
                />
                <span className="pr-3 font-mono text-xs text-slate-400">.pdf</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleMerge}
              disabled={items.length < 2 || isMerging}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {isMerging ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Merging PDFs…</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Merge {items.length} PDFs</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {mergedResult && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                Merged PDF ready: {mergedResult.filename}
              </p>
              <p className="text-xs text-emerald-700 tabular-nums dark:text-emerald-300">
                {mergedResult.pageCount} pages · {formatBytes(mergedResult.bytes.byteLength)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => downloadUint8Array(mergedResult.bytes, mergedResult.filename, 'application/pdf')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300 dark:hover:bg-slate-800"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download again</span>
          </button>
        </div>
      )}
    </div>
  );
}
