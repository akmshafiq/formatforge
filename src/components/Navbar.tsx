import React, { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { CATEGORIES } from '../data/tools';
import { ToolCategoryId } from '../types/tools';
import { withBasePath } from '../utils/routes';

interface NavbarProps {
  activeCategory: ToolCategoryId;
  isToolView: boolean;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectCategory: (category: ToolCategoryId) => void;
  onGoHome: () => void;
}

export function Navbar({
  activeCategory,
  isToolView,
  theme,
  onToggleTheme,
  onSelectCategory,
  onGoHome,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = (category: ToolCategoryId) => {
    setMobileMenuOpen(false);
    if (category === 'all') {
      onGoHome();
    } else {
      onSelectCategory(category);
    }
  };

  return (
    <header className="glass-surface sticky top-0 z-30 border-b border-slate-200/70 bg-white/75 dark:border-white/10 dark:bg-slate-950/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href={withBasePath('/')}
          onClick={(e) => {
            e.preventDefault();
            handleNavClick('all');
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 dark:text-white"
        >
          Format<span className="text-blue-600 dark:text-blue-400">Forge</span>
        </a>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav aria-label="Primary categories" className="hidden md:flex items-center gap-6">
          {CATEGORIES.map((cat) => {
            const isActive = !isToolView && activeCategory === cat.id;
            return (
              <a
                key={cat.id}
                href={withBasePath(cat.id === 'all' ? '/' : `/category/${cat.id}`)}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(cat.id);
                }}
                className={`text-sm font-medium whitespace-nowrap shrink-0 transition-colors underline-offset-8 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 ${
                  isActive
                    ? 'text-blue-600 underline dark:text-blue-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                {cat.navLabel}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action (Dark Mode Toggle) + mobile menu trigger */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200/80 bg-white/80 px-3.5 py-2 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 shadow-xs transition-colors hover:border-slate-300 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>Light mode</span>
              </>
            ) : (
              <>
                <Moon className="h-4 w-4 text-slate-600" aria-hidden="true" />
                <span>Dark mode</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200/80 bg-white/80 text-slate-700 md:hidden hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:border-white/10 dark:bg-slate-900/80 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Mobile categories"
          className="glass-surface border-t border-slate-200/70 bg-white/90 px-4 py-3 md:hidden dark:border-white/10 dark:bg-slate-950/90"
        >
          <div className="flex flex-col gap-1">
            {CATEGORIES.map((cat) => {
              const isActive = !isToolView && activeCategory === cat.id;
              return (
                <a
                  key={cat.id}
                  href={withBasePath(cat.id === 'all' ? '/' : `/category/${cat.id}`)}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(cat.id);
                  }}
                  className={`rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-50/90 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300'
                      : 'text-slate-700 hover:bg-slate-100/80 dark:text-slate-300 dark:hover:bg-slate-900'
                  }`}
                >
                  {cat.label}
                </a>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
