import React, { useRef, useState } from 'react';
import { ArrowUpRight, Merge, Minimize2, QrCode, ArrowLeftRight } from 'lucide-react';
import { ToolId } from '../types/tools';

interface Hero3DStageProps {
  onOpenTool: (toolId: ToolId) => void;
}

export function Hero3DStage({ onOpenTool }: Hero3DStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 7, ry: -10 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * 12 + 5).toFixed(2)),
      ry: Number((nx * 14 - 8).toFixed(2)),
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 7, ry: -10 });
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="perspective-stage relative flex min-h-[340px] w-full items-center justify-center py-4 lg:h-full"
    >
      {/* Ambient light prism behind the 3D glass stack */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-6 rounded-3xl bg-gradient-to-tr from-blue-500/20 via-sky-400/15 to-indigo-500/20 blur-2xl dark:from-blue-600/25 dark:via-sky-500/15 dark:to-indigo-600/20"
      />

      <div
        className="preserve-3d tilt-3d-disabled relative h-[300px] w-full max-w-[430px] transition-transform duration-200 ease-out"
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        }}
      >
        {/* Base architectural glass backplate */}
        <div
          aria-hidden="true"
          className="glass-surface absolute inset-x-4 top-6 bottom-2 rounded-2xl border border-slate-200/80 bg-white/45 shadow-xl shadow-slate-900/5 dark:border-white/10 dark:bg-slate-900/45 dark:shadow-black/40"
          style={{ transform: 'translateZ(0px)' }}
        />

        {/* Mid-plane primary glass workspace tile */}
        <div
          className="glass-surface absolute inset-x-0 top-0 rounded-2xl border border-white/80 bg-white/75 p-5 shadow-2xl shadow-blue-900/10 ring-1 ring-slate-900/5 dark:border-white/15 dark:bg-slate-900/70 dark:shadow-black/50 dark:ring-white/5"
          style={{ transform: 'translateZ(34px)' }}
        >
          <div className="flex items-center justify-between border-b border-slate-200/70 pb-3 dark:border-white/10">
            <div>
              <p className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                Document &amp; Media Studio
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Quick-launch tools · Browser-local
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-blue-600 tabular-nums dark:text-blue-400">
              12 utilities
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onOpenTool('pdf-merger')}
              className="group flex flex-col items-start rounded-xl border border-slate-200/80 bg-white/80 p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-white dark:border-white/10 dark:bg-slate-800/70 dark:hover:border-blue-500/60 dark:hover:bg-slate-800"
            >
              <div className="flex w-full items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
                  <Merge className="h-4 w-4" aria-hidden="true" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400" aria-hidden="true" />
              </div>
              <span className="mt-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
                PDF Merger
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Combine &amp; reorder
              </span>
            </button>

            <button
              type="button"
              onClick={() => onOpenTool('image-compressor')}
              className="group flex flex-col items-start rounded-xl border border-slate-200/80 bg-white/80 p-3.5 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-blue-400 hover:bg-white dark:border-white/10 dark:bg-slate-800/70 dark:hover:border-blue-500/60 dark:hover:bg-slate-800"
            >
              <div className="flex w-full items-center justify-between">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/70 dark:text-blue-400">
                  <Minimize2 className="h-4 w-4" aria-hidden="true" />
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-blue-600 dark:group-hover:text-blue-400" aria-hidden="true" />
              </div>
              <span className="mt-3 text-xs font-semibold text-slate-900 dark:text-slate-100">
                Image Compressor
              </span>
              <span className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                Shrink JPG &amp; WebP
              </span>
            </button>
          </div>
        </div>

        {/* Foreground floating 3D glass bar */}
        <div
          className="glass-surface absolute right-2 -bottom-2 left-6 flex items-center justify-between gap-3 rounded-2xl border border-white/90 bg-white/85 px-4 py-3.5 shadow-2xl shadow-blue-950/15 ring-1 ring-slate-900/5 dark:border-white/20 dark:bg-slate-900/80 dark:shadow-black/60 dark:ring-white/10"
          style={{ transform: 'translateZ(68px)' }}
        >
          <button
            type="button"
            onClick={() => onOpenTool('qr-generator')}
            className="flex items-center gap-3 text-left transition-colors hover:text-blue-600 dark:hover:text-blue-400"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white shadow-sm shadow-blue-600/30 dark:bg-blue-500">
              <QrCode className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">QR Generator</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">PNG &amp; vector SVG</p>
            </div>
          </button>

          <div className="h-7 w-px bg-slate-200 dark:bg-white/10" aria-hidden="true" />

          <button
            type="button"
            onClick={() => onOpenTool('unit-converter')}
            className="flex items-center gap-3 text-left transition-colors hover:text-blue-600 dark:hover:text-blue-400"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200">
              <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-white">Unit Converter</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">8 unit systems</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
}
