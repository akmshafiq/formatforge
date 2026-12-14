import { Hammer, X } from 'lucide-react';
import {
  BLOCK_CATALOG,
  BlockId,
  CRAFTING_RECIPES,
  GameMode,
  PLACEABLE_BLOCKS,
} from '../game/types';
import { BlockSwatch } from './BlockSwatch';

interface BlockPaletteModalProps {
  mode: GameMode;
  selectedSlot: number;
  inventory: Record<number, number>;
  onAssignBlock: (slot: number, block: BlockId) => void;
  onCraft: (output: BlockId, count: number, ingredients: { block: BlockId; count: number }[]) => void;
  onClose: () => void;
}

export function BlockPaletteModal({
  mode,
  selectedSlot,
  inventory,
  onAssignBlock,
  onCraft,
  onClose,
}: BlockPaletteModalProps) {
  return (
    <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-3xl rounded-2xl bg-slate-900 border border-white/15 shadow-2xl p-6 max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-white/10">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">
              Block Bag &amp; Crafting Bench
            </h2>
            <p className="text-sm text-slate-300">
              Click any block to equip it in Hotbar Slot {selectedSlot + 1}.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
            aria-label="Close block bag"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Block Grid */}
        <div className="mb-7">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">
            All Blocks
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
            {PLACEABLE_BLOCKS.map((blockId) => {
              const meta = BLOCK_CATALOG[blockId];
              const count = inventory[blockId] ?? 0;
              return (
                <button
                  key={blockId}
                  type="button"
                  onClick={() => {
                    onAssignBlock(selectedSlot, blockId);
                    onClose();
                  }}
                  className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-white/10 text-left transition-colors cursor-pointer"
                >
                  <BlockSwatch block={blockId} size="md" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {meta.name}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {mode === 'creative' ? 'Unlimited' : `${count} owned`}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Crafting Recipes */}
        <div>
          <h3 className="text-sm font-semibold text-slate-200 mb-3 flex items-center gap-2">
            <Hammer className="w-4 h-4 text-amber-400" />
            Quick Crafting Recipes
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CRAFTING_RECIPES.map((recipe) => {
              const outMeta = BLOCK_CATALOG[recipe.output];
              const canCraft =
                mode === 'creative' ||
                recipe.ingredients.every((ing) => (inventory[ing.block] ?? 0) >= ing.count);

              return (
                <div
                  key={recipe.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-800/80 border border-white/10"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <BlockSwatch block={recipe.output} size="md" />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        +{recipe.outputCount} {outMeta.name}
                      </div>
                      <div className="text-xs text-slate-300 truncate">
                        Needs{' '}
                        {recipe.ingredients
                          .map((ing) => `${ing.count} ${BLOCK_CATALOG[ing.block].name}`)
                          .join(' + ')}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canCraft}
                    onClick={() =>
                      onCraft(recipe.output, recipe.outputCount, recipe.ingredients)
                    }
                    className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                      canCraft
                        ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                        : 'bg-slate-700 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    Craft
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
