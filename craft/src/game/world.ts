import * as THREE from 'three';
import { BLOCK_CATALOG, BlockId } from './types';

export const CHUNK_SIZE = 16;
export const CHUNK_COUNT_X = 4; // 64 blocks wide
export const CHUNK_COUNT_Z = 4; // 64 blocks deep
export const WORLD_WIDTH = CHUNK_SIZE * CHUNK_COUNT_X;
export const WORLD_DEPTH = CHUNK_SIZE * CHUNK_COUNT_Z;
export const WORLD_HEIGHT = 32;
export const WATER_LEVEL = 7;

export interface RaycastHit {
  bx: number;
  by: number;
  bz: number;
  nx: number;
  ny: number;
  nz: number;
  block: BlockId;
  distance: number;
}

function hashFloat(x: number, z: number, seed: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(z, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothNoise2D(x: number, z: number, seed: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);

  const a = hashFloat(ix, iz, seed);
  const b = hashFloat(ix + 1, iz, seed);
  const c = hashFloat(ix, iz + 1, seed);
  const d = hashFloat(ix + 1, iz + 1, seed);

  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x: number, z: number, seed: number): number {
  let val = 0;
  let amp = 0.55;
  let freq = 0.045;
  for (let i = 0; i < 4; i++) {
    val += amp * smoothNoise2D(x * freq, z * freq, seed + i * 71);
    freq *= 2.05;
    amp *= 0.48;
  }
  return val;
}

export class VoxelWorld {
  readonly data: Uint8Array;
  readonly seed: number;
  readonly crystalSpots: { x: number; y: number; z: number }[] = [];

  constructor(seed: number) {
    this.seed = seed;
    this.data = new Uint8Array(WORLD_WIDTH * WORLD_HEIGHT * WORLD_DEPTH);
    this.generate();
  }

  private index(x: number, y: number, z: number): number {
    return (y * WORLD_DEPTH + z) * WORLD_WIDTH + x;
  }

  inBounds(x: number, y: number, z: number): boolean {
    return x >= 0 && x < WORLD_WIDTH && y >= 0 && y < WORLD_HEIGHT && z >= 0 && z < WORLD_DEPTH;
  }

  getBlock(x: number, y: number, z: number): BlockId {
    if (x < 0 || x >= WORLD_WIDTH || z < 0 || z >= WORLD_DEPTH) {
      return y <= WATER_LEVEL ? BlockId.BEDROCK : BlockId.AIR;
    }
    if (y < 0) return BlockId.BEDROCK;
    if (y >= WORLD_HEIGHT) return BlockId.AIR;
    return this.data[this.index(x, y, z)] as BlockId;
  }

  setBlock(x: number, y: number, z: number, block: BlockId): boolean {
    if (!this.inBounds(x, y, z)) return false;
    this.data[this.index(x, y, z)] = block;
    return true;
  }

  isSolid(x: number, y: number, z: number): boolean {
    const b = this.getBlock(x, y, z);
    return BLOCK_CATALOG[b]?.solid ?? false;
  }

  getSurfaceY(x: number, z: number): number {
    const cx = Math.max(0, Math.min(WORLD_WIDTH - 1, Math.floor(x)));
    const cz = Math.max(0, Math.min(WORLD_DEPTH - 1, Math.floor(z)));
    for (let y = WORLD_HEIGHT - 1; y >= 0; y--) {
      const b = this.getBlock(cx, y, cz);
      if (b !== BlockId.AIR && b !== BlockId.LEAVES && b !== BlockId.WATER) {
        return y + 1;
      }
    }
    return 10;
  }

  private generate() {
    const centerX = WORLD_WIDTH / 2;
    const centerZ = WORLD_DEPTH / 2;

    // 1. Base terrain & ores
    for (let z = 0; z < WORLD_DEPTH; z++) {
      for (let x = 0; x < WORLD_WIDTH; x++) {
        const dx = (x - centerX) / (WORLD_WIDTH * 0.5);
        const dz = (z - centerZ) / (WORLD_DEPTH * 0.5);
        const radial = Math.sqrt(dx * dx + dz * dz);

        const n = fbm2D(x + 100, z + 100, this.seed);
        const ridge = smoothNoise2D(x * 0.09, z * 0.09, this.seed + 555);
        // Gentle central meadow + raised outer scenic ridges + coastal pond drop
        let height = Math.floor(7 + n * 10 + (ridge > 0.68 ? (ridge - 0.68) * 18 : 0));
        // Pond basin near center-east
        const pondDist = Math.hypot(x - (centerX + 10), z - (centerZ - 6));
        if (pondDist < 7.5) {
          height = Math.min(height, Math.floor(4 + pondDist * 0.45));
        }
        // Taper near world edge into water moat
        if (radial > 0.88) {
          height = Math.max(3, Math.floor(height - (radial - 0.88) * 28));
        }
        height = Math.max(3, Math.min(WORLD_HEIGHT - 8, height));

        for (let y = 0; y < WORLD_HEIGHT; y++) {
          if (y === 0) {
            this.setBlock(x, y, z, BlockId.BEDROCK);
          } else if (y < height - 3) {
            const oreRoll = hashFloat(x * 13 + y, z * 17 + y, this.seed + y * 31);
            if (y <= 5 && oreRoll > 0.945) {
              this.setBlock(x, y, z, BlockId.CRYSTAL_ORE);
            } else if (oreRoll > 0.91) {
              this.setBlock(x, y, z, BlockId.GOLD_ORE);
            } else {
              this.setBlock(x, y, z, BlockId.STONE);
            }
          } else if (y < height) {
            this.setBlock(x, y, z, height <= WATER_LEVEL + 1 ? BlockId.SAND : BlockId.DIRT);
          } else if (y === height) {
            if (height <= WATER_LEVEL + 1) {
              this.setBlock(x, y, z, BlockId.SAND);
            } else if (height > 15) {
              this.setBlock(x, y, z, BlockId.STONE);
            } else {
              this.setBlock(x, y, z, BlockId.GRASS);
            }
          } else if (y <= WATER_LEVEL) {
            this.setBlock(x, y, z, BlockId.WATER);
          }
        }
      }
    }

    // 2. Spawn Pad & Starter Landmark Ruins near center
    const sx = Math.floor(centerX);
    const sz = Math.floor(centerZ);
    const spawnSurface = this.getSurfaceY(sx, sz);
    for (let dz = -2; dz <= 2; dz++) {
      for (let dx = -2; dx <= 2; dx++) {
        const px = sx + dx;
        const pz = sz + dz;
        for (let y = spawnSurface; y < spawnSurface + 5; y++) {
          this.setBlock(px, y, pz, BlockId.AIR);
        }
        const isBorder = Math.abs(dx) === 2 || Math.abs(dz) === 2;
        this.setBlock(px, spawnSurface - 1, pz, isBorder ? BlockId.COBBLESTONE : BlockId.PLANKS);
      }
    }
    // Corner glowstone pillars at spawn
    this.setBlock(sx - 2, spawnSurface, sz - 2, BlockId.GLOWSTONE);
    this.setBlock(sx + 2, spawnSurface, sz + 2, BlockId.GLOWSTONE);

    // 3. Oak Trees
    for (let z = 5; z < WORLD_DEPTH - 5; z += 4) {
      for (let x = 5; x < WORLD_WIDTH - 5; x += 4) {
        if (Math.hypot(x - sx, z - sz) < 7) continue;
        const r = hashFloat(x, z, this.seed + 901);
        if (r < 0.72) continue;

        const tx = x + Math.floor((r * 100) % 2);
        const tz = z + Math.floor((r * 1000) % 2);
        const ty = this.getSurfaceY(tx, tz);
        const ground = this.getBlock(tx, ty - 1, tz);
        if (ground !== BlockId.GRASS || ty > WORLD_HEIGHT - 8) continue;

        const trunkH = 3 + (Math.floor(r * 30) % 3);
        for (let i = 0; i < trunkH; i++) {
          this.setBlock(tx, ty + i, tz, BlockId.WOOD_LOG);
        }
        const leafBase = ty + trunkH - 1;
        for (let ly = 0; ly <= 2; ly++) {
          const rad = ly === 2 ? 1 : 2;
          for (let ldz = -rad; ldz <= rad; ldz++) {
            for (let ldx = -rad; ldx <= rad; ldx++) {
              if (Math.abs(ldx) === rad && Math.abs(ldz) === rad && ly !== 0) continue;
              if (ldx === 0 && ldz === 0 && ly === 0) continue;
              if (this.getBlock(tx + ldx, leafBase + ly, tz + ldz) === BlockId.AIR) {
                this.setBlock(tx + ldx, leafBase + ly, tz + ldz, BlockId.LEAVES);
              }
            }
          }
        }
      }
    }

    // 4. Crystal Shrines & TNT caches scattered across the world
    const shrineOffsets = [
      [14, 14],
      [-15, 12],
      [16, -15],
      [-16, -14],
      [0, 20],
      [0, -20],
      [21, 0],
      [-21, 0],
      [9, 18],
      [-11, -18],
      [19, 9],
      [-19, -8],
    ];

    shrineOffsets.forEach(([ox, oz], idx) => {
      const cx = Math.max(4, Math.min(WORLD_WIDTH - 5, sx + ox));
      const cz = Math.max(4, Math.min(WORLD_DEPTH - 5, sz + oz));
      const cy = Math.max(WATER_LEVEL + 1, this.getSurfaceY(cx, cz));

      // Pedestal
      this.setBlock(cx, cy - 1, cz, BlockId.COBBLESTONE);
      if (idx % 3 === 0) {
        this.setBlock(cx + 1, cy, cz, BlockId.TNT);
      }
      if (idx % 2 === 0) {
        this.setBlock(cx, cy, cz, BlockId.CRYSTAL_ORE);
        this.crystalSpots.push({ x: cx + 0.5, y: cy + 1.4, z: cz + 0.5 });
      } else {
        this.setBlock(cx, cy, cz, BlockId.GLOWSTONE);
        this.crystalSpots.push({ x: cx + 0.5, y: cy + 1.4, z: cz + 0.5 });
      }
    });
  }

  // Fast 3D DDA voxel raycast
  raycast(origin: THREE.Vector3, dir: THREE.Vector3, maxDist = 6.5): RaycastHit | null {
    let bx = Math.floor(origin.x);
    let by = Math.floor(origin.y);
    let bz = Math.floor(origin.z);

    const stepX = dir.x >= 0 ? 1 : -1;
    const stepY = dir.y >= 0 ? 1 : -1;
    const stepZ = dir.z >= 0 ? 1 : -1;

    const tDeltaX = dir.x !== 0 ? Math.abs(1 / dir.x) : 1e9;
    const tDeltaY = dir.y !== 0 ? Math.abs(1 / dir.y) : 1e9;
    const tDeltaZ = dir.z !== 0 ? Math.abs(1 / dir.z) : 1e9;

    let tMaxX = dir.x !== 0 ? ((stepX > 0 ? bx + 1 - origin.x : origin.x - bx) * tDeltaX) : 1e9;
    let tMaxY = dir.y !== 0 ? ((stepY > 0 ? by + 1 - origin.y : origin.y - by) * tDeltaY) : 1e9;
    let tMaxZ = dir.z !== 0 ? ((stepZ > 0 ? bz + 1 - origin.z : origin.z - bz) * tDeltaZ) : 1e9;

    let dist = 0;
    let nx = 0;
    let ny = 0;
    let nz = 0;

    for (let i = 0; i < 64; i++) {
      if (dist > maxDist) return null;
      const block = this.getBlock(bx, by, bz);
      if (block !== BlockId.AIR && block !== BlockId.WATER && this.inBounds(bx, by, bz)) {
        return { bx, by, bz, nx, ny, nz, block, distance: dist };
      }

      if (tMaxX < tMaxY) {
        if (tMaxX < tMaxZ) {
          bx += stepX;
          dist = tMaxX;
          tMaxX += tDeltaX;
          nx = -stepX;
          ny = 0;
          nz = 0;
        } else {
          bz += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      } else {
        if (tMaxY < tMaxZ) {
          by += stepY;
          dist = tMaxY;
          tMaxY += tDeltaY;
          nx = 0;
          ny = -stepY;
          nz = 0;
        } else {
          bz += stepZ;
          dist = tMaxZ;
          tMaxZ += tDeltaZ;
          nx = 0;
          ny = 0;
          nz = -stepZ;
        }
      }
    }
    return null;
  }
}
