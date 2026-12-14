import {
  Backpack,
  Gem,
  Heart,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BLOCK_CATALOG, HudSnapshot } from '../game/types';
import { BlockSwatch } from './BlockSwatch';

interface GameHUDProps {
  hud: HudSnapshot;
  muted: boolean;
  onSelectSlot: (slot: number) => void;
  onOpenPalette: () => void;
  onOpenPause: () => void;
  onToggleMute: () => void;
  onRespawn: () => void;
  onRequestLock: () => void;
}

export function GameHUD({
  hud,
  muted,
  onSelectSlot,
  onOpenPalette,
  onOpenPause,
  onToggleMute,
  onRespawn,
  onRequestLock,
}: GameHUDProps) {
  const activeBlock = hud.hotbar[hud.selectedSlot];
  const activeMeta = BLOCK_CATALOG[activeBlock];

  return (
    <div className="absolute inset-0 z-10 pointer-events-none">
      {/* Top HUD Bar */}
      <div className="flex items-start justify-between p-4 gap-4">
        {/* Top-Left Stats */}
        <div className="pointer-events-auto flex flex-col gap-2 bg-slate-950/85 border border-white/15 rounded-xl px-4 py-3 shadow-lg">
          <div className="flex items-center gap-4 text-sm">
            <div className="flex items-center gap-1.5 font-display font-bold text-amber-300 tabular-nums">
              <span>{hud.score.toLocaleString()}</span>
              <span className="text-xs font-medium text-slate-400">PTS</span>
            </div>
            {hud.combo > 1 && (
              <span className="text-xs font-bold text-orange-400 tabular-nums">
                {hud.combo}x Combo
              </span>
            )}
            <span className="text-slate-600" aria-hidden="true">|</span>
            <div className="flex items-center gap-1.5 text-cyan-300 font-semibold tabular-nums">
              <Gem className="w-4 h-4 shrink-0" />
              <span>
                {hud.crystalsCollected}/{hud.totalCrystals}
              </span>
            </div>
            <span className="text-slate-600" aria-hidden="true">|</span>
            <span className="text-xs text-slate-300 font-medium">
              {hud.mode === 'creative'
                ? hud.isFlying
                  ? 'Creative · Flying'
                  : 'Creative'
                : 'Crystal Hunt'}
              {' · '}
              {hud.dayPhaseLabel}
            </span>
          </div>

          {hud.mode === 'arcade' && (
            <div className="flex items-center gap-4">
              {/* Hearts */}
              <div className="flex items-center gap-1" aria-label={`Health ${hud.health} of ${hud.maxHealth}`}>
                {Array.from({ length: hud.maxHealth }).map((_, idx) => (
                  <Heart
                    key={idx}
                    className={`w-4 h-4 ${
                      idx < hud.health
                        ? 'text-rose-500 fill-rose-500'
                        : 'text-slate-700 fill-slate-800'
                    }`}
                  />
                ))}
              </div>
              {/* Stamina */}
              <div className="w-24 h-2 rounded-full bg-slate-800 overflow-hidden" title="Sprint Stamina">
                <div
                  className="h-full bg-emerald-400 transition-[width] duration-100"
                  style={{ width: `${hud.stamina}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenPalette}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-sm font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Blocks & Crafting (B)"
          >
            <Backpack className="w-4 h-4 text-amber-400" />
            <span>Craft &amp; Blocks (B)</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="p-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 transition-colors cursor-pointer"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            title={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenPause}
            className="p-2.5 rounded-xl bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-slate-200 transition-colors cursor-pointer"
            aria-label="Pause and settings"
            title="Pause / Settings (P)"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dynamic Event Banner */}
      {hud.activeBanner && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg bg-slate-950/90 border border-amber-400/40 text-amber-200 text-sm font-semibold shadow-lg whitespace-nowrap">
          {hud.activeBanner}
        </div>
      )}

      {/* Center Crosshair & Mining Progress */}
      {!hud.gameOver && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex flex-col items-center">
          <div className="relative w-6 h-6 flex items-center justify-center">
            <div className="w-4 h-0.5 bg-white/90 shadow-sm" />
            <div className="absolute w-0.5 h-4 bg-white/90 shadow-sm" />
          </div>
          {hud.targetBreakProgress > 0.05 && (
            <div className="mt-2 w-14 h-1.5 rounded-full bg-slate-950/85 border border-white/20 overflow-hidden">
              <div
                className="h-full bg-amber-400"
                style={{ width: `${Math.min(100, Math.round(hud.targetBreakProgress * 100))}%` }}
              />
            </div>
          )}
        </div>
      )}

      {/* Click-to-Lock Hint when unlocked */}
      {!hud.pointerLocked && !hud.gameOver && (
        <button
          type="button"
          onClick={onRequestLock}
          className="pointer-events-auto absolute top-1/2 left-1/2 translate-y-8 -translate-x-1/2 px-3.5 py-1.5 rounded-lg bg-slate-950/85 hover:bg-slate-900 border border-white/15 text-xs font-medium text-slate-200 cursor-pointer whitespace-nowrap"
        >
          Click world to lock cursor (or drag to look)
        </button>
      )}

      {/* Game Over Overlay */}
      {hud.gameOver && (
        <div className="pointer-events-auto absolute inset-0 bg-slate-950/80 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-slate-900 border border-rose-500/40 p-7 text-center shadow-2xl">
            <h2 className="font-display text-3xl font-bold text-white mb-2">
              Out of Hearts
            </h2>
            <p className="text-slate-300 text-sm mb-5">
              Final Score:{' '}
              <span className="font-bold text-amber-300 tabular-nums">
                {hud.score.toLocaleString()}
              </span>{' '}
              · Best:{' '}
              <span className="font-bold text-white tabular-nums">
                {hud.bestScore.toLocaleString()}
              </span>
            </p>
            <button
              type="button"
              onClick={onRespawn}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-base transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Respawn &amp; Keep Mining
            </button>
          </div>
        </div>
      )}

      {/* Bottom Hotbar */}
      <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-2">
        <div className="px-3 py-1 rounded-md bg-slate-950/85 border border-white/10 text-xs font-medium text-slate-200 whitespace-nowrap">
          {activeMeta.name}
          {hud.targetBlock ? ` · Looking at ${BLOCK_CATALOG[hud.targetBlock].name}` : ''}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5 p-2 rounded-xl bg-slate-950/90 border border-white/15 shadow-2xl">
          {hud.hotbar.map((blockId, idx) => {
            const isSelected = idx === hud.selectedSlot;
            const count = hud.inventory[blockId] ?? 0;
            return (
              <button
                key={`${idx}-${blockId}`}
                type="button"
                onClick={() => onSelectSlot(idx)}
                className={`relative w-12 h-12 rounded-lg flex items-center justify-center transition-transform cursor-pointer ${
                  isSelected
                    ? 'bg-slate-800 ring-2 ring-amber-400 -translate-y-0.5'
                    : 'bg-slate-900/90 hover:bg-slate-800/90 border border-white/10'
                }`}
                title={`${idx + 1}: ${BLOCK_CATALOG[blockId].name}`}
              >
                <span className="absolute top-0.5 left-1 text-[10px] font-semibold text-slate-400 tabular-nums">
                  {idx + 1}
                </span>
                <BlockSwatch block={blockId} size="md" />
                {hud.mode === 'arcade' && (
                  <span
                    className={`absolute bottom-0.5 right-1 text-[10px] font-bold tabular-nums px-1 rounded bg-slate-950/85 ${
                      count > 0 ? 'text-white' : 'text-rose-400'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="text-[11px] text-slate-300/90 bg-slate-950/75 px-3 py-1 rounded-md border border-white/10 whitespace-nowrap">
          LMB Mine / Hit · RMB or E Place · F Detonate TNT · 1-9 Select · P Pause
        </div>
      </div>
    </div>
  );
}
