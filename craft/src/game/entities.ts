import * as THREE from 'three';

export interface CrystalEntity {
  id: number;
  group: THREE.Group;
  core: THREE.Mesh;
  ring: THREE.Mesh;
  basePos: THREE.Vector3;
  collected: boolean;
  phase: number;
}

export interface MobEntity {
  id: number;
  kind: 'slime' | 'golem';
  group: THREE.Group;
  bodyMesh: THREE.Mesh;
  leftLimb?: THREE.Mesh;
  rightLimb?: THREE.Mesh;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  hp: number;
  maxHp: number;
  hopTimer: number;
  hitFlash: number;
  attackCooldown: number;
  walkPhase: number;
}

export interface PrimedTNT {
  x: number;
  y: number;
  z: number;
  fuse: number;
  mesh: THREE.Mesh;
}

// Composite 4-part Crystal Collectible (bottom-center grounded halo + levitating crystal + ring)
export function createCrystalEntity(
  id: number,
  x: number,
  y: number,
  z: number
): CrystalEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // 1. Core gem
  const coreGeo = new THREE.OctahedronGeometry(0.32, 0);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee,
    emissive: 0x0891b2,
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.35,
  });
  const core = new THREE.Mesh(coreGeo, coreMat);
  core.scale.set(0.85, 1.3, 0.85);
  core.castShadow = true;
  group.add(core);

  // 2. Inner bright nucleus
  const innerGeo = new THREE.OctahedronGeometry(0.16, 0);
  const innerMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  const inner = new THREE.Mesh(innerGeo, innerMat);
  core.add(inner);

  // 3. Orbiting bevel ring
  const ringGeo = new THREE.TorusGeometry(0.45, 0.03, 6, 16);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xca8a04,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.85,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 3;
  group.add(ring);

  // 4. Ground anchor beacon disk
  const baseGeo = new THREE.CylinderGeometry(0.38, 0.44, 0.06, 8);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.6,
    metalness: 0.5,
  });
  const base = new THREE.Mesh(baseGeo, baseMat);
  base.position.y = -0.82;
  group.add(base);

  return {
    id,
    group,
    core,
    ring,
    basePos: new THREE.Vector3(x, y, z),
    collected: false,
    phase: Math.random() * Math.PI * 2,
  };
}

// Composite 5-part Voxel Slime (pivoted at bottom-center y=0)
export function createSlimeMob(id: number, x: number, y: number, z: number): MobEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  // 1. Outer slime shell (pivoted bottom at y=0)
  const outerGeo = new THREE.BoxGeometry(0.86, 0.78, 0.86);
  outerGeo.translate(0, 0.39, 0);
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x84cc16,
    roughness: 0.2,
    metalness: 0.05,
    transparent: true,
    opacity: 0.84,
  });
  const bodyMesh = new THREE.Mesh(outerGeo, outerMat);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // 2. Inner glowing nucleus
  const coreGeo = new THREE.BoxGeometry(0.48, 0.42, 0.48);
  coreGeo.translate(0, 0.38, 0);
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    emissive: 0x365314,
    emissiveIntensity: 0.4,
    roughness: 0.5,
  });
  bodyMesh.add(new THREE.Mesh(coreGeo, coreMat));

  // 3 & 4. Eyes
  const eyeGeo = new THREE.BoxGeometry(0.14, 0.14, 0.08);
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 0.8,
    roughness: 0.3,
  });
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.19, 0.46, 0.42);
  bodyMesh.add(leftEye);

  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.19, 0.46, 0.42);
  bodyMesh.add(rightEye);

  // 5. Mouth / Jaw bar
  const mouthGeo = new THREE.BoxGeometry(0.24, 0.08, 0.06);
  const mouthMat = new THREE.MeshStandardMaterial({ color: 0x1a2e05, roughness: 0.8 });
  const mouth = new THREE.Mesh(mouthGeo, mouthMat);
  mouth.position.set(0, 0.26, 0.42);
  bodyMesh.add(mouth);

  return {
    id,
    kind: 'slime',
    group,
    bodyMesh,
    position: new THREE.Vector3(x, y, z),
    velocity: new THREE.Vector3(),
    hp: 3,
    maxHp: 3,
    hopTimer: Math.random() * 1.5,
    hitFlash: 0,
    attackCooldown: 0,
    walkPhase: 0,
  };
}

// Composite 7-part Stone Golem (pivoted at bottom-center y=0)
export function createGolemMob(id: number, x: number, y: number, z: number): MobEntity {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x64748b,
    roughness: 0.85,
    metalness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.7,
    metalness: 0.3,
  });

  // 1. Torso
  const torsoGeo = new THREE.BoxGeometry(0.92, 0.85, 0.56);
  const bodyMesh = new THREE.Mesh(torsoGeo, stoneMat);
  bodyMesh.position.set(0, 1.02, 0);
  bodyMesh.castShadow = true;
  group.add(bodyMesh);

  // 2. Head
  const headGeo = new THREE.BoxGeometry(0.56, 0.52, 0.54);
  const head = new THREE.Mesh(headGeo, accentMat);
  head.position.set(0, 1.7, 0.02);
  head.castShadow = true;
  group.add(head);

  // 3. Emissive Crimson Visor
  const visorGeo = new THREE.BoxGeometry(0.42, 0.12, 0.08);
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 1.0,
    roughness: 0.2,
  });
  const visor = new THREE.Mesh(visorGeo, visorMat);
  visor.position.set(0, 1.72, 0.28);
  group.add(visor);

  // 4 & 5. Arms
  const armGeo = new THREE.BoxGeometry(0.28, 0.92, 0.32);
  armGeo.translate(0, -0.36, 0);
  const leftArm = new THREE.Mesh(armGeo, accentMat);
  leftArm.position.set(-0.62, 1.34, 0);
  leftArm.castShadow = true;
  group.add(leftArm);

  const rightArm = new THREE.Mesh(armGeo, accentMat);
  rightArm.position.set(0.62, 1.34, 0);
  rightArm.castShadow = true;
  group.add(rightArm);

  // 6 & 7. Legs
  const legGeo = new THREE.BoxGeometry(0.32, 0.6, 0.36);
  const leftLeg = new THREE.Mesh(legGeo, stoneMat);
  leftLeg.position.set(-0.24, 0.3, 0);
  leftLeg.castShadow = true;
  group.add(leftLeg);

  const rightLeg = new THREE.Mesh(legGeo, stoneMat);
  rightLeg.position.set(0.24, 0.3, 0);
  rightLeg.castShadow = true;
  group.add(rightLeg);

  return {
    id,
    kind: 'golem',
    group,
    bodyMesh,
    leftLimb: leftArm,
    rightLimb: rightArm,
    position: new THREE.Vector3(x, y, z),
    velocity: new THREE.Vector3(),
    hp: 6,
    maxHp: 6,
    hopTimer: 0,
    hitFlash: 0,
    attackCooldown: 0,
    walkPhase: 0,
  };
}

// Composite 4-part First-Person Voxel Pickaxe + Arm attached to camera
export function createViewModelGroup(): {
  root: THREE.Group;
  heldBlockMesh: THREE.Mesh;
  pickaxeGroup: THREE.Group;
} {
  const root = new THREE.Group();

  const pickaxeGroup = new THREE.Group();

  // 1. Forearm sleeve
  const armGeo = new THREE.BoxGeometry(0.16, 0.16, 0.42);
  const armMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.75,
    metalness: 0.05,
  });
  const arm = new THREE.Mesh(armGeo, armMat);
  arm.position.set(0.04, -0.08, 0.16);
  arm.rotation.set(0.25, -0.2, 0);
  pickaxeGroup.add(arm);

  // 2. Pickaxe wooden handle
  const handleGeo = new THREE.BoxGeometry(0.055, 0.48, 0.055);
  const handleMat = new THREE.MeshStandardMaterial({
    color: 0x92400e,
    roughness: 0.85,
  });
  const handle = new THREE.Mesh(handleGeo, handleMat);
  handle.position.set(0, 0.14, -0.06);
  handle.rotation.set(-0.45, 0, 0.1);
  pickaxeGroup.add(handle);

  // 3. Pickaxe crystal-steel head
  const headGeo = new THREE.BoxGeometry(0.36, 0.075, 0.075);
  const headMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.28,
    roughness: 0.25,
    metalness: 0.78,
  });
  const head = new THREE.Mesh(headGeo, headMat);
  head.position.set(-0.02, 0.34, -0.15);
  head.rotation.set(-0.45, 0, 0.1);
  pickaxeGroup.add(head);

  // 4. Held block preview cube (shows selected block color subtly on left of hand)
  const heldBlockGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
  const heldBlockMat = new THREE.MeshStandardMaterial({
    color: 0x5bb347,
    roughness: 0.65,
    metalness: 0.1,
  });
  const heldBlockMesh = new THREE.Mesh(heldBlockGeo, heldBlockMat);
  heldBlockMesh.position.set(-0.18, 0.02, -0.1);
  heldBlockMesh.rotation.set(0.2, 0.4, 0);
  pickaxeGroup.add(heldBlockMesh);

  root.add(pickaxeGroup);
  root.position.set(0.42, -0.34, -0.62);
  return { root, heldBlockMesh, pickaxeGroup };
}

interface Particle {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}

export class DebrisParticlePool {
  private particles: Particle[] = [];
  private geo: THREE.BoxGeometry;
  private parent: THREE.Scene;

  constructor(scene: THREE.Scene, maxParticles = 96) {
    this.parent = scene;
    this.geo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
    for (let i = 0; i < maxParticles; i++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.7,
      });
      const mesh = new THREE.Mesh(this.geo, mat);
      mesh.visible = false;
      scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(),
        life: 0,
        maxLife: 1,
      });
    }
  }

  spawnBurst(x: number, y: number, z: number, colorHex: string, count = 10, speed = 4.5) {
    let spawned = 0;
    for (let i = 0; i < this.particles.length && spawned < count; i++) {
      const p = this.particles[i];
      if (p.life <= 0) {
        p.mesh.position.set(
          x + (Math.random() - 0.5) * 0.5,
          y + (Math.random() - 0.5) * 0.5,
          z + (Math.random() - 0.5) * 0.5
        );
        const s = 0.6 + Math.random() * 0.8;
        p.mesh.scale.set(s, s, s);
        (p.mesh.material as THREE.MeshStandardMaterial).color.set(colorHex);
        p.vel.set(
          (Math.random() - 0.5) * speed,
          1.8 + Math.random() * speed * 0.75,
          (Math.random() - 0.5) * speed
        );
        p.maxLife = 0.45 + Math.random() * 0.35;
        p.life = p.maxLife;
        p.mesh.visible = true;
        spawned++;
      }
    }
  }

  update(dt: number) {
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.mesh.visible = false;
        continue;
      }
      p.vel.y -= 15 * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      p.mesh.rotation.x += dt * 6;
      p.mesh.rotation.y += dt * 5;
      const alpha = Math.max(0.1, p.life / p.maxLife);
      p.mesh.scale.setScalar(alpha);
    }
  }

  dispose() {
    this.geo.dispose();
    for (const p of this.particles) {
      this.parent.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    }
  }
}
