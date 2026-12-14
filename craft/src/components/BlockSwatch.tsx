import { BLOCK_CATALOG, BlockId } from '../game/types';

interface BlockSwatchProps {
  block: BlockId;
  size?: 'sm' | 'md' | 'lg';
}

export function BlockSwatch({ block, size = 'md' }: BlockSwatchProps) {
  const meta = BLOCK_CATALOG[block];
  const dim =
    size === 'sm' ? 'w-6 h-6' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';

  return (
    <div
      className={`${dim} relative rounded-sm overflow-hidden border border-black/40 shadow-inner shrink-0`}
      style={{ backgroundColor: meta.iconBg }}
      aria-hidden="true"
    >
      {/* Top highlight band */}
      <div
        className="absolute inset-x-0 top-0 h-2.5 opacity-90"
        style={{ backgroundColor: meta.iconAccent }}
      />
      {/* Special block details */}
      {block === BlockId.TNT && (
        <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-3 bg-zinc-100 flex items-center justify-center">
          <span className="text-[7px] font-bold tracking-tighter text-zinc-900 leading-none">
            TNT
          </span>
        </div>
      )}
      {(block === BlockId.GOLD_ORE || block === BlockId.CRYSTAL_ORE) && (
        <>
          <div
            className="absolute w-2 h-2 top-1.5 left-1.5 rounded-[1px]"
            style={{ backgroundColor: meta.iconAccent }}
          />
          <div
            className="absolute w-1.5 h-1.5 bottom-1.5 right-1.5 rounded-[1px]"
            style={{ backgroundColor: meta.iconAccent }}
          />
        </>
      )}
      {block === BlockId.GLASS && (
        <div className="absolute inset-0.5 border border-sky-200/90 bg-sky-300/20" />
      )}
      {block === BlockId.GLOWSTONE && (
        <div className="absolute inset-1.5 bg-amber-200/80 rounded-[1px]" />
      )}
    </div>
  );
}
