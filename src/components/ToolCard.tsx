import React, { useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { ToolDefinition } from '../types/tools';
import { withBasePath } from '../utils/routes';
import { ToolIcon } from './ToolIcon';

interface ToolCardProps {
  tool: ToolDefinition;
  onOpenTool: (toolId: ToolDefinition['id']) => void;
}

export function ToolCard({ tool, onOpenTool }: ToolCardProps) {
  const cardRef = useRef<HTMLAnchorElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, px: 50, py: 50, active: false });

  const handlePointerMove = (e: React.PointerEvent<HTMLAnchorElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: Number(((0.5 - y) * 8).toFixed(2)),
      ry: Number(((x - 0.5) * 8).toFixed(2)),
      px: Math.round(x * 100),
      py: Math.round(y * 100),
      active: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, px: 50, py: 50, active: false });
  };

  return (
    <a
      ref={cardRef}
      href={withBasePath(`/tools/${tool.id}`)}
      onClick={(e) => {
        e.preventDefault();
        onOpenTool(tool.id);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: tilt.active
          ? `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateY(-3px)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)',
      }}
      className="glass-surface tilt-3d-disabled group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white/75 p-6 text-left shadow-lg shadow-slate-900/[0.04] ring-1 ring-white/80 transition-[transform,border-color,box-shadow,background-color] duration-150 ease-out hover:border-blue-300/90 hover:bg-white/90 hover:shadow-xl hover:shadow-blue-900/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-slate-900/65 dark:shadow-black/30 dark:ring-white/[0.04] dark:hover:border-blue-500/50 dark:hover:bg-slate-900/85"
    >
      {/* Subtle cursor-tracked glass specular sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
        style={{
          background: `radial-gradient(280px circle at ${tilt.px}% ${tilt.py}%, rgba(59, 130, 246, 0.10), transparent 65%)`,
        }}
      />

      <div className="relative z-10">
        <div className="mb-4 flex items-center justify-between gap-4">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-blue-600 shadow-sm shadow-slate-900/5 transition-transform duration-150 group-hover:-translate-y-0.5 group-hover:border-blue-200 group-hover:bg-blue-50/90 dark:border-white/15 dark:bg-slate-800/90 dark:text-blue-400 dark:shadow-black/30 dark:group-hover:border-blue-700/60 dark:group-hover:bg-blue-950/60">
            <ToolIcon name={tool.iconName} className="h-5 w-5" />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {tool.categoryLabel}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {tool.processingLabel}
          </span>
        </div>

        <h3 className="font-display text-lg font-semibold tracking-tight text-slate-900 transition-colors group-hover:text-blue-600 dark:text-slate-100 dark:group-hover:text-blue-400">
          {tool.name}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {tool.description}
        </p>
      </div>

      <div className="relative z-10 mt-5 flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400">
        <span>Open tool</span>
        <ArrowRight
          className="h-3.5 w-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </div>
    </a>
  );
}
