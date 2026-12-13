import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Clock, Search, X } from 'lucide-react';
import { CATEGORIES, TOOL_BY_ID, TOOLS } from './data/tools';
import { ToolCategoryId, ToolId } from './types/tools';
import { applySeoMetadata } from './utils/seo';
import { stripBasePath, withBasePath } from './utils/routes';
import { Navbar } from './components/Navbar';
import { ToolCard } from './components/ToolCard';
import { ToolWorkspace } from './components/ToolWorkspace';
import { Hero3DStage } from './components/Hero3DStage';
import { Footer } from './components/Footer';

const THEME_STORAGE_KEY = 'formatforge_theme';
const RECENT_STORAGE_KEY = 'formatforge_recent_tools';

interface RouteState {
  category: ToolCategoryId;
  toolId: ToolId | null;
}

function parsePathname(pathname: string): RouteState {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean.startsWith('/tools/')) {
    const slug = clean.slice('/tools/'.length) as ToolId;
    if (slug in TOOL_BY_ID) {
      return { category: TOOL_BY_ID[slug].category, toolId: slug };
    }
  }
  if (clean.startsWith('/category/')) {
    const cat = clean.slice('/category/'.length) as ToolCategoryId;
    if (CATEGORIES.some((c) => c.id === cat)) {
      return { category: cat, toolId: null };
    }
  }
  return { category: 'all', toolId: null };
}

function readInitialTheme(): 'light' | 'dark' {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

function readRecentTools(): ToolId[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is ToolId => typeof id === 'string' && id in TOOL_BY_ID).slice(0, 4);
  } catch {
    return [];
  }
}

export default function App() {
  const [route, setRoute] = useState<RouteState>(() => parsePathname(stripBasePath(window.location.pathname)));
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [recentIds, setRecentIds] = useState<ToolId[]>(readRecentTools);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parsePathname(stripBasePath(window.location.pathname)));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === '/' && !route.toolId) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          e.preventDefault();
          searchInputRef.current?.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [route.toolId]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  useEffect(() => {
    if (route.toolId) {
      const tool = TOOL_BY_ID[route.toolId];
      applySeoMetadata({
        title: tool.seoTitle,
        description: tool.seoDescription,
        path: withBasePath(`/tools/${tool.id}`),
      });
    } else {
      const catMeta = CATEGORIES.find((c) => c.id === route.category) ?? CATEGORIES[0];
      applySeoMetadata({
        title: catMeta.seoTitle,
        description: catMeta.seoDescription,
        path: withBasePath(route.category === 'all' ? '/' : `/category/${route.category}`),
      });
    }
  }, [route]);

  const navigate = (nextRoute: RouteState, path: string) => {
    setRoute(nextRoute);
    const appPath = withBasePath(path);
    if (window.location.pathname !== appPath) {
      window.history.pushState({}, '', appPath);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleOpenTool = (toolId: ToolId) => {
    const tool = TOOL_BY_ID[toolId];
    setRecentIds((prev) => {
      const next = [toolId, ...prev.filter((id) => id !== toolId)].slice(0, 4);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    navigate({ category: tool.category, toolId }, `/tools/${toolId}`);
  };

  const handleSelectCategory = (category: ToolCategoryId) => {
    const path = category === 'all' ? '/' : `/category/${category}`;
    navigate({ category, toolId: null }, path);
  };

  const handleGoHome = () => {
    setSearchQuery('');
    navigate({ category: 'all', toolId: null }, '/');
  };

  const clearRecentTools = () => {
    setRecentIds([]);
    try {
      localStorage.removeItem(RECENT_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCategory = route.category === 'all' || tool.category === route.category;
      if (!matchesCategory) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.categoryLabel.toLowerCase().includes(q) ||
        tool.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [route.category, searchQuery]);

  const recentTools = useMemo(
    () => recentIds.map((id) => TOOL_BY_ID[id]).filter(Boolean),
    [recentIds]
  );

  const activeTool = route.toolId ? TOOL_BY_ID[route.toolId] : null;
  const activeCategoryMeta = CATEGORIES.find((c) => c.id === route.category) ?? CATEGORIES[0];

  return (
    <div className="relative flex min-h-screen flex-col bg-slate-50/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* Ambient architectural grid & refractive light orbs behind glass surfaces */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div className="bg-architectural-grid absolute inset-0 opacity-70 dark:opacity-100" />
        <div className="absolute -top-32 left-[-8%] h-[420px] w-[420px] rounded-full bg-blue-400/20 blur-3xl dark:bg-blue-600/20" />
        <div className="absolute top-24 right-[-6%] h-[380px] w-[380px] rounded-full bg-sky-300/25 blur-3xl dark:bg-sky-500/15" />
        <div className="absolute bottom-[-120px] left-1/3 h-[360px] w-[480px] rounded-full bg-indigo-300/15 blur-3xl dark:bg-indigo-600/15" />
      </div>

      <Navbar
        activeCategory={route.category}
        isToolView={Boolean(activeTool)}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onSelectCategory={handleSelectCategory}
        onGoHome={handleGoHome}
      />

      <main className="flex-1">
        {activeTool ? (
          <ToolWorkspace
            tool={activeTool}
            onGoHome={handleGoHome}
            onSelectCategory={handleSelectCategory}
            onOpenTool={handleOpenTool}
          />
        ) : (
          <>
            {/* Split Hero with 3D Interactive Glass Showcase */}
            <section className="border-b border-slate-200/70 dark:border-white/10">
              <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
                <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
                  <div className="flex flex-col justify-center lg:col-span-7">
                    <p className="text-xs font-semibold tracking-wide text-blue-600 dark:text-blue-400">
                      Browser-first utility suite
                    </p>
                    <h1 className="mt-3 max-w-xl font-display text-3xl font-bold tracking-tight text-slate-900 text-balance sm:text-5xl dark:text-white">
                      {route.category === 'all'
                        ? 'Every everyday file and calculation tool in one place.'
                        : activeCategoryMeta.label}
                    </h1>
                    <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-400">
                      Merge and split PDFs, compress images, generate QR codes, analyze text, and run instant calculations—processed locally on your device.
                    </p>

                    {/* Glass Search Bar */}
                    <div className="mt-8 max-w-xl">
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
                          aria-hidden="true"
                        />
                        <input
                          ref={searchInputRef}
                          type="search"
                          aria-label="Search tools by name"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search tools (e.g. PDF merger, compress, QR, BMI)…"
                          className="glass-surface w-full rounded-xl border border-slate-200/90 bg-white/80 py-3.5 pr-16 pl-11 text-sm text-slate-900 shadow-lg shadow-slate-900/[0.04] ring-1 ring-white/80 outline-none transition-colors placeholder:text-slate-400 focus:border-blue-600 focus:bg-white dark:border-white/15 dark:bg-slate-900/75 dark:text-slate-100 dark:ring-white/5 dark:placeholder:text-slate-500 dark:focus:border-blue-500"
                        />
                        {searchQuery ? (
                          <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            aria-label="Clear search"
                            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                          </button>
                        ) : (
                          <kbd className="pointer-events-none absolute top-1/2 right-3.5 hidden -translate-y-1/2 rounded border border-slate-200 bg-white/90 px-1.5 py-0.5 font-mono text-[11px] text-slate-400 sm:inline-block dark:border-white/15 dark:bg-slate-800">
                            /
                          </kbd>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    <Hero3DStage onOpenTool={handleOpenTool} />
                  </div>
                </div>
              </div>
            </section>

            {/* Recently Used + Category Filter + 3D Glass Tool Grid */}
            <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
              {recentTools.length > 0 && !searchQuery && route.category === 'all' && (
                <div className="mb-10">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                      <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
                      <h2>Recently Used</h2>
                    </div>
                    <button
                      type="button"
                      onClick={clearRecentTools}
                      className="text-xs font-medium text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      Clear history
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {recentTools.map((tool) => (
                      <ToolCard key={`recent-${tool.id}`} tool={tool} onOpenTool={handleOpenTool} />
                    ))}
                  </div>
                </div>
              )}

              {/* Glass Segmented Category Filter */}
              <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div
                  role="tablist"
                  aria-label="Filter tools by category"
                  className="glass-surface flex flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-white/70 p-1 shadow-xs dark:border-white/10 dark:bg-slate-900/65"
                >
                  {CATEGORIES.map((cat) => {
                    const count =
                      cat.id === 'all'
                        ? TOOLS.length
                        : TOOLS.filter((t) => t.category === cat.id).length;
                    const active = route.category === cat.id;

                    return (
                      <button
                        key={cat.id}
                        role="tab"
                        aria-selected={active}
                        type="button"
                        onClick={() => handleSelectCategory(cat.id)}
                        className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-blue-600 text-white shadow-xs dark:bg-blue-500'
                            : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                        }`}
                      >
                        {cat.label} ({count})
                      </button>
                    );
                  })}
                </div>

                <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                  Showing {filteredTools.length} of {TOOLS.length} tools
                </p>
              </div>

              {filteredTools.length > 0 ? (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {filteredTools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} onOpenTool={handleOpenTool} />
                  ))}
                </div>
              ) : (
                <div className="glass-surface rounded-2xl border border-dashed border-slate-300 bg-white/60 px-6 py-14 text-center dark:border-white/15 dark:bg-slate-900/50">
                  <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    No tools matched &ldquo;{searchQuery}&rdquo;
                  </p>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Try another keyword like PDF, resize, QR, word, or BMI.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      handleSelectCategory('all');
                    }}
                    className="mt-5 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700 dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    Reset search and filters
                  </button>
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <Footer
        onSelectCategory={handleSelectCategory}
        onOpenTool={handleOpenTool}
        onGoHome={handleGoHome}
      />
    </div>
  );
}
