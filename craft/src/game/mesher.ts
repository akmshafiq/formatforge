import * as THREE from 'three';
import { getBlockFaceTile, getTileUVRect } from './textures';
import { BLOCK_CATALOG, BlockId } from './types';
import { CHUNK_SIZE, VoxelWorld, WORLD_HEIGHT } from './world';

interface FaceDef {
  dir: [number, number, number];
  corners: [number, number, number][];
  shade: number;
  uAxis: [number, number, number];
  vAxis: [number, number, number];
}

// CCW winding facing outward
const FACES: FaceDef[] = [
  {
    // +Y Top
    dir: [0, 1, 0],
    corners: [
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
      [0, 1, 0],
    ],
    shade: 1.0,
    uAxis: [1, 0, 0],
    vAxis: [0, 0, -1],
  },
  {
    // -Y Bottom
    dir: [0, -1, 0],
    corners: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
    shade: 0.56,
    uAxis: [1, 0, 0],
    vAxis: [0, 0, 1],
  },
  {
    // +X East
    dir: [1, 0, 0],
    corners: [
      [1, 0, 1],
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
    ],
    shade: 0.82,
    uAxis: [0, 0, -1],
    vAxis: [0, 1, 0],
  },
  {
    // -X West
    dir: [-1, 0, 0],
    corners: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
    shade: 0.82,
    uAxis: [0, 0, 1],
    vAxis: [0, 1, 0],
  },
  {
    // +Z South
    dir: [0, 0, 1],
    corners: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
    shade: 0.9,
    uAxis: [1, 0, 0],
    vAxis: [0, 1, 0],
  },
  {
    // -Z North
    dir: [0, 0, -1],
    corners: [
      [1, 0, 0],
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
    ],
    shade: 0.74,
    uAxis: [-1, 0, 0],
    vAxis: [0, 1, 0],
  },
];

function isOccluding(world: VoxelWorld, x: number, y: number, z: number): boolean {
  const b = world.getBlock(x, y, z);
  const meta = BLOCK_CATALOG[b];
  return meta ? meta.solid && !meta.transparent : false;
}

function vertexAO(side1: boolean, side2: boolean, corner: boolean): number {
  if (side1 && side2) return 0.58;
  const occ = (side1 ? 1 : 0) + (side2 ? 1 : 0) + (corner ? 1 : 0);
  if (occ === 0) return 1.0;
  if (occ === 1) return 0.85;
  if (occ === 2) return 0.71;
  return 0.58;
}

class GeometryAccumulator {
  positions: number[] = [];
  normals: number[] = [];
  uvs: number[] = [];
  colors: number[] = [];
  indices: number[] = [];

  pushQuad(
    wx: number,
    wy: number,
    wz: number,
    face: FaceDef,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    aoValues: [number, number, number, number],
    topYOffset = 0,
    tintR = 1,
    tintG = 1,
    tintB = 1
  ) {
    const baseIndex = this.positions.length / 3;
    const { dir, corners, shade } = face;

    const uvOrder: [number, number][] = [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ];

    for (let i = 0; i < 4; i++) {
      const c = corners[i];
      const cy = c[1] === 1 ? 1 + topYOffset : 0;
      this.positions.push(wx + c[0], wy + cy, wz + c[2]);
      this.normals.push(dir[0], dir[1], dir[2]);
      this.uvs.push(uvOrder[i][0], uvOrder[i][1]);

      const light = shade * aoValues[i];
      this.colors.push(light * tintR, light * tintG, light * tintB);
    }

    // Flip quad diagonal based on AO to avoid anisotropic shading artifacts
    if (aoValues[0] + aoValues[2] > aoValues[1] + aoValues[3]) {
      this.indices.push(baseIndex, baseIndex + 1, baseIndex + 2);
      this.indices.push(baseIndex, baseIndex + 2, baseIndex + 3);
    } else {
      this.indices.push(baseIndex + 1, baseIndex + 2, baseIndex + 3);
      this.indices.push(baseIndex + 1, baseIndex + 3, baseIndex);
    }
  }

  toBufferGeometry(): THREE.BufferGeometry | null {
    if (this.indices.length === 0) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uvs, 2));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3));
    geo.setIndex(this.indices);
    geo.computeBoundingSphere();
    return geo;
  }
}

export interface ChunkMeshResult {
  opaqueGeometry: THREE.BufferGeometry | null;
  transparentGeometry: THREE.BufferGeometry | null;
}

export function buildChunkGeometry(
  world: VoxelWorld,
  chunkX: number,
  chunkZ: number
): ChunkMeshResult {
  const opaque = new GeometryAccumulator();
  const trans = new GeometryAccumulator();

  const startX = chunkX * CHUNK_SIZE;
  const startZ = chunkZ * CHUNK_SIZE;

  for (let y = 0; y < WORLD_HEIGHT; y++) {
    for (let dz = 0; dz < CHUNK_SIZE; dz++) {
      const wz = startZ + dz;
      for (let dx = 0; dx < CHUNK_SIZE; dx++) {
        const wx = startX + dx;
        const block = world.getBlock(wx, y, wz);
        if (block === BlockId.AIR) continue;

        const meta = BLOCK_CATALOG[block];
        const isTransparent = meta.transparent;
        const target = isTransparent ? trans : opaque;

        // Water slightly recessed when air is above
        const waterRecess =
          block === BlockId.WATER && world.getBlock(wx, y + 1, wz) === BlockId.AIR
            ? -0.14
            : 0;

        for (let f = 0; f < FACES.length; f++) {
          const face = FACES[f];
          const nx = wx + face.dir[0];
          const ny = y + face.dir[1];
          const nz = wz + face.dir[2];

          const neighbor = world.getBlock(nx, ny, nz);
          const neighborMeta = BLOCK_CATALOG[neighbor];

          if (!isTransparent) {
            if (neighbor !== BlockId.AIR && !neighborMeta.transparent) continue;
          } else {
            // Transparent blocks cull faces against identical transparent blocks (except leaves)
            if (block !== BlockId.LEAVES && neighbor === block) continue;
            if (neighbor !== BlockId.AIR && !neighborMeta.transparent) continue;
          }

          const tile = getBlockFaceTile(block, face.dir[1]);
          const { u0, v0, u1, v1 } = getTileUVRect(tile);

          // Compute corner AO in neighbor plane
          const aoValues: [number, number, number, number] = [1, 1, 1, 1];
          if (!meta.emissive && block !== BlockId.WATER) {
            for (let c = 0; c < 4; c++) {
              const corner = face.corners[c];
              // Direction from block center toward corner in the tangent plane
              const sx = corner[0] === 1 ? 1 : -1;
              const sy = corner[1] === 1 ? 1 : -1;
              const sz = corner[2] === 1 ? 1 : -1;

              let side1 = false;
              let side2 = false;
              let diag = false;

              if (face.dir[1] !== 0) {
                side1 = isOccluding(world, nx + sx, ny, nz);
                side2 = isOccluding(world, nx, ny, nz + sz);
                diag = isOccluding(world, nx + sx, ny, nz + sz);
              } else if (face.dir[0] !== 0) {
                side1 = isOccluding(world, nx, ny + sy, nz);
                side2 = isOccluding(world, nx, ny, nz + sz);
                diag = isOccluding(world, nx, ny + sy, nz + sz);
              } else {
                side1 = isOccluding(world, nx + sx, ny, nz);
                side2 = isOccluding(world, nx, ny + sy, nz);
                diag = isOccluding(world, nx + sx, ny + sy, nz);
              }

              aoValues[c] = vertexAO(side1, side2, diag);
            }
          }

          // Subtle boost for emissive blocks
          const tint = meta.emissive ? 1.15 : 1.0;

          target.pushQuad(
            wx,
            y,
            wz,
            face,
            u0,
            v0,
            u1,
            v1,
            aoValues,
            waterRecess,
            tint,
            tint,
            tint
          );
        }
      }
    }
  }

  return {
    opaqueGeometry: opaque.toBufferGeometry(),
    transparentGeometry: trans.toBufferGeometry(),
  };
}
