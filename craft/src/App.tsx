import { useEffect, useRef, useState } from 'react';
import { BlockPaletteModal } from './components/BlockPaletteModal';
import { GameHUD } from './components/GameHUD';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import {
  BlockId,
  DEFAULT_HOTBAR,
  GameMode,
  GameSettings,
  HudSnapshot,
} from './game/types';
import { VoxelEngine } from './game/VoxelEngine';

const SETTINGS_KEY = 'blockforge_settings_v1';

const DEFAULT_SETTINGS: GameSettings = {
  sensitivity: 1.0,
  fov: 76,
  muted: false,
  timeOfDay: 'day',
};

function loadInitialSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

const INITIAL_HUD: HudSnapshot = {
  mode: 'arcade',
  health: 10,
  maxHealth: 10,
  stamina: 100,
  score: 0,
  bestScore: 0,
  crystalsCollected: 0,
  totalCrystals: 12,
  blocksMined: 0,
  combo: 0,
  isFlying: false,
  isGrounded: true,
  pointerLocked: false,
  targetBlock: null,
  targetBreakProgress: 0,
  hotbar: [...DEFAULT_HOTBAR],
  selectedSlot: 0,
  inventory: {},
  dayPhaseLabel: 'Day',
  activeBanner: null,
  gameOver: false,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<VoxelEngine | null>(null);

  const [settings, setSettings] = useState<GameSettings>(loadInitialSettings);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [started, setStarted] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [pauseOpen, setPauseOpen] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new VoxelEngine(
      container,
      settings,
      (snapshot) => setHud(snapshot),
      () => setContextLost(true)
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
    // Mount WebGL canvas once
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keyboard toggles for Block Bag (B / Tab) and Pause (P)
  useEffect(() => {
    if (!started) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyB' || e.code === 'Tab') {
        e.preventDefault();
        setPaletteOpen((prev) => {
          const next = !prev;
          setPauseOpen(false);
          engineRef.current?.setPaused(next);
          if (!next) engineRef.current?.requestPointerLock();
          return next;
        });
      } else if (e.code === 'KeyP' || (e.code === 'Escape' && (paletteOpen || pauseOpen))) {
        e.preventDefault();
        if (paletteOpen) {
          setPaletteOpen(false);
          engineRef.current?.setPaused(false);
          engineRef.current?.requestPointerLock();
        } else {
          setPauseOpen((prev) => {
            const next = !prev;
            engineRef.current?.setPaused(next);
            if (!next) engineRef.current?.requestPointerLock();
            return next;
          });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [started, paletteOpen, pauseOpen]);

  const handleStart = (mode: GameMode) => {
    setStarted(true);
    setPaletteOpen(false);
    setPauseOpen(false);
    engineRef.current?.startGame(mode);
  };

  const handleUpdateSettings = (partial: Partial<GameSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      engineRef.current?.updateSettings(next);
      return next;
    });
  };

  const handleOpenPalette = () => {
    setPauseOpen(false);
    setPaletteOpen(true);
    engineRef.current?.setPaused(true);
  };

  const handleClosePalette = () => {
    setPaletteOpen(false);
    engineRef.current?.setPaused(false);
    engineRef.current?.requestPointerLock();
  };

  const handleOpenPause = () => {
    setPaletteOpen(false);
    setPauseOpen(true);
    engineRef.current?.setPaused(true);
  };

  const handleClosePause = () => {
    setPauseOpen(false);
    engineRef.current?.setPaused(false);
    engineRef.current?.requestPointerLock();
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="w-full h-full" />

      {contextLost && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-slate-950/90 p-6 text-center">
          <div className="max-w-md rounded-2xl bg-slate-900 border border-white/15 p-6">
            <h2 className="font-display text-xl font-bold text-white mb-2">
              Graphics Context Paused
            </h2>
            <p className="text-sm text-slate-300 mb-4">
              Your browser suspended WebGL rendering. Reload the page to restore the 3D world.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm cursor-pointer"
            >
              Reload World
            </button>
          </div>
        </div>
      )}

      {!started && (
        <TitleScreen bestScore={hud.bestScore} onStart={handleStart} />
      )}

      {started && (
        <GameHUD
          hud={hud}
          muted={settings.muted}
          onSelectSlot={(slot) => engineRef.current?.selectSlot(slot)}
          onOpenPalette={handleOpenPalette}
          onOpenPause={handleOpenPause}
          onToggleMute={() => handleUpdateSettings({ muted: !settings.muted })}
          onRespawn={() => engineRef.current?.respawnPlayer()}
          onRequestLock={() => engineRef.current?.requestPointerLock()}
        />
      )}

      {started && paletteOpen && (
        <BlockPaletteModal
          mode={hud.mode}
          selectedSlot={hud.selectedSlot}
          inventory={hud.inventory}
          onAssignBlock={(slot, block: BlockId) =>
            engineRef.current?.assignHotbarSlot(slot, block)
          }
          onCraft={(output, count, ingredients) =>
            engineRef.current?.craftRecipe(output, count, ingredients)
          }
          onClose={handleClosePalette}
        />
      )}

      {started && pauseOpen && (
        <PauseModal
          mode={hud.mode}
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onChangeMode={(mode) => engineRef.current?.setMode(mode)}
          onResetWorld={() => engineRef.current?.resetWorld()}
          onResume={handleClosePause}
        />
      )}
    </div>
  );
}
