import { Play, RefreshCw, X } from 'lucide-react';
import { GameMode, GameSettings, TimeOfDay } from '../game/types';

interface PauseModalProps {
  mode: GameMode;
  settings: GameSettings;
  onUpdateSettings: (next: Partial<GameSettings>) => void;
  onChangeMode: (mode: GameMode) => void;
  onResetWorld: () => void;
  onResume: () => void;
}

const TIME_OPTIONS: { value: TimeOfDay; label: string }[] = [
  { value: 'day', label: 'Day' },
  { value: 'sunset', label: 'Sunset' },
  { value: 'night', label: 'Night' },
  { value: 'cycle', label: 'Auto Cycle' },
];

export function PauseModal({
  mode,
  settings,
  onUpdateSettings,
  onChangeMode,
  onResetWorld,
  onResume,
}: PauseModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-lg rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-6">
        <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/10">
          <h2 className="font-display text-2xl font-bold text-white">
            Game Settings
          </h2>
          <button
            type="button"
            onClick={onResume}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            aria-label="Resume game"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Mode Switch */}
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-2">
              Game Mode
            </label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-800">
              <button
                type="button"
                onClick={() => onChangeMode('arcade')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'arcade'
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Crystal Hunt
              </button>
              <button
                type="button"
                onClick={() => onChangeMode('creative')}
                className={`py-2 px-3 rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'creative'
                    ? 'bg-sky-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Creative Sandbox
              </button>
            </div>
          </div>

          {/* Time of Day */}
          <div>
            <label className="block text-sm font-medium text-slate-200 mb-2">
              Time of Day
            </label>
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-xl bg-slate-800">
              {TIME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onUpdateSettings({ timeOfDay: opt.value })}
                  className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    settings.timeOfDay === opt.value
                      ? 'bg-slate-600 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sensitivity */}
          <div>
            <div className="flex justify-between text-sm mb-1.5">
              <label htmlFor="sens-slider" className="font-medium text-slate-200">
                Look Sensitivity
              </label>
              <span className="text-slate-400 tabular-nums">
                {settings.sensitivity.toFixed(1)}x
              </span>
            </div>
            <input
              id="sens-slider"
              type="range"
              min="0.4"
              max="2.2"
              step="0.1"
              value={settings.sensitivity}
              onChange={(e) =>
                onUpdateSettings({ sensitivity: parseFloat(e.target.value) })
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>

          {/* FOV */}
          <div>
            <div className="flex justify-between text-sm mb-1.5">
              <label htmlFor="fov-slider" className="font-medium text-slate-200">
                Field of View
              </label>
              <span className="text-slate-400 tabular-nums">{settings.fov}°</span>
            </div>
            <input
              id="fov-slider"
              type="range"
              min="60"
              max="100"
              step="2"
              value={settings.fov}
              onChange={(e) =>
                onUpdateSettings({ fov: parseInt(e.target.value, 10) })
              }
              className="w-full accent-amber-500 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 pt-6 mt-6 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              onResetWorld();
              onResume();
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-rose-300 border border-white/10 cursor-pointer whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" />
            New World Seed
          </button>

          <button
            type="button"
            onClick={onResume}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Game
          </button>
        </div>
      </div>
    </div>
  );
}
