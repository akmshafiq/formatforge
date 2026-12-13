import React, { useEffect, useState } from 'react';
import imageCompression from 'browser-image-compression';
import { Download, Loader2, Minimize2 } from 'lucide-react';
import { Dropzone } from '../Dropzone';
import { downloadBlob, formatBytes, readImageDimensions, stripExtension, validateFile } from '../../utils/fileHelpers';

const IMAGE_RULE = {
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
  maxSizeBytes: 25 * 1024 * 1024,
  label: 'image',
};

export function ImageCompressorTool() {
  const [source, setSource] = useState<{
    file: File;
    url: string;
    width: number;
    height: number;
  } | null>(null);
  const [quality, setQuality] = useState<number>(75);
  const [maxDimension, setMaxDimension] = useState<number>(0);
  const [outputFormat, setOutputFormat] = useState<'original' | 'image/jpeg' | 'image/webp' | 'image/png'>('original');
  const [error, setError] = useState<string | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);

  const [compressed, setCompressed] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    filename: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url);
      if (compressed) URL.revokeObjectURL(compressed.url);
    };
  }, []);

  const handleFilesSelected = async (files: File[]) => {
    const file = files[0];
    setError(null);
    const validationError = validateFile(file, IMAGE_RULE);
    if (validationError) {
      setError(validationError);
      return;
    }

    if (source) URL.revokeObjectURL(source.url);
    if (compressed) {
      URL.revokeObjectURL(compressed.url);
      setCompressed(null);
    }

    const url = URL.createObjectURL(file);
    try {
      const dims = await readImageDimensions(url);
      setSource({ file, url, width: dims.width, height: dims.height });
    } catch {
      URL.revokeObjectURL(url);
      setError(`"${file.name}" could not be decoded as a valid image.`);
    }
  };

  const handleCompress = async () => {
    if (!source) return;
    setError(null);
    setIsCompressing(true);

    const targetMime = outputFormat === 'original' ? source.file.type || 'image/jpeg' : outputFormat;
    const extMap: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/png': 'png',
      'image/webp': 'webp',
    };
    const ext = extMap[targetMime] || 'jpg';
    const filename = `${stripExtension(source.file.name)}-compressed.${ext}`;

    const options = {
      initialQuality: quality / 100,
      maxWidthOrHeight: maxDimension > 0 ? maxDimension : undefined,
      fileType: targetMime,
      useWebWorker: true,
      alwaysKeepResolution: maxDimension === 0,
    };

    try {
      let resultBlob: Blob;
      try {
        resultBlob = await imageCompression(source.file, options);
      } catch {
        // Fallback without web worker in strict environments
        resultBlob = await imageCompression(source.file, { ...options, useWebWorker: false });
      }

      const url = URL.createObjectURL(resultBlob);
      const dims = await readImageDimensions(url);

      if (compressed) URL.revokeObjectURL(compressed.url);
      setCompressed({
        blob: resultBlob,
        url,
        width: dims.width,
        height: dims.height,
        filename,
      });
    } catch {
      setError('Image compression failed. Try choosing JPEG or WebP output or reducing the max dimension.');
    } finally {
      setIsCompressing(false);
    }
  };

  const savingsPct =
    source && compressed
      ? Math.round(((source.file.size - compressed.blob.size) / source.file.size) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <Dropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        title="Drop an image to compress or click to browse"
        subtitle="Supports JPG, PNG, and WebP up to 25 MB · Compressed locally in your browser"
        error={error}
        disabled={isCompressing}
        onFilesSelected={handleFilesSelected}
      />

      {source && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-3 dark:border-slate-800 dark:bg-slate-900/50">
            <div>
              <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                <label htmlFor="compress-quality">Quality</label>
                <span className="font-mono tabular-nums">{quality}%</span>
              </div>
              <input
                id="compress-quality"
                type="range"
                min={10}
                max={100}
                step={5}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2.5 w-full accent-blue-600"
              />
            </div>

            <div>
              <label htmlFor="compress-max-dim" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Max Width / Height
              </label>
              <select
                id="compress-max-dim"
                value={maxDimension}
                onChange={(e) => setMaxDimension(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value={0}>Keep original ({source.width} × {source.height})</option>
                <option value={1920}>Max 1920 px</option>
                <option value={1280}>Max 1280 px</option>
                <option value={800}>Max 800 px</option>
              </select>
            </div>

            <div>
              <label htmlFor="compress-format" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Output Format
              </label>
              <select
                id="compress-format"
                value={outputFormat}
                onChange={(e) => setOutputFormat(e.target.value as typeof outputFormat)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="original">Keep original</option>
                <option value="image/webp">WebP (Smallest)</option>
                <option value="image/jpeg">JPEG</option>
                <option value="image/png">PNG</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCompress}
              disabled={isCompressing}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              {isCompressing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>Compressing…</span>
                </>
              ) : (
                <>
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                  <span>Compress Image</span>
                </>
              )}
            </button>

            {compressed && (
              <button
                type="button"
                onClick={() => downloadBlob(compressed.blob, compressed.filename)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>Download ({formatBytes(compressed.blob.size)})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Original</span>
                <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                  {source.width} × {source.height} · {formatBytes(source.file.size)}
                </span>
              </div>
              <div className="flex h-60 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-950">
                <img
                  src={source.url}
                  alt="Original upload preview"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Compressed</span>
                {compressed ? (
                  <span
                    className={`font-mono tabular-nums ${
                      savingsPct > 0
                        ? 'font-semibold text-emerald-600 dark:text-emerald-400'
                        : 'text-amber-600 dark:text-amber-400'
                    }`}
                  >
                    {compressed.width} × {compressed.height} · {formatBytes(compressed.blob.size)} (
                    {savingsPct > 0 ? `${savingsPct}% smaller` : 'No reduction'})
                  </span>
                ) : (
                  <span className="text-slate-400">Click Compress Image to preview</span>
                )}
              </div>
              <div className="flex h-60 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-950">
                {compressed ? (
                  <img
                    src={compressed.url}
                    alt="Compressed result preview"
                    className="max-h-full max-w-full object-contain"
                  />
                ) : (
                  <p className="text-xs text-slate-400">Compressed preview will appear here</p>
                )}
              </div>
            </div>
          </div>

          {compressed && savingsPct <= 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              This file is already tightly optimized for its format. Try switching Output Format to WebP or lowering Max Width / Height for greater savings.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
