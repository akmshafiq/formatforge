import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { voxelAudio } from './audio';
import {
  createCrystalEntity,
  createGolemMob,
  createSlimeMob,
  createViewModelGroup,
  CrystalEntity,
  DebrisParticlePool,
  MobEntity,
  PrimedTNT,
} from './entities';
import { buildChunkGeometry } from './mesher';
import { createVoxelAtlasTexture } from './textures';
import {
  BLOCK_CATALOG,
  BlockId,
  DEFAULT_HOTBAR,
  GameMode,
  GameSettings,
  HudSnapshot,
} from './types';
import {
  CHUNK_COUNT_X,
  CHUNK_COUNT_Z,
  CHUNK_SIZE,
  RaycastHit,
  VoxelWorld,
  WATER_LEVEL,
  WORLD_DEPTH,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './world';

const _vec3 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _sunColor = new THREE.Color();

const STORAGE_BEST_SCORE = 'blockforge_best_score_v1';
const STORAGE_WORLD_DIFFS = 'blockforge_world_diffs_v1';
const PLAYER_RADIUS = 0.28;
const PLAYER_HEIGHT = 1.72;
const PLAYER_EYE_HEIGHT = 1.52;

interface ChunkMeshes {
  opaque: THREE.Mesh | null;
  transparent: THREE.Mesh | null;
}

export class VoxelEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private atlasTexture: THREE.CanvasTexture;
  private opaqueMaterial: THREE.MeshStandardMaterial;
  private transparentMaterial: THREE.MeshStandardMaterial;

  private world: VoxelWorld;
  private chunkMap = new Map<string, ChunkMeshes>();
  private blockDiffs = new Map<string, BlockId>();

  private targetOutline: THREE.LineSegments;
  private viewModel: {
    root: THREE.Group;
    heldBlockMesh: THREE.Mesh;
    pickaxeGroup: THREE.Group;
  };
  private particles: DebrisParticlePool;
  private crystals: CrystalEntity[] = [];
  private mobs: MobEntity[] = [];
  private primedTNTs: PrimedTNT[] = [];

  private mode: GameMode = 'arcade';
  private isPlaying = false;
  private isPaused = false;
  private gameOver = false;
  private settings: GameSettings;

  // Player state
  private playerPos = new THREE.Vector3(WORLD_WIDTH / 2 + 0.5, 16, WORLD_DEPTH / 2 + 0.5);
  private playerVel = new THREE.Vector3();
  private yaw = 0;
  private pitch = -0.15;
  private isGrounded = false;
  private isFlying = false;
  private lastSpaceTap = 0;
  private walkBobTime = 0;
  private swingTimer = 0;
  private cameraShake = 0;

  // Survival / Arcade stats
  private health = 10;
  private maxHealth = 10;
  private stamina = 100;
  private score = 0;
  private bestScore = 0;
  private crystalsCollected = 0;
  private totalCrystals = 0;
  private blocksMined = 0;
  private combo = 0;
  private comboTimer = 0;
  private invulnTimer = 0;
  private activeBanner: string | null = null;
  private bannerTimer = 0;

  // Inventory & Hotbar
  private hotbar: BlockId[] = [...DEFAULT_HOTBAR];
  private selectedSlot = 0;
  private inventory: Record<number, number> = {};

  // Input state
  private keys = new Set<string>();
  private isLeftMouseDown = false;
  private isRightMouseDown = false;
  private isDraggingLook = false;
  private lastMouseX = 0;
  private lastMouseY = 0;
  private pointerLocked = false;

  // Mining state
  private currentHit: RaycastHit | null = null;
  private miningKey = '';
  private miningProgress = 0;
  private placeCooldown = 0;
  private attackCooldown = 0;

  // Time & loop
  private clock = new THREE.Clock();
  private cycleTime = 0.25; // 0..1 (0.25 = bright morning)
  private frameId = 0;
  private disposed = false;
  private hudSyncAccum = 0;
  private mobSpawnTimer = 4;
  private nextEntityId = 1;
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onContextLostCb: () => void;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onContextLost: () => void
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.onHudUpdate = onHudUpdate;
    this.onContextLostCb = onContextLost;
    voxelAudio.setMuted(this.settings.muted);

    try {
      const savedBest = localStorage.getItem(STORAGE_BEST_SCORE);
      if (savedBest) this.bestScore = parseInt(savedBest, 10) || 0;
    } catch {
      // ignore storage failure
    }

    // 1. Software WebGL probe
    this.isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    // 2. Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Camera, RoomEnvironment
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x87ceeb, 0.014);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x87ceeb);

    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(this.settings.fov, aspect, 0.1, 220);
    this.scene.add(this.camera);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 4. Lighting
    this.hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x3f4d36, 0.72);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff4d6, 1.85);
    this.sunLight.position.set(WORLD_WIDTH * 0.75, 48, WORLD_DEPTH * 0.6);
    this.sunLight.target.position.set(WORLD_WIDTH / 2, 8, WORLD_DEPTH / 2);
    this.scene.add(this.sunLight.target);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 120;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);

    // 5. Atlas & Materials
    this.atlasTexture = createVoxelAtlasTexture(this.renderer.capabilities.getMaxAnisotropy());
    this.opaqueMaterial = new THREE.MeshStandardMaterial({
      map: this.atlasTexture,
      vertexColors: true,
      roughness: 0.84,
      metalness: 0.06,
    });
    this.transparentMaterial = new THREE.MeshStandardMaterial({
      map: this.atlasTexture,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      alphaTest: 0.12,
      roughness: 0.35,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });

    // 6. Surrounding Distant Ocean Skirt (prevents void cutoff at world border)
    const oceanGeo = new THREE.PlaneGeometry(420, 420);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.25,
      metalness: 0.2,
      transparent: true,
      opacity: 0.85,
    });
    const ocean = new THREE.Mesh(oceanGeo, oceanMat);
    ocean.position.set(WORLD_WIDTH / 2, WATER_LEVEL + 0.84, WORLD_DEPTH / 2);
    // Offset slightly down so voxel water inside island doesn't z-fight
    ocean.position.y = WATER_LEVEL + 0.82;
    this.scene.add(ocean);

    // 7. Target block outline wireframe
    const boxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.006, 1.006, 1.006));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.8 });
    this.targetOutline = new THREE.LineSegments(boxEdges, lineMat);
    this.targetOutline.visible = false;
    this.scene.add(this.targetOutline);

    // 8. First-person viewmodel
    this.viewModel = createViewModelGroup();
    this.viewModel.root.visible = false;
    this.camera.add(this.viewModel.root);

    // 9. Particles
    this.particles = new DebrisParticlePool(this.scene, 96);

    // 10. Generate world & build chunks
    this.world = new VoxelWorld(4281);
    this.loadSavedDiffs();
    this.rebuildAllChunks();
    this.spawnInitialEntities();
    this.resetPlayerToSpawn();
    this.updateHeldBlockColor();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.emitHud();
    this.clock.start();
    this.tick();
  }

  private chunkKey(cx: number, cz: number): string {
    return `${cx},${cz}`;
  }

  private rebuildChunk(cx: number, cz: number) {
    if (cx < 0 || cx >= CHUNK_COUNT_X || cz < 0 || cz >= CHUNK_COUNT_Z) return;
    const key = this.chunkKey(cx, cz);
    const existing = this.chunkMap.get(key);
    if (existing) {
      if (existing.opaque) {
        this.scene.remove(existing.opaque);
        existing.opaque.geometry.dispose();
      }
      if (existing.transparent) {
        this.scene.remove(existing.transparent);
        existing.transparent.geometry.dispose();
      }
    }

    const { opaqueGeometry, transparentGeometry } = buildChunkGeometry(this.world, cx, cz);
    let opaqueMesh: THREE.Mesh | null = null;
    let transMesh: THREE.Mesh | null = null;

    if (opaqueGeometry) {
      opaqueMesh = new THREE.Mesh(opaqueGeometry, this.opaqueMaterial);
      opaqueMesh.castShadow = !this.isSoftwareGl;
      opaqueMesh.receiveShadow = !this.isSoftwareGl;
      this.scene.add(opaqueMesh);
    }

    if (transparentGeometry) {
      transMesh = new THREE.Mesh(transparentGeometry, this.transparentMaterial);
      transMesh.receiveShadow = !this.isSoftwareGl;
      this.scene.add(transMesh);
    }

    this.chunkMap.set(key, { opaque: opaqueMesh, transparent: transMesh });
  }

  private rebuildAllChunks() {
    for (let cz = 0; cz < CHUNK_COUNT_Z; cz++) {
      for (let cx = 0; cx < CHUNK_COUNT_X; cx++) {
        this.rebuildChunk(cx, cz);
      }
    }
  }

  private setWorldBlockAndRebuild(x: number, y: number, z: number, block: BlockId) {
    if (!this.world.setBlock(x, y, z, block)) return;
    this.blockDiffs.set(`${x},${y},${z}`, block);

    const cx = Math.floor(x / CHUNK_SIZE);
    const cz = Math.floor(z / CHUNK_SIZE);
    this.rebuildChunk(cx, cz);

    const lx = x % CHUNK_SIZE;
    const lz = z % CHUNK_SIZE;
    if (lx === 0) this.rebuildChunk(cx - 1, cz);
    if (lx === CHUNK_SIZE - 1) this.rebuildChunk(cx + 1, cz);
    if (lz === 0) this.rebuildChunk(cx, cz - 1);
    if (lz === CHUNK_SIZE - 1) this.rebuildChunk(cx, cz + 1);
  }

  private saveDiffs() {
    try {
      const obj: Record<string, number> = {};
      this.blockDiffs.forEach((v, k) => {
        obj[k] = v;
      });
      localStorage.setItem(STORAGE_WORLD_DIFFS, JSON.stringify({ seed: this.world.seed, diffs: obj }));
    } catch {
      // ignore quota errors
    }
  }

  private loadSavedDiffs() {
    try {
      const raw = localStorage.getItem(STORAGE_WORLD_DIFFS);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { seed?: number; diffs?: Record<string, number> };
      if (parsed.seed !== this.world.seed || !parsed.diffs) return;
      for (const [key, block] of Object.entries(parsed.diffs)) {
        const [x, y, z] = key.split(',').map(Number);
        if (this.world.inBounds(x, y, z)) {
          this.world.setBlock(x, y, z, block as BlockId);
          this.blockDiffs.set(key, block as BlockId);
        }
      }
    } catch {
      // ignore invalid storage
    }
  }

  private spawnInitialEntities() {
    // Clear existing
    this.crystals.forEach((c) => this.scene.remove(c.group));
    this.crystals = [];
    this.mobs.forEach((m) => this.scene.remove(m.group));
    this.mobs = [];

    // Spawn Crystals at shrines
    for (const spot of this.world.crystalSpots) {
      const crystal = createCrystalEntity(this.nextEntityId++, spot.x, spot.y, spot.z);
      this.scene.add(crystal.group);
      this.crystals.push(crystal);
    }
    this.totalCrystals = this.crystals.length;
    this.crystalsCollected = 0;

    // Spawn starter slimes & a golem away from spawn
    const mobOffsets = [
      [12, 10, 'slime'],
      [-12, 11, 'slime'],
      [13, -12, 'slime'],
      [-14, -10, 'golem'],
      [0, 17, 'slime'],
    ] as const;

    const sx = WORLD_WIDTH / 2;
    const sz = WORLD_DEPTH / 2;
    for (const [ox, oz, kind] of mobOffsets) {
      const mx = sx + ox + 0.5;
      const mz = sz + oz + 0.5;
      const my = this.world.getSurfaceY(mx, mz);
      const mob =
        kind === 'slime'
          ? createSlimeMob(this.nextEntityId++, mx, my, mz)
          : createGolemMob(this.nextEntityId++, mx, my, mz);
      this.scene.add(mob.group);
      this.mobs.push(mob);
    }
  }

  private resetStarterInventory() {
    this.inventory = {
      [BlockId.GRASS]: 24,
      [BlockId.DIRT]: 24,
      [BlockId.COBBLESTONE]: 32,
      [BlockId.STONE]: 16,
      [BlockId.WOOD_LOG]: 12,
      [BlockId.PLANKS]: 32,
      [BlockId.LEAVES]: 12,
      [BlockId.SAND]: 16,
      [BlockId.BRICK]: 16,
      [BlockId.GLASS]: 16,
      [BlockId.GLOWSTONE]: 8,
      [BlockId.GOLD_ORE]: 4,
      [BlockId.CRYSTAL_ORE]: 2,
      [BlockId.TNT]: 5,
    };
  }

  private resetPlayerToSpawn() {
    const sx = Math.floor(WORLD_WIDTH / 2) + 0.5;
    const sz = Math.floor(WORLD_DEPTH / 2) + 0.5;
    const sy = this.world.getSurfaceY(sx, sz);
    this.playerPos.set(sx, sy, sz);
    this.playerVel.set(0, 0, 0);
    this.isGrounded = false;
    this.yaw = 0;
    this.pitch = -0.1;
  }

  // Public API for React UI
  startGame(mode: GameMode) {
    this.mode = mode;
    this.isPlaying = true;
    this.isPaused = false;
    this.gameOver = false;
    this.health = this.maxHealth;
    this.stamina = 100;
    this.score = 0;
    this.blocksMined = 0;
    this.combo = 0;
    this.isFlying = false;
    this.viewModel.root.visible = true;
    this.resetStarterInventory();
    this.resetPlayerToSpawn();
    this.showBanner(
      mode === 'arcade'
        ? 'Crystal Hunt: Collect all 12 glowing crystals & survive!'
        : 'Creative Sandbox: Double-tap Space to fly, build anything!'
    );
    this.requestPointerLock();
    this.emitHud();
  }

  resetWorld(newSeed?: number) {
    const seed = newSeed ?? Math.floor(Math.random() * 90000 + 1000);
    this.blockDiffs.clear();
    try {
      localStorage.removeItem(STORAGE_WORLD_DIFFS);
    } catch {
      // ignore
    }
    this.world = new VoxelWorld(seed);
    this.rebuildAllChunks();
    this.spawnInitialEntities();
    this.resetStarterInventory();
    this.resetPlayerToSpawn();
    this.health = this.maxHealth;
    this.score = 0;
    this.blocksMined = 0;
    this.gameOver = false;
    this.showBanner('Fresh voxel island generated!');
    this.emitHud();
  }

  respawnPlayer() {
    this.gameOver = false;
    this.health = this.maxHealth;
    this.stamina = 100;
    this.resetPlayerToSpawn();
    this.requestPointerLock();
    this.emitHud();
  }

  setMode(mode: GameMode) {
    this.mode = mode;
    if (mode === 'creative') {
      this.gameOver = false;
      this.health = this.maxHealth;
    } else {
      this.isFlying = false;
    }
    this.emitHud();
  }

  setPaused(paused: boolean) {
    this.isPaused = paused;
    if (paused && document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    if (!paused && this.isPlaying) {
      this.keys.clear();
      this.isLeftMouseDown = false;
      this.isRightMouseDown = false;
    }
    this.emitHud();
  }

  requestPointerLock() {
    try {
      this.renderer.domElement.requestPointerLock?.();
    } catch {
      // fallback drag look remains available
    }
  }

  selectSlot(slot: number) {
    if (slot >= 0 && slot < 9) {
      this.selectedSlot = slot;
      this.updateHeldBlockColor();
      this.emitHud();
    }
  }

  assignHotbarSlot(slot: number, block: BlockId) {
    if (slot >= 0 && slot < 9) {
      this.hotbar[slot] = block;
      this.selectedSlot = slot;
      this.updateHeldBlockColor();
      this.emitHud();
    }
  }

  craftRecipe(output: BlockId, outputCount: number, ingredients: { block: BlockId; count: number }[]): boolean {
    if (this.mode === 'creative') {
      this.emitHud();
      return true;
    }
    for (const ing of ingredients) {
      if ((this.inventory[ing.block] ?? 0) < ing.count) return false;
    }
    for (const ing of ingredients) {
      this.inventory[ing.block] -= ing.count;
    }
    this.inventory[output] = (this.inventory[output] ?? 0) + outputCount;
    voxelAudio.playCrystalPickup(1);
    this.showBanner(`Crafted +${outputCount} ${BLOCK_CATALOG[output].name}`);
    this.emitHud();
    return true;
  }

  updateSettings(next: Partial<GameSettings>) {
    this.settings = { ...this.settings, ...next };
    voxelAudio.setMuted(this.settings.muted);
    if (next.fov !== undefined) {
      this.camera.fov = next.fov;
      this.camera.updateProjectionMatrix();
    }
    this.emitHud();
  }

  private updateHeldBlockColor() {
    const block = this.hotbar[this.selectedSlot];
    const meta = BLOCK_CATALOG[block];
    const mat = this.viewModel.heldBlockMesh.material as THREE.MeshStandardMaterial;
    mat.color.set(meta.iconBg);
    mat.emissive.set(meta.emissive ? meta.iconAccent : '#000000');
    mat.emissiveIntensity = meta.emissive ? 0.5 : 0;
  }

  private showBanner(text: string, duration = 3.2) {
    this.activeBanner = text;
    this.bannerTimer = duration;
  }

  private addScore(points: number) {
    this.combo = Math.min(8, this.combo + 1);
    this.comboTimer = 3.2;
    const mult = 1 + Math.floor((this.combo - 1) / 2) * 0.5;
    this.score += Math.round(points * mult);
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(STORAGE_BEST_SCORE, String(this.bestScore));
      } catch {
        // ignore
      }
    }
  }

  // Event handlers
  private handleResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent) => {
    if (!this.isPlaying) return;
    if (e.code === 'KeyP') {
      this.setPaused(!this.isPaused);
      return;
    }
    if (this.isPaused || this.gameOver) return;

    // Hotbar 1-9
    if (e.code.startsWith('Digit')) {
      const n = parseInt(e.code.replace('Digit', ''), 10);
      if (n >= 1 && n <= 9) {
        this.selectSlot(n - 1);
      }
    }

    // Space double-tap for flight in creative
    if (e.code === 'Space' && !e.repeat) {
      const now = performance.now();
      if (this.mode === 'creative' && now - this.lastSpaceTap < 280) {
        this.isFlying = !this.isFlying;
        this.playerVel.y = 0;
        this.showBanner(this.isFlying ? 'Flight enabled' : 'Flight disabled', 1.5);
      }
      this.lastSpaceTap = now;
    }

    // Keyboard fallbacks for placing & TNT detonation
    if (e.code === 'KeyE' && !e.repeat) {
      this.tryPlaceBlock();
    }
    if (e.code === 'KeyF' && !e.repeat) {
      this.detonateTargetedOrNearestTNT();
    }

    this.keys.add(e.code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (!this.isPlaying || this.isPaused || this.gameOver) return;
    if (e.target !== this.renderer.domElement) return;

    if (!this.pointerLocked) {
      this.requestPointerLock();
      this.isDraggingLook = true;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }

    if (e.button === 0) {
      this.isLeftMouseDown = true;
      this.swingTimer = 0.22;
      if (!this.tryHitMob()) {
        if (this.mode === 'creative') {
          this.tryBreakBlockImmediate();
        }
      }
    } else if (e.button === 2) {
      this.isRightMouseDown = true;
      this.tryPlaceBlock();
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (e.button === 0) this.isLeftMouseDown = false;
    if (e.button === 2) this.isRightMouseDown = false;
    this.isDraggingLook = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    if (!this.isPlaying || this.isPaused || this.gameOver) return;
    const sens = 0.0022 * this.settings.sensitivity;
    if (this.pointerLocked) {
      this.yaw -= e.movementX * sens;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - e.movementY * sens,
        -Math.PI / 2 + 0.04,
        Math.PI / 2 - 0.04
      );
    } else if (this.isDraggingLook) {
      const dx = e.clientX - this.lastMouseX;
      const dy = e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
      this.yaw -= dx * sens * 1.4;
      this.pitch = THREE.MathUtils.clamp(
        this.pitch - dy * sens * 1.4,
        -Math.PI / 2 + 0.04,
        Math.PI / 2 - 0.04
      );
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (!this.isPlaying || this.isPaused) return;
    const delta = e.deltaY > 0 ? 1 : -1;
    this.selectSlot((this.selectedSlot + delta + 9) % 9);
  };

  private handleContextMenu = (e: MouseEvent) => {
    if (e.target === this.renderer.domElement) e.preventDefault();
  };

  private handlePointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitHud();
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.onContextLostCb();
  };

  private bindEvents() {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    window.addEventListener('mousemove', this.handleMouseMove);
    window.addEventListener('wheel', this.handleWheel, { passive: true });
    window.addEventListener('contextmenu', this.handleContextMenu);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
  }

  private unbindEvents() {
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    window.removeEventListener('mousemove', this.handleMouseMove);
    window.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('contextmenu', this.handleContextMenu);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
  }

  // Gameplay Actions
  private getLookDirection(out: THREE.Vector3): THREE.Vector3 {
    out.set(0, 0, -1);
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    return out.applyEuler(euler).normalize();
  }

  private tryHitMob(): boolean {
    if (this.attackCooldown > 0) return false;
    const eye = _vec3.set(this.playerPos.x, this.playerPos.y + PLAYER_EYE_HEIGHT, this.playerPos.z);
    const dir = this.getLookDirection(_dir);

    let bestMob: MobEntity | null = null;
    let bestDist = 3.8;

    for (const mob of this.mobs) {
      const mobCenter = new THREE.Vector3(mob.position.x, mob.position.y + 0.7, mob.position.z);
      const toMob = mobCenter.sub(eye);
      const dist = toMob.length();
      if (dist > bestDist) continue;
      toMob.normalize();
      if (toMob.dot(dir) > 0.72) {
        bestMob = mob;
        bestDist = dist;
      }
    }

    if (!bestMob) return false;
    this.attackCooldown = 0.28;
    bestMob.hp -= 1;
    bestMob.hitFlash = 0.2;
    const knock = new THREE.Vector3(
      bestMob.position.x - this.playerPos.x,
      0,
      bestMob.position.z - this.playerPos.z
    ).normalize();
    bestMob.velocity.x = knock.x * 6.5;
    bestMob.velocity.z = knock.z * 6.5;
    bestMob.velocity.y = 4.2;

    voxelAudio.playHit();
    this.particles.spawnBurst(
      bestMob.position.x,
      bestMob.position.y + 0.7,
      bestMob.position.z,
      bestMob.kind === 'slime' ? '#84cc16' : '#f97316',
      10,
      5
    );

    if (bestMob.hp <= 0) {
      this.scene.remove(bestMob.group);
      this.mobs = this.mobs.filter((m) => m.id !== bestMob!.id);
      const pts = bestMob.kind === 'golem' ? 180 : 90;
      this.addScore(pts);
      this.health = Math.min(this.maxHealth, this.health + 1);
      this.showBanner(
        bestMob.kind === 'golem'
          ? 'Stone Golem defeated! +180 pts · +1 Heart'
          : 'Slime defeated! +90 pts'
      );
    }
    return true;
  }

  private tryBreakBlockImmediate() {
    if (!this.currentHit) return;
    const { bx, by, bz, block } = this.currentHit;
    if (block === BlockId.BEDROCK) return;
    if (block === BlockId.TNT) {
      this.primeTNT(bx, by, bz);
      return;
    }
    this.breakBlockAt(bx, by, bz, block);
  }

  private breakBlockAt(bx: number, by: number, bz: number, block: BlockId) {
    const meta = BLOCK_CATALOG[block];
    this.setWorldBlockAndRebuild(bx, by, bz, BlockId.AIR);
    this.saveDiffs();
    voxelAudio.playBreak(meta.breakSound);
    this.particles.spawnBurst(bx + 0.5, by + 0.5, bz + 0.5, meta.particleColor, 12, 4.5);

    this.blocksMined++;
    if (this.mode === 'arcade') {
      this.inventory[block] = (this.inventory[block] ?? 0) + 1;
      this.addScore(meta.scoreValue);
    }

    if (block === BlockId.CRYSTAL_ORE) {
      this.showBanner('Mined Crystal Ore! +150 pts');
    }
    this.miningKey = '';
    this.miningProgress = 0;
  }

  private tryPlaceBlock() {
    if (this.placeCooldown > 0 || !this.currentHit) return;
    const blockToPlace = this.hotbar[this.selectedSlot];
    if (!blockToPlace) return;

    if (this.mode === 'arcade') {
      const count = this.inventory[blockToPlace] ?? 0;
      if (count <= 0) {
        this.showBanner(`Out of ${BLOCK_CATALOG[blockToPlace].name}! Press B to craft`, 1.8);
        return;
      }
    }

    const tx = this.currentHit.bx + this.currentHit.nx;
    const ty = this.currentHit.by + this.currentHit.ny;
    const tz = this.currentHit.bz + this.currentHit.nz;
    if (!this.world.inBounds(tx, ty, tz)) return;

    // Prevent placing inside player AABB
    const pxMin = this.playerPos.x - PLAYER_RADIUS;
    const pxMax = this.playerPos.x + PLAYER_RADIUS;
    const pyMin = this.playerPos.y;
    const pyMax = this.playerPos.y + PLAYER_HEIGHT;
    const pzMin = this.playerPos.z - PLAYER_RADIUS;
    const pzMax = this.playerPos.z + PLAYER_RADIUS;

    const overlapsPlayer =
      tx + 1 > pxMin &&
      tx < pxMax &&
      ty + 1 > pyMin &&
      ty < pyMax &&
      tz + 1 > pzMin &&
      tz < pzMax;

    if (overlapsPlayer) return;

    this.setWorldBlockAndRebuild(tx, ty, tz, blockToPlace);
    this.saveDiffs();
    voxelAudio.playPlace();
    this.swingTimer = 0.18;
    this.placeCooldown = 0.16;

    if (this.mode === 'arcade') {
      this.inventory[blockToPlace] = Math.max(0, (this.inventory[blockToPlace] ?? 0) - 1);
    }
  }

  private primeTNT(x: number, y: number, z: number) {
    this.setWorldBlockAndRebuild(x, y, z, BlockId.AIR);
    const geo = new THREE.BoxGeometry(0.95, 0.95, 0.95);
    const mat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xfef2f2,
      emissiveIntensity: 0.4,
      roughness: 0.4,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x + 0.5, y + 0.5, z + 0.5);
    this.scene.add(mesh);
    this.primedTNTs.push({ x, y, z, fuse: 1.5, mesh });
    this.showBanner('TNT Armed! Stand clear!', 1.4);
  }

  private detonateTargetedOrNearestTNT() {
    if (this.currentHit && this.currentHit.block === BlockId.TNT) {
      this.primeTNT(this.currentHit.bx, this.currentHit.by, this.currentHit.bz);
      return;
    }
    // Find TNT within 6 blocks
    const px = Math.floor(this.playerPos.x);
    const py = Math.floor(this.playerPos.y);
    const pz = Math.floor(this.playerPos.z);
    for (let dy = -3; dy <= 3; dy++) {
      for (let dz = -5; dz <= 5; dz++) {
        for (let dx = -5; dx <= 5; dx++) {
          if (this.world.getBlock(px + dx, py + dy, pz + dz) === BlockId.TNT) {
            this.primeTNT(px + dx, py + dy, pz + dz);
            return;
          }
        }
      }
    }
  }

  private explodeTNT(tnt: PrimedTNT) {
    this.scene.remove(tnt.mesh);
    tnt.mesh.geometry.dispose();
    (tnt.mesh.material as THREE.Material).dispose();

    voxelAudio.playExplosion();
    this.cameraShake = 0.4;
    this.particles.spawnBurst(tnt.x + 0.5, tnt.y + 0.5, tnt.z + 0.5, '#f97316', 24, 9.5);
    this.particles.spawnBurst(tnt.x + 0.5, tnt.y + 0.5, tnt.z + 0.5, '#ef4444', 18, 7.5);

    const radius = 3;
    const touchedChunks = new Set<string>();
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          if (dx * dx + dy * dy + dz * dz > radius * radius + 1) continue;
          const bx = tnt.x + dx;
          const by = tnt.y + dy;
          const bz = tnt.z + dz;
          if (!this.world.inBounds(bx, by, bz)) continue;
          const b = this.world.getBlock(bx, by, bz);
          if (b === BlockId.AIR || b === BlockId.BEDROCK || b === BlockId.WATER) continue;
          if (b === BlockId.TNT) {
            this.primeTNT(bx, by, bz);
            continue;
          }
          this.world.setBlock(bx, by, bz, BlockId.AIR);
          this.blockDiffs.set(`${bx},${by},${bz}`, BlockId.AIR);
          if (this.mode === 'arcade') {
            this.inventory[b] = (this.inventory[b] ?? 0) + 1;
            this.addScore(BLOCK_CATALOG[b].scoreValue);
          }
          const cx = Math.floor(bx / CHUNK_SIZE);
          const cz = Math.floor(bz / CHUNK_SIZE);
          touchedChunks.add(this.chunkKey(cx, cz));
          if (bx % CHUNK_SIZE === 0) touchedChunks.add(this.chunkKey(cx - 1, cz));
          if (bx % CHUNK_SIZE === CHUNK_SIZE - 1) touchedChunks.add(this.chunkKey(cx + 1, cz));
          if (bz % CHUNK_SIZE === 0) touchedChunks.add(this.chunkKey(cx, cz - 1));
          if (bz % CHUNK_SIZE === CHUNK_SIZE - 1) touchedChunks.add(this.chunkKey(cx, cz + 1));
        }
      }
    }

    touchedChunks.forEach((key) => {
      const [cx, cz] = key.split(',').map(Number);
      this.rebuildChunk(cx, cz);
    });
    this.saveDiffs();

    // Blast damage to mobs
    for (const mob of [...this.mobs]) {
      const dist = mob.position.distanceTo(_vec3.set(tnt.x + 0.5, tnt.y + 0.5, tnt.z + 0.5));
      if (dist < 5.5) {
        mob.hp -= 4;
        mob.velocity.y = 7;
        if (mob.hp <= 0) {
          this.scene.remove(mob.group);
          this.mobs = this.mobs.filter((m) => m.id !== mob.id);
          this.addScore(150);
        }
      }
    }
  }

  // Physics & Collision
  private collidesAt(x: number, y: number, z: number): boolean {
    const minX = Math.floor(x - PLAYER_RADIUS);
    const maxX = Math.floor(x + PLAYER_RADIUS);
    const minY = Math.floor(y);
    const maxY = Math.floor(y + PLAYER_HEIGHT);
    const minZ = Math.floor(z - PLAYER_RADIUS);
    const maxZ = Math.floor(z + PLAYER_RADIUS);

    for (let by = minY; by <= maxY; by++) {
      for (let bz = minZ; bz <= maxZ; bz++) {
        for (let bx = minX; bx <= maxX; bx++) {
          if (this.world.isSolid(bx, by, bz)) return true;
        }
      }
    }
    return false;
  }

  private updatePlayer(dt: number) {
    const moveForward = (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) -
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0);
    const moveRight = (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0);

    const wantsSprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const isMoving = moveForward !== 0 || moveRight !== 0;

    let isSprinting = false;
    if (this.mode === 'creative' && this.isFlying) {
      isSprinting = wantsSprint;
    } else if (wantsSprint && isMoving && this.stamina > 5) {
      isSprinting = true;
      this.stamina = Math.max(0, this.stamina - 24 * dt);
    } else {
      this.stamina = Math.min(100, this.stamina + 16 * dt);
    }

    const baseSpeed = this.isFlying ? 11.5 : isSprinting ? 8.2 : 5.4;

    _forward.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    _right.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();

    const wishX = _forward.x * moveForward + _right.x * moveRight;
    const wishZ = _forward.z * moveForward + _right.z * moveRight;
    const wishLen = Math.hypot(wishX, wishZ);
    const nx = wishLen > 0 ? wishX / wishLen : 0;
    const nz = wishLen > 0 ? wishZ / wishLen : 0;

    const accel = this.isGrounded || this.isFlying ? 16 : 6.5;
    this.playerVel.x = THREE.MathUtils.damp(this.playerVel.x, nx * baseSpeed, accel, dt);
    this.playerVel.z = THREE.MathUtils.damp(this.playerVel.z, nz * baseSpeed, accel, dt);

    const feetBlock = this.world.getBlock(
      Math.floor(this.playerPos.x),
      Math.floor(this.playerPos.y + 0.3),
      Math.floor(this.playerPos.z)
    );
    const inWater = feetBlock === BlockId.WATER;

    if (this.isFlying) {
      const flyY = (this.keys.has('Space') ? 1 : 0) - (this.keys.has('KeyC') || this.keys.has('ControlLeft') ? 1 : 0);
      this.playerVel.y = THREE.MathUtils.damp(this.playerVel.y, flyY * 8.5, 12, dt);
    } else if (inWater) {
      this.playerVel.y -= 9.5 * dt;
      if (this.keys.has('Space')) {
        this.playerVel.y = 4.4;
      }
      this.playerVel.y = Math.max(-4, this.playerVel.y * 0.94);
    } else {
      this.playerVel.y -= 24 * dt;
      if (this.keys.has('Space') && this.isGrounded) {
        this.playerVel.y = 8.4;
        this.isGrounded = false;
        voxelAudio.playJump();
      }
    }

    // Axis-separated collision
    const nextX = THREE.MathUtils.clamp(this.playerPos.x + this.playerVel.x * dt, 0.5, WORLD_WIDTH - 0.5);
    if (!this.collidesAt(nextX, this.playerPos.y, this.playerPos.z)) {
      this.playerPos.x = nextX;
    } else {
      this.playerVel.x = 0;
    }

    const nextZ = THREE.MathUtils.clamp(this.playerPos.z + this.playerVel.z * dt, 0.5, WORLD_DEPTH - 0.5);
    if (!this.collidesAt(this.playerPos.x, this.playerPos.y, nextZ)) {
      this.playerPos.z = nextZ;
    } else {
      this.playerVel.z = 0;
    }

    const nextY = this.playerPos.y + this.playerVel.y * dt;
    if (!this.collidesAt(this.playerPos.x, nextY, this.playerPos.z)) {
      this.playerPos.y = nextY;
      this.isGrounded = false;
    } else {
      if (this.playerVel.y < 0) {
        // Check gentle fall damage in arcade
        if (this.mode === 'arcade' && !inWater && this.playerVel.y < -15.5) {
          this.damagePlayer(Math.min(3, Math.floor((-this.playerVel.y - 14) / 2)));
        }
        this.isGrounded = true;
      }
      this.playerVel.y = 0;
    }

    // Keep out of void
    if (this.playerPos.y < 1) {
      this.playerPos.y = this.world.getSurfaceY(this.playerPos.x, this.playerPos.z);
      this.playerVel.y = 0;
    }

    // Dynamic FOV boost on sprint
    const targetFov = this.settings.fov + (isSprinting ? 7 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 10, dt);
      this.camera.updateProjectionMatrix();
    }

    // Footstep sound & walk bob
    const horizSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.isGrounded && horizSpeed > 1.2 && !this.isFlying) {
      this.walkBobTime += dt * horizSpeed * 1.9;
      voxelAudio.playStep();
    }

    // Position camera
    const bobOffsetY = this.isGrounded && !this.isFlying ? Math.sin(this.walkBobTime) * 0.045 * Math.min(1, horizSpeed / 5) : 0;
    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.35 : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake * 0.35 : 0;
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);

    this.camera.position.set(
      this.playerPos.x + shakeX,
      this.playerPos.y + PLAYER_EYE_HEIGHT + bobOffsetY + shakeY,
      this.playerPos.z
    );
    this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');

    // Animate first-person viewmodel
    if (this.swingTimer > 0) this.swingTimer = Math.max(0, this.swingTimer - dt);
    const swing = Math.sin((this.swingTimer / 0.22) * Math.PI);
    this.viewModel.pickaxeGroup.rotation.x = -swing * 0.95;
    this.viewModel.pickaxeGroup.rotation.z = swing * 0.35;
    this.viewModel.pickaxeGroup.position.y = Math.sin(this.walkBobTime * 2) * 0.012;
  }

  private damagePlayer(amount: number) {
    if (this.mode === 'creative' || this.invulnTimer > 0 || this.gameOver) return;
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = 0.85;
    this.cameraShake = 0.35;
    voxelAudio.playHit();
    if (this.health <= 0) {
      this.gameOver = true;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
    }
    this.emitHud();
  }

  private updateTargetingAndMining(dt: number) {
    const eye = _vec3.set(this.playerPos.x, this.playerPos.y + PLAYER_EYE_HEIGHT, this.playerPos.z);
    const dir = this.getLookDirection(_dir);
    this.currentHit = this.world.raycast(eye, dir, 6.2);

    if (this.currentHit) {
      this.targetOutline.visible = true;
      this.targetOutline.position.set(
        this.currentHit.bx + 0.5,
        this.currentHit.by + 0.5,
        this.currentHit.bz + 0.5
      );
      const shrink = 1 - this.miningProgress * 0.14;
      this.targetOutline.scale.setScalar(shrink);
    } else {
      this.targetOutline.visible = false;
      this.miningProgress = 0;
      this.miningKey = '';
    }

    if (this.isLeftMouseDown && this.currentHit) {
      const { bx, by, bz, block } = this.currentHit;
      if (block === BlockId.BEDROCK) return;
      if (block === BlockId.TNT) {
        this.isLeftMouseDown = false;
        this.primeTNT(bx, by, bz);
        return;
      }

      const key = `${bx},${by},${bz}`;
      if (key !== this.miningKey) {
        this.miningKey = key;
        this.miningProgress = 0;
      }
      if (this.mode === 'creative') {
        this.swingTimer = 0.16;
        return;
      }

      const hardness = BLOCK_CATALOG[block].hardness;
      this.miningProgress += dt / Math.max(0.08, hardness);
      if (this.swingTimer <= 0.02) this.swingTimer = 0.22;

      if (this.miningProgress >= 1) {
        this.breakBlockAt(bx, by, bz, block);
      }
    } else {
      this.miningProgress = Math.max(0, this.miningProgress - dt * 3);
    }
  }

  private updateEntities(dt: number, elapsed: number) {
    // 1. Crystals
    for (const c of this.crystals) {
      if (c.collected) continue;
      c.core.rotation.y += dt * 1.9;
      c.core.position.y = Math.sin(elapsed * 2.6 + c.phase) * 0.14;
      c.ring.rotation.z += dt * 1.4;
      c.ring.rotation.y += dt * 0.9;

      if (this.isPlaying && !this.gameOver) {
        const dist = _vec3
          .set(this.playerPos.x, this.playerPos.y + 0.9, this.playerPos.z)
          .distanceTo(c.group.position);
        if (dist < 1.55) {
          c.collected = true;
          c.group.visible = false;
          this.crystalsCollected++;
          this.addScore(250);
          this.health = Math.min(this.maxHealth, this.health + 2);
          voxelAudio.playCrystalPickup(this.combo);
          this.particles.spawnBurst(c.group.position.x, c.group.position.y, c.group.position.z, '#22d3ee', 16, 6);

          if (this.crystalsCollected >= this.totalCrystals) {
            this.addScore(1000);
            this.showBanner('ALL CRYSTALS COLLECTED! +1000 Bonus · New wave spawned!', 4.5);
            // Respawn fresh crystal wave for endless CrazyGames replayability!
            this.crystals.forEach((cr) => {
              cr.collected = false;
              cr.group.visible = true;
            });
            this.crystalsCollected = 0;
          } else {
            this.showBanner(`Crystal ${this.crystalsCollected}/${this.totalCrystals} collected! +250 pts`);
          }
          this.emitHud();
        }
      }
    }

    // 2. Primed TNTs
    for (let i = this.primedTNTs.length - 1; i >= 0; i--) {
      const tnt = this.primedTNTs[i];
      tnt.fuse -= dt;
      const pulse = 1 + Math.abs(Math.sin(tnt.fuse * 14)) * 0.12;
      tnt.mesh.scale.setScalar(pulse);
      if (tnt.fuse <= 0) {
        this.primedTNTs.splice(i, 1);
        this.explodeTNT(tnt);
      }
    }

    // 3. Mobs
    this.mobSpawnTimer -= dt;
    if (this.isPlaying && this.mode === 'arcade' && this.mobSpawnTimer <= 0 && this.mobs.length < 7) {
      this.mobSpawnTimer = 9;
      const angle = Math.random() * Math.PI * 2;
      const dist = 16 + Math.random() * 10;
      const mx = THREE.MathUtils.clamp(this.playerPos.x + Math.cos(angle) * dist, 5, WORLD_WIDTH - 5);
      const mz = THREE.MathUtils.clamp(this.playerPos.z + Math.sin(angle) * dist, 5, WORLD_DEPTH - 5);
      const my = this.world.getSurfaceY(mx, mz);
      const mob =
        Math.random() < 0.72
          ? createSlimeMob(this.nextEntityId++, mx, my, mz)
          : createGolemMob(this.nextEntityId++, mx, my, mz);
      this.scene.add(mob.group);
      this.mobs.push(mob);
    }

    for (const mob of this.mobs) {
      if (mob.hitFlash > 0) mob.hitFlash = Math.max(0, mob.hitFlash - dt);
      if (mob.attackCooldown > 0) mob.attackCooldown = Math.max(0, mob.attackCooldown - dt);

      const dx = this.playerPos.x - mob.position.x;
      const dz = this.playerPos.z - mob.position.z;
      const distSq = dx * dx + dz * dz;
      const chase = this.isPlaying && this.mode === 'arcade' && !this.gameOver && distSq < 256;

      if (mob.kind === 'slime') {
        mob.hopTimer -= dt;
        const groundY = this.world.getSurfaceY(mob.position.x, mob.position.z);
        const onGround = mob.position.y <= groundY + 0.05;

        if (onGround && mob.hopTimer <= 0) {
          mob.hopTimer = 0.9 + Math.random() * 0.7;
          mob.velocity.y = 5.4;
          if (chase) {
            const len = Math.max(0.01, Math.hypot(dx, dz));
            mob.velocity.x = (dx / len) * 3.4;
            mob.velocity.z = (dz / len) * 3.4;
          } else {
            const a = Math.random() * Math.PI * 2;
            mob.velocity.x = Math.cos(a) * 2.0;
            mob.velocity.z = Math.sin(a) * 2.0;
          }
        }
        mob.velocity.y -= 18 * dt;
        mob.position.x = THREE.MathUtils.clamp(mob.position.x + mob.velocity.x * dt, 2, WORLD_WIDTH - 2);
        mob.position.z = THREE.MathUtils.clamp(mob.position.z + mob.velocity.z * dt, 2, WORLD_DEPTH - 2);
        mob.position.y += mob.velocity.y * dt;
        const nextGround = this.world.getSurfaceY(mob.position.x, mob.position.z);
        if (mob.position.y <= nextGround) {
          mob.position.y = nextGround;
          mob.velocity.y = 0;
          mob.velocity.x *= 0.65;
          mob.velocity.z *= 0.65;
        }
        // Squash & stretch
        const stretch = onGround ? 0.85 : 1.15;
        mob.bodyMesh.scale.set(1 / Math.sqrt(stretch), stretch, 1 / Math.sqrt(stretch));
      } else {
        // Stone Golem
        const speed = chase ? 2.4 : 0.8;
        if (chase) {
          const len = Math.max(0.01, Math.hypot(dx, dz));
          mob.velocity.x = THREE.MathUtils.damp(mob.velocity.x, (dx / len) * speed, 6, dt);
          mob.velocity.z = THREE.MathUtils.damp(mob.velocity.z, (dz / len) * speed, 6, dt);
        } else {
          mob.velocity.x *= 0.9;
          mob.velocity.z *= 0.9;
        }
        mob.position.x = THREE.MathUtils.clamp(mob.position.x + mob.velocity.x * dt, 2, WORLD_WIDTH - 2);
        mob.position.z = THREE.MathUtils.clamp(mob.position.z + mob.velocity.z * dt, 2, WORLD_DEPTH - 2);
        const groundY = this.world.getSurfaceY(mob.position.x, mob.position.z);
        mob.position.y = THREE.MathUtils.damp(mob.position.y, groundY, 12, dt);

        mob.walkPhase += dt * Math.hypot(mob.velocity.x, mob.velocity.z) * 3.5;
        if (mob.leftLimb && mob.rightLimb) {
          mob.leftLimb.rotation.x = Math.sin(mob.walkPhase) * 0.55;
          mob.rightLimb.rotation.x = -Math.sin(mob.walkPhase) * 0.55;
        }
      }

      mob.group.position.copy(mob.position);
      if (Math.hypot(mob.velocity.x, mob.velocity.z) > 0.2) {
        mob.group.rotation.y = Math.atan2(mob.velocity.x, mob.velocity.z);
      }

      const mat = mob.bodyMesh.material as THREE.MeshStandardMaterial;
      mat.emissive.setHex(mob.hitFlash > 0 ? 0xef4444 : 0x000000);
      mat.emissiveIntensity = mob.hitFlash > 0 ? 0.9 : 0;

      // Damage player on contact
      if (
        this.isPlaying &&
        this.mode === 'arcade' &&
        !this.gameOver &&
        mob.attackCooldown <= 0 &&
        this.playerPos.distanceTo(mob.position) < 1.35
      ) {
        mob.attackCooldown = 1.1;
        this.damagePlayer(mob.kind === 'golem' ? 2 : 1);
      }
    }
  }

  private getDayPhaseLabel(t: number): string {
    if (t < 0.15 || t > 0.85) return 'Night';
    if (t < 0.25) return 'Dawn';
    if (t < 0.7) return 'Day';
    return 'Sunset';
  }

  private updateAtmosphere(dt: number) {
    if (this.settings.timeOfDay === 'day') this.cycleTime = 0.35;
    else if (this.settings.timeOfDay === 'sunset') this.cycleTime = 0.76;
    else if (this.settings.timeOfDay === 'night') this.cycleTime = 0.96;
    else this.cycleTime = (this.cycleTime + dt * 0.006) % 1;

    // Angle of sun: 0.25=morning, 0.5=noon, 0.75=sunset, 0.0=midnight
    const sunAngle = (this.cycleTime - 0.25) * Math.PI * 2;
    const sunHeight = Math.sin(sunAngle);
    const sunOrbitX = Math.cos(sunAngle);

    this.sunLight.position.set(
      WORLD_WIDTH / 2 + sunOrbitX * 48,
      Math.max(10, sunHeight * 52 + 12),
      WORLD_DEPTH / 2 + 22
    );

    if (sunHeight > 0.25) {
      // Bright daytime
      _skyColor.setHex(0x87ceeb);
      _sunColor.setHex(0xfff4d6);
      this.sunLight.intensity = 1.85;
      this.hemiLight.intensity = 0.75;
    } else if (sunHeight > -0.1) {
      // Golden Sunset / Dawn
      const f = (sunHeight + 0.1) / 0.35;
      _skyColor.setHex(0x1e293b).lerp(new THREE.Color(0xfb923c), f * 0.85);
      _sunColor.setHex(0xf97316);
      this.sunLight.intensity = 0.9 + f * 0.7;
      this.hemiLight.intensity = 0.45 + f * 0.2;
    } else {
      // Crisp Starry Night
      _skyColor.setHex(0x0f172a);
      _sunColor.setHex(0x93c5fd);
      this.sunLight.intensity = 0.42;
      this.hemiLight.intensity = 0.32;
    }

    (this.scene.background as THREE.Color).copy(_skyColor);
    this.fog.color.copy(_skyColor);
    this.sunLight.color.copy(_sunColor);
  }

  private emitHud() {
    this.onHudUpdate({
      mode: this.mode,
      health: this.health,
      maxHealth: this.maxHealth,
      stamina: Math.round(this.stamina),
      score: this.score,
      bestScore: this.bestScore,
      crystalsCollected: this.crystalsCollected,
      totalCrystals: this.totalCrystals,
      blocksMined: this.blocksMined,
      combo: this.combo,
      isFlying: this.isFlying,
      isGrounded: this.isGrounded,
      pointerLocked: this.pointerLocked,
      targetBlock: this.currentHit ? this.currentHit.block : null,
      targetBreakProgress: this.miningProgress,
      hotbar: [...this.hotbar],
      selectedSlot: this.selectedSlot,
      inventory: { ...this.inventory },
      dayPhaseLabel: this.getDayPhaseLabel(this.cycleTime),
      activeBanner: this.activeBanner,
      gameOver: this.gameOver,
    });
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const dt = Math.min(0.05, this.clock.getDelta());
    const elapsed = this.clock.elapsedTime;

    if (this.placeCooldown > 0) this.placeCooldown = Math.max(0, this.placeCooldown - dt);
    if (this.attackCooldown > 0) this.attackCooldown = Math.max(0, this.attackCooldown - dt);
    if (this.invulnTimer > 0) this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.activeBanner = null;
    }

    this.updateAtmosphere(dt);

    if (!this.isPlaying) {
      // Atmospheric Title Screen Orbit Flyover
      const orbitAngle = elapsed * 0.14;
      const radius = 26;
      this.camera.position.set(
        WORLD_WIDTH / 2 + Math.cos(orbitAngle) * radius,
        20 + Math.sin(elapsed * 0.35) * 2.5,
        WORLD_DEPTH / 2 + Math.sin(orbitAngle) * radius
      );
      this.camera.lookAt(WORLD_WIDTH / 2, 10, WORLD_DEPTH / 2);
      this.updateEntities(dt, elapsed);
    } else if (!this.isPaused && !this.gameOver) {
      this.updatePlayer(dt);
      this.updateTargetingAndMining(dt);
      this.updateEntities(dt, elapsed);
    }

    this.particles.update(dt);
    this.renderer.render(this.scene, this.camera);

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.emitHud();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.unbindEvents();

    this.chunkMap.forEach((c) => {
      c.opaque?.geometry.dispose();
      c.transparent?.geometry.dispose();
    });
    this.opaqueMaterial.dispose();
    this.transparentMaterial.dispose();
    this.atlasTexture.dispose();
    this.particles.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
