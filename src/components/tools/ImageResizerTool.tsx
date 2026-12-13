import React, { useEffect, useState } from 'react';
import { Download, Link2, Link2Off, Maximize2 } from 'lucide-react';
import { Dropzone } from '../Dropzone';
import { downloadBlob, formatBytes, readImageDimensions, stripExtension, validateFile } from '../../utils/fileHelpers';

const IMAGE_RULE = {
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  allowedExtensions: ['.jpg', '.jpeg', '.png', '.webp'],
  maxSizeBytes: 25 * 1024 * 1024,
  label: 'image',
};

export function ImageResizerTool() {
  const [source, setSource] = useState<{
    file: File;
    url: string;
    width: number;
    height: number;
  } | null>(null);

  const [targetWidth, setTargetWidth] = useState<number>(0);
  const [targetHeight, setTargetHeight] = useState<number>(0);
  const [lockAspect, setLockAspect] = useState<boolean>(true);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [quality, setQuality] = useState<number>(90);
  const [error, setError] = useState<string | null>(null);
  const [resized, setResized] = useState<{
    blob: Blob;
    url: string;
    width: number;
    height: number;
    filename: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (source) URL.revokeObjectURL(source.url);
      if (resized) URL.revokeObjectURL(resized.url);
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
    if (resized) {
      URL.revokeObjectURL(resized.url);
      setResized(null);
    }

    const url = URL.createObjectURL(file);
    try {
      const dims = await readImageDimensions(url);
      setSource({ file, url, width: dims.width, height: dims.height });
      setTargetWidth(dims.width);
      setTargetHeight(dims.height);
      if (file.type === 'image/jpeg') setFormat('image/jpeg');
      else if (file.type === 'image/webp') setFormat('image/webp');
      else setFormat('image/png');
    } catch {
      URL.revokeObjectURL(url);
      setError(`"${file.name}" could not be decoded as a valid image.`);
    }
  };

  const handleWidthChange = (nextW: number) => {
    setTargetWidth(nextW);
    if (lockAspect && source && source.width > 0 && nextW > 0) {
      setTargetHeight(Math.max(1, Math.round((nextW / source.width) * source.height)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    setTargetHeight(nextH);
    if (lockAspect && source && source.height > 0 && nextH > 0) {
      setTargetWidth(Math.max(1, Math.round((nextH / source.height) * source.width)));
    }
  };

  const applyScalePreset = (scale: number) => {
    if (!source) return;
    setTargetWidth(Math.max(1, Math.round(source.width * scale)));
    setTargetHeight(Math.max(1, Math.round(source.height * scale)));
  };

  const handleResize = async () => {
    if (!source) return;
    if (targetWidth < 1 || targetHeight < 1 || targetWidth > 8000 || targetHeight > 8000) {
      setError('Width and height must be between 1 and 8000 pixels.');
      return;
    }

    setError(null);
    try {
      const img = new Image();
      img.src = source.url;
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Image load failed'));
      });

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas not supported');

      if (format === 'image/jpeg') {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetWidth, targetHeight);
      }

      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, format, format === 'image/png' ? undefined : quality / 100)
      );

      if (!blob) throw new Error('Export failed');

      const ext = format === 'image/jpeg' ? 'jpg' : format === 'image/webp' ? 'webp' : 'png';
      const filename = `${stripExtension(source.file.name)}-${targetWidth}x${targetHeight}.${ext}`;
      const url = URL.createObjectURL(blob);

      if (resized) URL.revokeObjectURL(resized.url);
      setResized({ blob, url, width: targetWidth, height: targetHeight, filename });
    } catch {
      setError('Unable to resize this image. Try smaller target dimensions.');
    }
  };

  return (
    <div className="space-y-6">
      <Dropzone
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        title="Drop an image to resize or click to browse"
        subtitle="Supports JPG, PNG, and WebP up to 25 MB · Resized locally via HTML5 Canvas"
        error={error}
        onFilesSelected={handleFilesSelected}
      />

      {source && (
        <div className="space-y-6">
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="resize-width" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Width (px)
                </label>
                <input
                  id="resize-width"
                  type="number"
                  min={1}
                  max={8000}
                  value={targetWidth || ''}
                  onChange={(e) => handleWidthChange(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="resize-height" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Height (px)
                </label>
                <input
                  id="resize-height"
                  type="number"
                  min={1}
                  max={8000}
                  value={targetHeight || ''}
                  onChange={(e) => handleHeightChange(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm text-slate-900 tabular-nums outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="resize-format" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Output Format
                </label>
                <select
                  id="resize-format"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as typeof format)}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  <option value="image/png">PNG (Lossless)</option>
                  <option value="image/jpeg">JPEG</option>
                  <option value="image/webp">WebP</option>
                </select>
              </div>

              <div className="flex flex-col justify-end">
                <button
                  type="button"
                  onClick={() => setLockAspect((prev) => !prev)}
                  className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                    lockAspect
                      ? 'border-blue-300 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-950/50 dark:text-blue-300'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                  }`}
                >
                  {lockAspect ? <Link2 className="h-3.5 w-3.5" aria-hidden="true" /> : <Link2Off className="h-3.5 w-3.5" aria-hidden="true" />}
                  <span>{lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}</span>
                </button>
              </div>
            </div>

            {format !== 'image/png' && (
              <div className="max-w-xs">
                <div className="flex items-center justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="resize-quality">Export Quality</label>
                  <span className="font-mono tabular-nums">{quality}%</span>
                </div>
                <input
                  id="resize-quality"
                  type="range"
                  min={20}
                  max={100}
                  step={5}
                  value={quality}
                  onChange={(e) => setQuality(Number(e.target.value))}
                  className="mt-1.5 w-full accent-blue-600"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs text-slate-500 dark:text-slate-400">Quick presets:</span>
              <button
                type="button"
                onClick={() => applyScalePreset(0.5)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              >
                50%
              </button>
              <button
                type="button"
                onClick={() => applyScalePreset(0.75)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              >
                75%
              </button>
              <button
                type="button"
                onClick={() => handleWidthChange(1080)}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              >
                1080 px wide
              </button>
              <button
                type="button"
                onClick={() => {
                  setLockAspect(false);
                  setTargetWidth(1200);
                  setTargetHeight(630);
                }}
                className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-blue-400 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
              >
                1200 × 630 (OG)
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleResize}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              <Maximize2 className="h-4 w-4" aria-hidden="true" />
              <span>Resize Image</span>
            </button>

            {resized && (
              <button
                type="button"
                onClick={() => downloadBlob(resized.blob, resized.filename)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                <span>Download ({formatBytes(resized.blob.size)})</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Original</span>
                <span className="font-mono text-slate-500 tabular-nums dark:text-slate-400">
                  {source.width} × {source.height} px · {formatBytes(source.file.size)}
                </span>
              </div>
              <div className="flex h-60 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-950">
                <img src={source.url} alt="Original image" className="max-h-full max-w-full object-contain" />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 dark:text-slate-100">Resized Output</span>
                {resized ? (
                  <span className="font-mono font-semibold text-blue-600 tabular-nums dark:text-blue-400">
                    {resized.width} × {resized.height} px · {formatBytes(resized.blob.size)}
                  </span>
                ) : (
                  <span className="text-slate-400">Click Resize Image to preview</span>
                )}
              </div>
              <div className="flex h-60 items-center justify-center overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-950">
                {resized ? (
                  <img src={resized.url} alt="Resized image" className="max-h-full max-w-full object-contain" />
                ) : (
                  <p className="text-xs text-slate-400">Resized preview will appear here</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
