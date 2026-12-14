import { Compass, Hammer, Play, Sparkles, Trophy } from 'lucide-react';
import { GameMode } from '../game/types';

interface TitleScreenProps {
  bestScore: number;
  onStart: (mode: GameMode) => void;
}

export function TitleScreen({ bestScore, onStart }: TitleScreenProps) {
  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/45">
      <div className="w-full max-w-2xl rounded-2xl bg-slate-950/92 border border-white/15 shadow-2xl p-7 md:p-9">
        <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4 mb-6">
          <div className="flex items-center gap-3 text-xs font-medium text-slate-300">
            <span>3D Voxel Sandbox</span>
            <span aria-hidden="true">·</span>
            <span>Browser Edition</span>
          </div>
          {bestScore > 0 && (
            <div className="flex items-center gap-2 text-amber-300 text-sm font-semibold tabular-nums">
              <Trophy className="w-4 h-4 shrink-0" />
              <span>Best {bestScore.toLocaleString()}</span>
            </div>
          )}
        </div>

        <h1 className="font-display text-4xl md:text-5xl font-bold tracking-tight text-white mb-3 text-balance">
          BlockForge Craft
        </h1>
        <p className="text-slate-300 text-base leading-relaxed mb-7 max-w-xl">
          Mine ores, build forts, detonate TNT, and hunt glowing Crystal Cores across a live 3D voxel island.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
          <button
            type="button"
            onClick={() => onStart('arcade')}
            className="group flex flex-col items-start text-left p-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
          >
            <div className="flex items-center justify-between w-full mb-2">
              <span className="font-display text-xl font-bold flex items-center gap-2 whitespace-nowrap">
                <Play className="w-5 h-5 fill-current" />
                Crystal Hunt
              </span>
              <Sparkles className="w-5 h-5 opacity-80" />
            </div>
            <p className="text-sm text-slate-900/85 font-medium leading-snug">
              Arcade survival mode. Collect 12 crystals, craft TNT, and battle voxel slimes &amp; golems.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onStart('creative')}
            className="group flex flex-col items-start text-left p-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white border border-white/15 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <div className="flex items-center justify-between w-full mb-2">
              <span className="font-display text-xl font-bold flex items-center gap-2 whitespace-nowrap">
                <Hammer className="w-5 h-5 text-sky-400" />
                Creative Sandbox
              </span>
              <Compass className="w-5 h-5 text-sky-400" />
            </div>
            <p className="text-sm text-slate-300 leading-snug">
              Unlimited blocks, instant mining, and free flight (double-tap Space) to build anything.
            </p>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5 border-t border-white/10 text-xs text-slate-300">
          <div>
            <span className="block font-semibold text-white mb-0.5">Move &amp; Sprint</span>
            <span>WASD + Shift</span>
          </div>
          <div>
            <span className="block font-semibold text-white mb-0.5">Mine / Hit</span>
            <span>Left Click</span>
          </div>
          <div>
            <span className="block font-semibold text-white mb-0.5">Place Block</span>
            <span>Right Click or E</span>
          </div>
          <div>
            <span className="block font-semibold text-white mb-0.5">Craft &amp; TNT</span>
            <span>B Bag · F Detonate</span>
          </div>
        </div>
      </div>
    </div>
  );
}
