import * as THREE from 'three';
import { BlockId } from './types';

// Texture Atlas: 16 columns x 2 rows = 32 tiles of 16x16 pixels (256x32)
export const TILE_SIZE = 16;
export const ATLAS_COLS = 16;
export const ATLAS_ROWS = 2;

export const enum TileIndex {
  GRASS_TOP = 0,
  GRASS_SIDE = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  WOOD_SIDE = 5,
  WOOD_TOP = 6,
  LEAVES = 7,
  PLANKS = 8,
  SAND = 9,
  WATER = 10,
  BRICK = 11,
  GLASS = 12,
  GLOWSTONE = 13,
  GOLD_ORE = 14,
  CRYSTAL_ORE = 15,
  TNT_SIDE = 16,
  TNT_TOP = 17,
  BEDROCK = 18,
}

export function getBlockFaceTile(block: BlockId, faceDirY: number): TileIndex {
  switch (block) {
    case BlockId.GRASS:
      if (faceDirY > 0) return TileIndex.GRASS_TOP;
      if (faceDirY < 0) return TileIndex.DIRT;
      return TileIndex.GRASS_SIDE;
    case BlockId.DIRT:
      return TileIndex.DIRT;
    case BlockId.STONE:
      return TileIndex.STONE;
    case BlockId.COBBLESTONE:
      return TileIndex.COBBLESTONE;
    case BlockId.WOOD_LOG:
      return faceDirY !== 0 ? TileIndex.WOOD_TOP : TileIndex.WOOD_SIDE;
    case BlockId.LEAVES:
      return TileIndex.LEAVES;
    case BlockId.PLANKS:
      return TileIndex.PLANKS;
    case BlockId.SAND:
      return TileIndex.SAND;
    case BlockId.WATER:
      return TileIndex.WATER;
    case BlockId.BRICK:
      return TileIndex.BRICK;
    case BlockId.GLASS:
      return TileIndex.GLASS;
    case BlockId.GLOWSTONE:
      return TileIndex.GLOWSTONE;
    case BlockId.GOLD_ORE:
      return TileIndex.GOLD_ORE;
    case BlockId.CRYSTAL_ORE:
      return TileIndex.CRYSTAL_ORE;
    case BlockId.TNT:
      return faceDirY !== 0 ? TileIndex.TNT_TOP : TileIndex.TNT_SIDE;
    case BlockId.BEDROCK:
      return TileIndex.BEDROCK;
    default:
      return TileIndex.STONE;
  }
}

function hash2D(x: number, y: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function setPixel(
  ctx: CanvasRenderingContext2D,
  tileIndex: TileIndex,
  px: number,
  py: number,
  color: string
) {
  const col = tileIndex % ATLAS_COLS;
  const row = Math.floor(tileIndex / ATLAS_COLS);
  ctx.fillStyle = color;
  ctx.fillRect(col * TILE_SIZE + px, row * TILE_SIZE + py, 1, 1);
}

function fillTile(
  ctx: CanvasRenderingContext2D,
  tileIndex: TileIndex,
  painter: (x: number, y: number, rnd: number) => string
) {
  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      const rnd = hash2D(x, y, tileIndex * 97 + 13);
      setPixel(ctx, tileIndex, x, y, painter(x, y, rnd));
    }
  }
}

export function createVoxelAtlasTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_COLS * TILE_SIZE;
  canvas.height = ATLAS_ROWS * TILE_SIZE;
  const ctx = canvas.getContext('2d')!;

  // Clear transparent
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 0: Grass Top
  fillTile(ctx, TileIndex.GRASS_TOP, (x, y, r) => {
    if (r < 0.18) return '#3f8f34';
    if (r < 0.45) return '#4ea13e';
    if (r < 0.8) return '#5bb347';
    return (x + y) % 3 === 0 ? '#6fc758' : '#4a983b';
  });

  // 1: Grass Side
  fillTile(ctx, TileIndex.GRASS_SIDE, (x, y, r) => {
    const overhang = 3 + ((x * 7 + 3) % 3);
    if (y < overhang) {
      if (y === overhang - 1 && r < 0.5) return '#3e8932';
      return r < 0.4 ? '#4ea13e' : '#5bb347';
    }
    if (r < 0.16) return '#67432a';
    if (r < 0.45) return '#7c5235';
    if (r < 0.85) return '#8b5e3c';
    return '#9b6b46';
  });

  // 2: Dirt
  fillTile(ctx, TileIndex.DIRT, (_x, _y, r) => {
    if (r < 0.16) return '#654129';
    if (r < 0.48) return '#7b5235';
    if (r < 0.84) return '#8b5e3c';
    return '#9b6b46';
  });

  // 3: Stone
  fillTile(ctx, TileIndex.STONE, (x, y, r) => {
    const band = Math.sin((x + y * 0.5) * 0.7) * 0.15;
    const v = r + band;
    if (v < 0.2) return '#676e77';
    if (v < 0.55) return '#7d858f';
    if (v < 0.85) return '#8c949e';
    return '#9da5af';
  });

  // 4: Cobblestone
  fillTile(ctx, TileIndex.COBBLESTONE, (x, y, r) => {
    const mortar =
      y % 5 === 0 ||
      (x + (Math.floor(y / 5) % 2) * 3) % 6 === 0;
    if (mortar) return '#4b5159';
    if (r < 0.3) return '#646b75';
    if (r < 0.7) return '#79818b';
    return '#8e96a0';
  });

  // 5: Wood Side
  fillTile(ctx, TileIndex.WOOD_SIDE, (x, y, r) => {
    const stripe = (x + Math.floor(y / 5)) % 4 === 0;
    if (stripe) return '#4c321d';
    if (r < 0.35) return '#5f3f25';
    if (r < 0.75) return '#6e4a2d';
    return '#7d5635';
  });

  // 6: Wood Top
  fillTile(ctx, TileIndex.WOOD_TOP, (x, y, r) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#553720';
    const dx = Math.abs(x - 7.5);
    const dy = Math.abs(y - 7.5);
    const ring = Math.floor(Math.max(dx, dy));
    if (ring % 2 === 0) return r < 0.4 ? '#b78952' : '#c6985f';
    return '#9c6e3b';
  });

  // 7: Leaves
  fillTile(ctx, TileIndex.LEAVES, (_x, _y, r) => {
    if (r < 0.2) return 'rgba(30, 82, 32, 0.78)';
    if (r < 0.5) return '#2f7a2d';
    if (r < 0.82) return '#429a3b';
    return '#5ab64e';
  });

  // 8: Planks
  fillTile(ctx, TileIndex.PLANKS, (x, y, r) => {
    if (y % 4 === 0) return '#7c5328';
    const seamX = (Math.floor(y / 4) % 2 === 0 ? 7 : 13);
    if (x === seamX) return '#7c5328';
    if (r < 0.3) return '#ab7b46';
    if (r < 0.75) return '#bf8c54';
    return '#ce9c63';
  });

  // 9: Sand
  fillTile(ctx, TileIndex.SAND, (_x, _y, r) => {
    if (r < 0.2) return '#cdb670';
    if (r < 0.6) return '#dfd08e';
    if (r < 0.88) return '#eadca0';
    return '#f4e8b4';
  });

  // 10: Water
  fillTile(ctx, TileIndex.WATER, (x, y, r) => {
    const wave = (x + y * 2) % 8 === 0;
    if (wave && r > 0.4) return 'rgba(186, 230, 253, 0.78)';
    if (r < 0.4) return 'rgba(14, 165, 233, 0.74)';
    return 'rgba(2, 132, 199, 0.74)';
  });

  // 11: Brick
  fillTile(ctx, TileIndex.BRICK, (x, y, r) => {
    if (y % 4 === 0) return '#d6cfc7';
    const offset = Math.floor(y / 4) % 2 === 0 ? 0 : 4;
    if ((x + offset) % 8 === 0) return '#d6cfc7';
    if (r < 0.35) return '#9c3d31';
    if (r < 0.75) return '#b54a3c';
    return '#c55a4b';
  });

  // 12: Glass
  fillTile(ctx, TileIndex.GLASS, (x, y, _r) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return 'rgba(186, 230, 253, 0.92)';
    if ((x === 3 && y === 3) || (x === 4 && y === 3) || (x === 3 && y === 4)) {
      return 'rgba(255, 255, 255, 0.85)';
    }
    if (x + y === 12 && x > 7 && x < 12) return 'rgba(255, 255, 255, 0.65)';
    return 'rgba(125, 211, 252, 0.22)';
  });

  // 13: Glowstone
  fillTile(ctx, TileIndex.GLOWSTONE, (x, y, r) => {
    const border = x === 0 || x === 15 || y === 0 || y === 15;
    if (border) return '#b45309';
    if (r < 0.25) return '#d97706';
    if (r < 0.65) return '#fbbf24';
    return '#fef08a';
  });

  // 14: Gold Ore
  fillTile(ctx, TileIndex.GOLD_ORE, (x, y, r) => {
    const isGold =
      (x >= 3 && x <= 5 && y >= 3 && y <= 5) ||
      (x >= 10 && x <= 12 && y >= 5 && y <= 7) ||
      (x >= 5 && x <= 8 && y >= 10 && y <= 12);
    if (isGold) {
      return r < 0.4 ? '#eab308' : '#fef08a';
    }
    if (r < 0.35) return '#6b7280';
    return '#828a94';
  });

  // 15: Crystal Ore
  fillTile(ctx, TileIndex.CRYSTAL_ORE, (x, y, r) => {
    const isCrystal =
      (x >= 3 && x <= 6 && y >= 4 && y <= 7) ||
      (x >= 9 && x <= 12 && y >= 2 && y <= 5) ||
      (x >= 7 && x <= 11 && y >= 9 && y <= 13);
    if (isCrystal) {
      if (r < 0.35) return '#06b6d4';
      if (r < 0.75) return '#22d3ee';
      return '#cffafe';
    }
    if (r < 0.4) return '#1e293b';
    return '#334155';
  });

  // 16: TNT Side
  fillTile(ctx, TileIndex.TNT_SIDE, (x, y, r) => {
    if (y >= 5 && y <= 10) {
      // White label band with dark pixel "TNT"
      if (y >= 6 && y <= 9) {
        const isLetter =
          // T
          (x === 3 && y === 6) || (x === 4 && y >= 6) || (x === 5 && y === 6) ||
          // N
          (x === 7 && y >= 6) || (x === 8 && y === 7) || (x === 9 && y >= 6) ||
          // T
          (x === 11 && y === 6) || (x === 12 && y >= 6) || (x === 13 && y === 6);
        if (isLetter) return '#18181b';
      }
      return '#f4f4f5';
    }
    if (x % 3 === 0) return '#b91c1c';
    return r < 0.5 ? '#dc2626' : '#ef4444';
  });

  // 17: TNT Top
  fillTile(ctx, TileIndex.TNT_TOP, (x, y, r) => {
    const dist = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    if (dist < 2) return '#18181b';
    if (dist < 4) return '#a1a1aa';
    return r < 0.5 ? '#dc2626' : '#b91c1c';
  });

  // 18: Bedrock
  fillTile(ctx, TileIndex.BEDROCK, (_x, _y, r) => {
    if (r < 0.35) return '#18181b';
    if (r < 0.7) return '#27272a';
    return '#3f3f46';
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.anisotropy = Math.min(4, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function getTileUVRect(tileIndex: TileIndex): {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
} {
  const col = tileIndex % ATLAS_COLS;
  const row = Math.floor(tileIndex / ATLAS_COLS);
  const padU = 0.0005;
  const padV = 0.002;
  const u0 = col / ATLAS_COLS + padU;
  const u1 = (col + 1) / ATLAS_COLS - padU;
  // Canvas row 0 is top of image => V = 1 - row / ATLAS_ROWS
  const v1 = 1 - row / ATLAS_ROWS - padV;
  const v0 = 1 - (row + 1) / ATLAS_ROWS + padV;
  return { u0, v0, u1, v1 };
}
