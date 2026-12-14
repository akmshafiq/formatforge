export enum BlockId {
  AIR = 0,
  GRASS = 1,
  DIRT = 2,
  STONE = 3,
  COBBLESTONE = 4,
  WOOD_LOG = 5,
  LEAVES = 6,
  PLANKS = 7,
  SAND = 8,
  WATER = 9,
  BRICK = 10,
  GLASS = 11,
  GLOWSTONE = 12,
  GOLD_ORE = 13,
  CRYSTAL_ORE = 14,
  TNT = 15,
  BEDROCK = 16,
}

export type GameMode = 'arcade' | 'creative';
export type TimeOfDay = 'day' | 'sunset' | 'night' | 'cycle';

export interface BlockMeta {
  id: BlockId;
  name: string;
  solid: boolean;
  transparent: boolean;
  liquid?: boolean;
  emissive?: boolean;
  hardness: number; // seconds to mine in arcade mode
  breakSound: 'grass' | 'dirt' | 'stone' | 'wood' | 'glass' | 'crystal';
  particleColor: string;
  scoreValue: number;
  iconBg: string;
  iconAccent: string;
}

export const BLOCK_CATALOG: Record<BlockId, BlockMeta> = {
  [BlockId.AIR]: {
    id: BlockId.AIR,
    name: 'Air',
    solid: false,
    transparent: true,
    hardness: 0,
    breakSound: 'dirt',
    particleColor: '#ffffff',
    scoreValue: 0,
    iconBg: '#000000',
    iconAccent: '#000000',
  },
  [BlockId.GRASS]: {
    id: BlockId.GRASS,
    name: 'Grass Block',
    solid: true,
    transparent: false,
    hardness: 0.25,
    breakSound: 'grass',
    particleColor: '#58b347',
    scoreValue: 5,
    iconBg: '#52a343',
    iconAccent: '#825838',
  },
  [BlockId.DIRT]: {
    id: BlockId.DIRT,
    name: 'Dirt',
    solid: true,
    transparent: false,
    hardness: 0.22,
    breakSound: 'dirt',
    particleColor: '#865b3d',
    scoreValue: 5,
    iconBg: '#865b3d',
    iconAccent: '#69442b',
  },
  [BlockId.STONE]: {
    id: BlockId.STONE,
    name: 'Stone',
    solid: true,
    transparent: false,
    hardness: 0.45,
    breakSound: 'stone',
    particleColor: '#878d94',
    scoreValue: 10,
    iconBg: '#7f868f',
    iconAccent: '#5f666f',
  },
  [BlockId.COBBLESTONE]: {
    id: BlockId.COBBLESTONE,
    name: 'Cobblestone',
    solid: true,
    transparent: false,
    hardness: 0.42,
    breakSound: 'stone',
    particleColor: '#727982',
    scoreValue: 10,
    iconBg: '#6c737d',
    iconAccent: '#4b5159',
  },
  [BlockId.WOOD_LOG]: {
    id: BlockId.WOOD_LOG,
    name: 'Oak Log',
    solid: true,
    transparent: false,
    hardness: 0.35,
    breakSound: 'wood',
    particleColor: '#7a5433',
    scoreValue: 15,
    iconBg: '#6d4a2c',
    iconAccent: '#c9a06c',
  },
  [BlockId.LEAVES]: {
    id: BlockId.LEAVES,
    name: 'Oak Leaves',
    solid: true,
    transparent: true,
    hardness: 0.14,
    breakSound: 'grass',
    particleColor: '#3f8f3b',
    scoreValue: 5,
    iconBg: '#398834',
    iconAccent: '#57ad4c',
  },
  [BlockId.PLANKS]: {
    id: BlockId.PLANKS,
    name: 'Oak Planks',
    solid: true,
    transparent: false,
    hardness: 0.3,
    breakSound: 'wood',
    particleColor: '#b98952',
    scoreValue: 10,
    iconBg: '#b98952',
    iconAccent: '#8e6234',
  },
  [BlockId.SAND]: {
    id: BlockId.SAND,
    name: 'Sand',
    solid: true,
    transparent: false,
    hardness: 0.18,
    breakSound: 'dirt',
    particleColor: '#e2cf8d',
    scoreValue: 5,
    iconBg: '#dec882',
    iconAccent: '#c8b06a',
  },
  [BlockId.WATER]: {
    id: BlockId.WATER,
    name: 'Water',
    solid: false,
    transparent: true,
    liquid: true,
    hardness: 99,
    breakSound: 'glass',
    particleColor: '#38bdf8',
    scoreValue: 0,
    iconBg: '#0284c7',
    iconAccent: '#7dd3fc',
  },
  [BlockId.BRICK]: {
    id: BlockId.BRICK,
    name: 'Red Brick',
    solid: true,
    transparent: false,
    hardness: 0.45,
    breakSound: 'stone',
    particleColor: '#b85042',
    scoreValue: 15,
    iconBg: '#b34b3d',
    iconAccent: '#d6cfc7',
  },
  [BlockId.GLASS]: {
    id: BlockId.GLASS,
    name: 'Glass',
    solid: true,
    transparent: true,
    hardness: 0.16,
    breakSound: 'glass',
    particleColor: '#bae6fd',
    scoreValue: 10,
    iconBg: '#7dd3fc',
    iconAccent: '#f0f9ff',
  },
  [BlockId.GLOWSTONE]: {
    id: BlockId.GLOWSTONE,
    name: 'Glowstone',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.25,
    breakSound: 'glass',
    particleColor: '#fbbf24',
    scoreValue: 30,
    iconBg: '#f59e0b',
    iconAccent: '#fef08a',
  },
  [BlockId.GOLD_ORE]: {
    id: BlockId.GOLD_ORE,
    name: 'Gold Ore',
    solid: true,
    transparent: false,
    hardness: 0.55,
    breakSound: 'stone',
    particleColor: '#facc15',
    scoreValue: 75,
    iconBg: '#7f868f',
    iconAccent: '#facc15',
  },
  [BlockId.CRYSTAL_ORE]: {
    id: BlockId.CRYSTAL_ORE,
    name: 'Crystal Ore',
    solid: true,
    transparent: false,
    emissive: true,
    hardness: 0.6,
    breakSound: 'crystal',
    particleColor: '#22d3ee',
    scoreValue: 150,
    iconBg: '#164e63',
    iconAccent: '#22d3ee',
  },
  [BlockId.TNT]: {
    id: BlockId.TNT,
    name: 'TNT Charge',
    solid: true,
    transparent: false,
    hardness: 0.15,
    breakSound: 'wood',
    particleColor: '#ef4444',
    scoreValue: 25,
    iconBg: '#dc2626',
    iconAccent: '#fef2f2',
  },
  [BlockId.BEDROCK]: {
    id: BlockId.BEDROCK,
    name: 'Bedrock',
    solid: true,
    transparent: false,
    hardness: 999,
    breakSound: 'stone',
    particleColor: '#27272a',
    scoreValue: 0,
    iconBg: '#27272a',
    iconAccent: '#3f3f46',
  },
};

export const PLACEABLE_BLOCKS: BlockId[] = [
  BlockId.GRASS,
  BlockId.DIRT,
  BlockId.COBBLESTONE,
  BlockId.STONE,
  BlockId.WOOD_LOG,
  BlockId.PLANKS,
  BlockId.LEAVES,
  BlockId.SAND,
  BlockId.BRICK,
  BlockId.GLASS,
  BlockId.GLOWSTONE,
  BlockId.GOLD_ORE,
  BlockId.CRYSTAL_ORE,
  BlockId.TNT,
];

export const DEFAULT_HOTBAR: BlockId[] = [
  BlockId.GRASS,
  BlockId.COBBLESTONE,
  BlockId.PLANKS,
  BlockId.WOOD_LOG,
  BlockId.BRICK,
  BlockId.GLASS,
  BlockId.GLOWSTONE,
  BlockId.TNT,
  BlockId.CRYSTAL_ORE,
];

export interface CraftingRecipe {
  id: string;
  output: BlockId;
  outputCount: number;
  ingredients: { block: BlockId; count: number }[];
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'planks_from_log',
    output: BlockId.PLANKS,
    outputCount: 4,
    ingredients: [{ block: BlockId.WOOD_LOG, count: 1 }],
  },
  {
    id: 'brick_from_stone',
    output: BlockId.BRICK,
    outputCount: 4,
    ingredients: [
      { block: BlockId.STONE, count: 2 },
      { block: BlockId.DIRT, count: 2 },
    ],
  },
  {
    id: 'glass_from_sand',
    output: BlockId.GLASS,
    outputCount: 4,
    ingredients: [{ block: BlockId.SAND, count: 2 }],
  },
  {
    id: 'glowstone_craft',
    output: BlockId.GLOWSTONE,
    outputCount: 2,
    ingredients: [
      { block: BlockId.GOLD_ORE, count: 1 },
      { block: BlockId.GLASS, count: 1 },
    ],
  },
  {
    id: 'tnt_craft',
    output: BlockId.TNT,
    outputCount: 2,
    ingredients: [
      { block: BlockId.SAND, count: 2 },
      { block: BlockId.GOLD_ORE, count: 1 },
    ],
  },
];

export interface GameSettings {
  sensitivity: number;
  fov: number;
  muted: boolean;
  timeOfDay: TimeOfDay;
}

export interface HudSnapshot {
  mode: GameMode;
  health: number;
  maxHealth: number;
  stamina: number;
  score: number;
  bestScore: number;
  crystalsCollected: number;
  totalCrystals: number;
  blocksMined: number;
  combo: number;
  isFlying: boolean;
  isGrounded: boolean;
  pointerLocked: boolean;
  targetBlock: BlockId | null;
  targetBreakProgress: number;
  hotbar: BlockId[];
  selectedSlot: number;
  inventory: Record<number, number>;
  dayPhaseLabel: string;
  activeBanner: string | null;
  gameOver: boolean;
}
