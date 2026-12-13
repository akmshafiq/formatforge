import React from 'react';
import { CATEGORIES, TOOLS } from '../data/tools';
import { ToolCategoryId, ToolId } from '../types/tools';
import { withBasePath } from '../utils/routes';

interface FooterProps {
  onSelectCategory: (category: ToolCategoryId) => void;
  onOpenTool: (toolId: ToolId) => void;
  onGoHome: () => void;
}

export function Footer({ onSelectCategory, onOpenTool, onGoHome }: FooterProps) {
  return (
    <footer className="glass-surface border-t border-slate-200/70 bg-white/65 dark:border-white/10 dark:bg-slate-950/75">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-4">
          <div className="md:col-span-1">
            <a
              href={withBasePath('/')}
              onClick={(e) => {
                e.preventDefault();
                onGoHome();
              }}
              className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white"
            >
              Format<span className="text-blue-600 dark:text-blue-400">Forge</span>
            </a>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Everyday file, image, QR, text, and calculation utilities built to run directly in your browser.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Categories</h4>
            <ul className="mt-3 space-y-2 text-sm">
              {CATEGORIES.map((cat) => (
                <li key={cat.id}>
                  <a
                    href={withBasePath(cat.id === 'all' ? '/' : `/category/${cat.id}`)}
                    onClick={(e) => {
                      e.preventDefault();
                      if (cat.id === 'all') onGoHome();
                      else onSelectCategory(cat.id);
                    }}
                    className="text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    {cat.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Files & Media</h4>
            <ul className="mt-3 space-y-2 text-sm">
              {TOOLS.slice(0, 6).map((tool) => (
                <li key={tool.id}>
                  <a
                    href={withBasePath(`/tools/${tool.id}`)}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenTool(tool.id);
                    }}
                    className="text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Text & Calculators</h4>
            <ul className="mt-3 space-y-2 text-sm">
              {TOOLS.slice(6).map((tool) => (
                <li key={tool.id}>
                  <a
                    href={withBasePath(`/tools/${tool.id}`)}
                    onClick={(e) => {
                      e.preventDefault();
                      onOpenTool(tool.id);
                    }}
                    className="text-slate-600 transition-colors hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                  >
                    {tool.name}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-slate-200/70 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center dark:border-white/10 dark:text-slate-400">
          <p>© {new Date().getFullYear()} FormatForge. All processing stays locally in your browser.</p>
          <p>No account required · Zero file uploads to external servers</p>
        </div>
      </div>
    </footer>
  );
}
