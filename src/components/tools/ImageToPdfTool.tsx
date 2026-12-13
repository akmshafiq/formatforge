import React, { useEffect, useState } from 'react';
import { jsPDF } from 'jspdf';
import { ArrowDown, ArrowUp, CheckCircle2, Download, Loader2, Trash2 } from 'lucide-react';
import { Dropzone } from '../Dropzone';
import { downloadBlob, formatBytes, readImageDimensions, validateFile } from '../../utils/fileHelpers';

interface ImageItem {
  id: string;
  file: File;
  previewUrl: string;
  width: number;
  height: number;
}

const IMAGE_RULE = {
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
  maxSizeBytes: 25 * 1024 * 1024,
  label: 'image',
};

function loadHtmlImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to load image'));
    img.src = src;
  });
}

async function imageToJpegDataUrl(src: string): Promise<string> {
  const img = await loadHtmlImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.92);
}

export function ImageToPdfTool() {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [pageSize, setPageSize] = useState<'a4' | 'letter' | 'fit'>('a4');
  const [orientation, setOrientation] = useState<'auto' | 'portrait' | 'landscape'>('auto');
  const [marginMm, setMarginMm] = useState<number>(10);
  const [error, setError] = useState<string | null>(null);
  const [isConverting, setIsConverting] = useState(false);
  const [pdfBlob, setPdfBlob] = useState<{ blob: Blob; filename: string; pageCount: number } | null>(null);

  useEffect(() => {
    return () => {
      images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, []);

  const handleFilesSelected = async (files: File[]) => {
    setError(null);
    setPdfBlob(null);
    const errors: string[] = [];
    const added: ImageItem[] = [];

    for (const file of files) {
      const validationError = validateFile(file, IMAGE_RULE);
      if (validationError) {
        errors.push(validationError);
        continue;
      }

      const previewUrl = URL.createObjectURL(file);
      try {
        const dims = await readImageDimensions(previewUrl);
        added.push({
          id: `${file.name}-${crypto.randomUUID()}`,
          file,
          previewUrl,
          width: dims.width,
          height: dims.height,
        });
      } catch {
        URL.revokeObjectURL(previewUrl);
        errors.push(`"${file.name}" could not be decoded as a valid image.`);
      }
    }

    if (added.length > 0) {
      setImages((prev) => [...prev, ...added]);
    }
    if (errors.length > 0) {
      setError(errors.join(' '));
    }
  };

  const moveImage = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= images.length) return;
    setPdfBlob(null);
    setImages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const removeImage = (id: string) => {
    setPdfBlob(null);
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const handleConvert = async () => {
    if (images.length === 0) return;
    setError(null);
    setIsConverting(true);

    try {
      let doc: jsPDF | null = null;

      for (let i = 0; i < images.length; i++) {
        const item = images[i];
        const dataUrl = await imageToJpegDataUrl(item.previewUrl);
        const isLandscapeImg = item.width > item.height;

        if (pageSize === 'fit') {
          const pxToMm = 0.264583;
          const imgWmm = Math.max(20, item.width * pxToMm);
          const imgHmm = Math.max(20, item.height * pxToMm);
          const pageW = imgWmm + marginMm * 2;
          const pageH = imgHmm + marginMm * 2;
          const pageOrient = pageW > pageH ? 'landscape' : 'portrait';

          if (!doc) {
            doc = new jsPDF({ orientation: pageOrient, unit: 'mm', format: [pageW, pageH] });
          } else {
            doc.addPage([pageW, pageH], pageOrient);
          }
          doc.addImage(dataUrl, 'JPEG', marginMm, marginMm, imgWmm, imgHmm, undefined, 'FAST');
        } else {
          const pageOrient =
            orientation === 'auto' ? (isLandscapeImg ? 'landscape' : 'portrait') : orientation;

          if (!doc) {
            doc = new jsPDF({ orientation: pageOrient, unit: 'mm', format: pageSize });
          } else {
            doc.addPage(pageSize, pageOrient);
          }

          const pageW = doc.internal.pageSize.getWidth();
          const pageH = doc.internal.pageSize.getHeight();
          const availW = Math.max(10, pageW - marginMm * 2);
          const availH = Math.max(10, pageH - marginMm * 2);
          const ratio = Math.min(availW / item.width, availH / item.height);
          const renderW = item.width * ratio;
          const renderH = item.height * ratio;
          const offsetX = (pageW - renderW) / 2;
          const offsetY = (pageH - renderH) / 2;

          doc.addImage(dataUrl, 'JPEG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
        }
      }

      if (!doc) throw new Error('No pages generated');
      const blob = doc.output('blob');
      const filename = 'images-to-pdf.pdf';
      setPdfBlob({ blob, filename, pageCount: images.length });
      downloadBlob(blob, filename);
    } catch {
      setError('Failed to generate PDF from the selected images. Please try smaller or standard JPEG/PNG files.');
    } finally {
      setIsConverting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Dropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        multiple
        title="Drop images here or click to upload"
        subtitle="Supports JPG, PNG, and WebP up to 25 MB each · Processed locally"
        error={error}
        disabled={isConverting}
        onFilesSelected={handleFilesSelected}
      />

      {images.length > 0 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              <span className="font-semibold tabular-nums">{images.length}</span>{' '}
              {images.length === 1 ? 'image queued' : 'images queued'}
            </p>
            <button
              type="button"
              onClick={() => {
                images.forEach((img) => URL.revokeObjectURL(img.previewUrl));
                setImages([]);
                setPdfBlob(null);
                setError(null);
              }}
              className="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
            >
              Clear all
            </button>
          </div>

          <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {images.map((item, idx) => (
              <li key={item.id} className="flex items-center justify-between gap-4 px-4 py-3">
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={item.previewUrl}
                    alt={item.file.name}
                    className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover dark:border-slate-700"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      {item.width} × {item.height} px · {formatBytes(item.file.size)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    disabled={idx === 0}
                    aria-label={`Move ${item.file.name} up`}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <ArrowUp className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    disabled={idx === images.length - 1}
                    aria-label={`Move ${item.file.name} down`}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-35 dark:text-slate-400 dark:hover:bg-slate-800"
                  >
                    <ArrowDown className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(item.id)}
                    aria-label={`Remove ${item.file.name}`}
                    className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-950/50 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div>
              <label htmlFor="pdf-page-size" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Page Size
              </label>
              <select
                id="pdf-page-size"
                value={pageSize}
                onChange={(e) => setPageSize(e.target.value as 'a4' | 'letter' | 'fit')}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="a4">A4 (210 × 297 mm)</option>
                <option value="letter">US Letter (8.5 × 11 in)</option>
                <option value="fit">Fit to Image Dimensions</option>
              </select>
            </div>

            <div>
              <label htmlFor="pdf-orientation" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Orientation
              </label>
              <select
                id="pdf-orientation"
                value={orientation}
                disabled={pageSize === 'fit'}
                onChange={(e) => setOrientation(e.target.value as 'auto' | 'portrait' | 'landscape')}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="auto">Auto (Match Image)</option>
                <option value="portrait">Portrait</option>
                <option value="landscape">Landscape</option>
              </select>
            </div>

            <div>
              <label htmlFor="pdf-margin" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Page Margin
              </label>
              <select
                id="pdf-margin"
                value={marginMm}
                onChange={(e) => setMarginMm(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value={0}>No margin (0 mm)</option>
                <option value={10}>Small (10 mm)</option>
                <option value={20}>Standard (20 mm)</option>
              </select>
            </div>
          </div>

          <button
            type="button"
            onClick={handleConvert}
            disabled={isConverting}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            {isConverting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Generating PDF…</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Convert {images.length} {images.length === 1 ? 'Image' : 'Images'} to PDF</span>
              </>
            )}
          </button>
        </div>
      )}

      {pdfBlob && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/30">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                PDF created ({pdfBlob.pageCount} {pdfBlob.pageCount === 1 ? 'page' : 'pages'})
              </p>
              <p className="text-xs text-emerald-700 tabular-nums dark:text-emerald-300">
                {pdfBlob.filename} · {formatBytes(pdfBlob.blob.size)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => downloadBlob(pdfBlob.blob, pdfBlob.filename)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-xs font-medium text-emerald-800 hover:bg-emerald-50 dark:border-emerald-800 dark:bg-slate-900 dark:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Download again</span>
          </button>
        </div>
      )}
    </div>
  );
}
