import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { TOOLS } from '../data/tools';
import { ToolCategoryId, ToolDefinition, ToolId } from '../types/tools';
import { ToolIcon } from './ToolIcon';
import { ToolCard } from './ToolCard';
import { withBasePath } from '../utils/routes';
import { PdfMergerTool } from './tools/PdfMergerTool';
import { PdfSplitterTool } from './tools/PdfSplitterTool';
import { ImageToPdfTool } from './tools/ImageToPdfTool';
import { ImageCompressorTool } from './tools/ImageCompressorTool';
import { ImageResizerTool } from './tools/ImageResizerTool';
import { QrGeneratorTool } from './tools/QrGeneratorTool';
import { WordCounterTool } from './tools/WordCounterTool';
import { CharacterCounterTool } from './tools/CharacterCounterTool';
import { AgeCalculatorTool } from './tools/AgeCalculatorTool';
import { PercentageCalculatorTool } from './tools/PercentageCalculatorTool';
import { BmiCalculatorTool } from './tools/BmiCalculatorTool';
import { UnitConverterTool } from './tools/UnitConverterTool';

interface ToolWorkspaceProps {
  tool: ToolDefinition;
  onGoHome: () => void;
  onSelectCategory: (category: ToolCategoryId) => void;
  onOpenTool: (toolId: ToolId) => void;
}

function renderToolComponent(id: ToolId) {
  switch (id) {
    case 'pdf-merger':
      return <PdfMergerTool />;
    case 'pdf-splitter':
      return <PdfSplitterTool />;
    case 'image-to-pdf':
      return <ImageToPdfTool />;
    case 'image-compressor':
      return <ImageCompressorTool />;
    case 'image-resizer':
      return <ImageResizerTool />;
    case 'qr-generator':
      return <QrGeneratorTool />;
    case 'word-counter':
      return <WordCounterTool />;
    case 'character-counter':
      return <CharacterCounterTool />;
    case 'age-calculator':
      return <AgeCalculatorTool />;
    case 'percentage-calculator':
      return <PercentageCalculatorTool />;
    case 'bmi-calculator':
      return <BmiCalculatorTool />;
    case 'unit-converter':
      return <UnitConverterTool />;
  }
}

export function ToolWorkspace({
  tool,
  onGoHome,
  onSelectCategory,
  onOpenTool,
}: ToolWorkspaceProps) {
  const relatedTools = TOOLS.filter((t) => t.category === tool.category && t.id !== tool.id).slice(0, 3);

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <a
            href={withBasePath('/')}
            onClick={(e) => {
              e.preventDefault();
              onGoHome();
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400"
          >
            All Tools
          </a>
          <span aria-hidden="true">/</span>
          <a
            href={withBasePath(`/category/${tool.category}`)}
            onClick={(e) => {
              e.preventDefault();
              onSelectCategory(tool.category);
            }}
            className="hover:text-blue-600 dark:hover:text-blue-400"
          >
            {tool.categoryLabel}
          </a>
          <span aria-hidden="true">/</span>
          <span className="font-medium text-slate-900 dark:text-slate-100">{tool.name}</span>
        </nav>

        <button
          type="button"
          onClick={onGoHome}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Back to all tools</span>
        </button>
      </div>

      <div className="glass-surface rounded-2xl border border-slate-200/80 bg-white/80 p-6 shadow-xl shadow-slate-900/[0.05] ring-1 ring-white/80 sm:p-8 dark:border-white/10 dark:bg-slate-900/70 dark:shadow-black/40 dark:ring-white/[0.04]">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200/80 pb-6 sm:flex-row sm:items-center dark:border-white/10">
          <div className="flex items-start gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-200/80 bg-white/90 text-blue-600 shadow-sm shadow-slate-900/5 dark:border-white/15 dark:bg-slate-800/90 dark:text-blue-400">
              <ToolIcon name={tool.iconName} className="h-6 w-6" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {tool.name}
              </h1>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{tool.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-slate-500 shrink-0 dark:text-slate-400">
            <ShieldCheck className="h-4 w-4 text-blue-600 dark:text-blue-400" aria-hidden="true" />
            <span>Runs locally in browser</span>
          </div>
        </div>

        {renderToolComponent(tool.id)}
      </div>

      {relatedTools.length > 0 && (
        <div className="mt-14">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
            More in {tool.categoryLabel}
          </h2>
          <div className="mt-4 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {relatedTools.map((rel) => (
              <ToolCard key={rel.id} tool={rel} onOpenTool={onOpenTool} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
