import type {
  CameraState,
  CharacterState,
  KiteNode,
  Particle,
  PropEntity,
  SceneActivity,
  SceneMode,
  SimulationState,
  WeatherPreset,
  ZoomLevel,
} from './types';

export const WORLD_W = 480;
export const WORLD_H = 270;

export const LAKE_CENTER_X = 102;
export const LAKE_CENTER_Y = 140;
export const LAKE_RX = 76;
export const LAKE_RY = 82;

export const SWING_ANCHOR_X = 258;
export const SWING_ANCHOR_Y = 86;

export const KITE_CENTER_X = 268;
export const KITE_CENTER_Y = 176;

export const CAMP_FIRE_X = 386;
export const CAMP_FIRE_Y = 160;
export const CAMP_BENCH_X = 386;
export const CAMP_BENCH_Y = 136;
export const TENT_X = 426;
export const TENT_Y = 114;
export const LANTERN_X = 332;
export const LANTERN_Y = 122;

export const SCENE_ORDER: readonly SceneActivity[] = [
  'skating',
  'swing',
  'kite',
  'camping',
];

const PARTICLE_POOL_SIZE = 240;
const SNOW_COUNT = 110;
const AUTO_SCENE_DURATION = 17;

/** Deterministic pseudo-random generator for reproducible tests and organic visuals */
export function seededNoise(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/** Smooth normalized distance to frozen lake edge (< 1 = on frozen ice, > 1 = on snowy meadow) */
export function getLakeField(x: number, y: number): number {
  const dx = x - LAKE_CENTER_X;
  const dy = y - LAKE_CENTER_Y;
  const ang = Math.atan2(dy, dx);
  const wobble =
    1 +
    0.07 * Math.sin(ang * 2 + 0.6) +
    0.045 * Math.cos(ang * 3 - 0.8) +
    0.025 * Math.sin(ang * 5 + 1.2);
  const nx = dx / (LAKE_RX * wobble);
  const ny = dy / (LAKE_RY * wobble);
  return Math.hypot(nx, ny);
}

export function isOnIce(x: number, y: number): boolean {
  return getLakeField(x, y) < 0.96;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export function createInitialProps(): PropEntity[] {
  return [
    // Perimeter & scenic snow-dusted pine trees (framed cleanly away from action clearings)
    { id: 'pine_nw1', spriteKey: 'pine_tall', x: 34, y: 40, angle: 0.2, shadowRx: 9, shadowRy: 4.5 },
    { id: 'pine_nw2', spriteKey: 'pine_med', x: 64, y: 34, angle: 1.1, shadowRx: 7, shadowRy: 3.5 },
    { id: 'pine_n1', spriteKey: 'pine_tall', x: 196, y: 44, angle: 0.5, shadowRx: 9, shadowRy: 4.5 },
    { id: 'pine_n2', spriteKey: 'pine_med', x: 222, y: 36, angle: 2.0, shadowRx: 7, shadowRy: 3.5 },
    { id: 'pine_n3', spriteKey: 'pine_tall', x: 306, y: 42, angle: 1.4, shadowRx: 9, shadowRy: 4.5 },
    { id: 'pine_ne1', spriteKey: 'pine_tall', x: 362, y: 56, angle: 0.8, shadowRx: 9, shadowRy: 4.5 },
    { id: 'pine_ne2', spriteKey: 'pine_med', x: 396, y: 48, angle: 2.5, shadowRx: 7, shadowRy: 3.5 },
    { id: 'pine_ne3', spriteKey: 'pine_tall', x: 448, y: 66, angle: 1.9, shadowRx: 9, shadowRy: 4.5 },
    { id: 'pine_ne4', spriteKey: 'pine_med', x: 462, y: 102, angle: 0.7, shadowRx: 7, shadowRy: 3.5 },
    { id: 'pine_e1', spriteKey: 'pine_tall', x: 458, y: 156, angle: 0.4, shadowRx: 9, shadowRy: 4.5 },
    { id: 'pine_se1', spriteKey: 'pine_med', x: 444, y: 206, angle: 1.7, shadowRx: 7, shadowRy: 3.5 },
    { id: 'pine_se2', spriteKey: 'pine_tall', x: 416, y: 222, angle: 2.8, shadowRx: 9, shadowRy: 4.5 },
    { id: 'pine_sw1', spriteKey: 'pine_med', x: 28, y: 214, angle: 2.2, shadowRx: 7, shadowRy: 3.5 },
    { id: 'pine_sw2', spriteKey: 'pine_tall', x: 174, y: 226, angle: 0.9, shadowRx: 9, shadowRy: 4.5 },

    // Lakeside details: pier posts, snowman, snow-dusted boulders & holly bushes
    { id: 'dock_1', spriteKey: 'dock_post', x: 175, y: 127, angle: 0, shadowRx: 3.5, shadowRy: 2 },
    { id: 'dock_2', spriteKey: 'dock_post', x: 175, y: 147, angle: 0, shadowRx: 3.5, shadowRy: 2 },
    { id: 'snowman', spriteKey: 'snowman', x: 170, y: 74, angle: 1.85, shadowRx: 6, shadowRy: 3.2 },
    { id: 'boulder_1', spriteKey: 'boulder', x: 148, y: 54, angle: 0.3, shadowRx: 7, shadowRy: 4 },
    { id: 'boulder_2', spriteKey: 'boulder', x: 42, y: 226, angle: 1.2, shadowRx: 6.5, shadowRy: 3.6 },
    { id: 'bush_1', spriteKey: 'berry_bush', x: 214, y: 72, angle: 0.4, shadowRx: 5.5, shadowRy: 3 },
    { id: 'bush_2', spriteKey: 'berry_bush', x: 318, y: 92, angle: 1.5, shadowRx: 5.5, shadowRy: 3 },
    { id: 'bush_3', spriteKey: 'berry_bush', x: 348, y: 202, angle: 2.3, shadowRx: 5.5, shadowRy: 3 },

    // Zone 2: Wooden A-Frame Swing Set
    {
      id: 'swing_frame',
      spriteKey: 'swing_frame',
      x: SWING_ANCHOR_X,
      y: SWING_ANCHOR_Y,
      angle: 0,
      shadowRx: 15,
      shadowRy: 5,
    },

    // Meadow-to-Camp Lantern Post
    {
      id: 'lantern_post',
      spriteKey: 'lantern_post',
      x: LANTERN_X,
      y: LANTERN_Y,
      angle: 0,
      shadowRx: 4,
      shadowRy: 2.4,
    },

    // Zone 4: Camp Zone (A-Frame Tent, Log Bench, Stone Campfire, Firewood)
    {
      id: 'tent',
      spriteKey: 'tent',
      x: TENT_X,
      y: TENT_Y,
      angle: 2.35,
      shadowRx: 15,
      shadowRy: 9,
    },
    {
      id: 'log_bench',
      spriteKey: 'log_bench',
      x: CAMP_BENCH_X,
      y: CAMP_BENCH_Y,
      angle: 0,
      shadowRx: 13,
      shadowRy: 4.5,
    },
    {
      id: 'campfire_ring',
      spriteKey: 'campfire_ring',
      x: CAMP_FIRE_X,
      y: CAMP_FIRE_Y,
      angle: 0,
      shadowRx: 9,
      shadowRy: 5.5,
    },
    {
      id: 'firewood',
      spriteKey: 'firewood',
      x: 422,
      y: 154,
      angle: 0.35,
      shadowRx: 6,
      shadowRy: 3.5,
    },
  ];
}

function createParticlePool(): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < PARTICLE_POOL_SIZE; i++) {
    if (i < SNOW_COUNT) {
      pool.push({
        active: true,
        kind: 'snow',
        x: seededNoise(i * 3.1) * WORLD_W,
        y: seededNoise(i * 5.7) * WORLD_H,
        z: 10 + seededNoise(i * 7.3) * 90,
        vx: 4 + seededNoise(i * 2.9) * 8,
        vy: 6 + seededNoise(i * 4.1) * 10,
        vz: 0,
        size: seededNoise(i * 9.7) > 0.72 ? 2 : 1,
        life: 0,
        maxLife: 999,
        phase: seededNoise(i * 11.3) * Math.PI * 2,
        color: '#ffffff',
      });
    } else {
      pool.push({
        active: false,
        kind: 'ember',
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        size: 1,
        life: 0,
        maxLife: 1,
        phase: 0,
        color: '#ff9d42',
      });
    }
  }
  return pool;
}

function createInitialKiteTail(x: number, y: number, z: number): KiteNode[] {
  const tail: KiteNode[] = [];
  for (let i = 0; i < 7; i++) {
    tail.push({ x: x - i * 3, y: y + i * 1.2, z: z - i * 2 });
  }
  return tail;
}

export function createSimulationState(
  initialScene: SceneActivity = 'skating',
  initialWeather: WeatherPreset = 'day'
): SimulationState {
  const charA: CharacterState = {
    id: 'a',
    name: 'Milo',
    x: LAKE_CENTER_X - 18,
    y: LAKE_CENTER_Y - 12,
    z: 0,
    vx: 16,
    vy: 6,
    angle: 0.35,
    targetAngle: 0.35,
    stridePhase: 0,
    pose: 'skate',
    scarfWave: 0,
    bobOffset: 0,
    roastPhase: 0,
    lastTrailX: LAKE_CENTER_X - 18,
    lastTrailY: LAKE_CENTER_Y - 12,
  };

  const charB: CharacterState = {
    id: 'b',
    name: 'Pip',
    x: LAKE_CENTER_X - 8,
    y: LAKE_CENTER_Y + 6,
    z: 0,
    vx: 16,
    vy: 5,
    angle: 0.32,
    targetAngle: 0.32,
    stridePhase: 1.4,
    pose: 'skate',
    scarfWave: 1.1,
    bobOffset: 0,
    roastPhase: 1.5,
    lastTrailX: LAKE_CENTER_X - 8,
    lastTrailY: LAKE_CENTER_Y + 6,
  };

  const state: SimulationState = {
    time: 0,
    mode: 'auto',
    activeScene: initialScene,
    phase: 'performing',
    sceneTimer: 0,
    sceneDuration: AUTO_SCENE_DURATION,
    subPhaseTimer: 0,
    skatingSpinning: false,
    skatingSpinTimer: 4.5,
    skatingCenterX: LAKE_CENTER_X,
    skatingCenterY: LAKE_CENTER_Y,
    skatingOrbitAngle: 0,
    weather: initialWeather,
    windStrength: 0.65,
    windPhase: 0,
    chars: [charA, charB],
    swing: {
      anchorX: SWING_ANCHOR_X,
      anchorY: SWING_ANCHOR_Y,
      beamZ: 18,
      ropeLength: 14,
      mode: 'push',
      phase: 0,
      amplitude: 0.72,
      angleA: 0,
      angleB: 0,
      pushPulse: 0,
    },
    kite: {
      active: initialScene === 'kite',
      x: KITE_CENTER_X + 26,
      y: KITE_CENTER_Y - 22,
      z: 52,
      vx: 0,
      vy: 0,
      vz: 0,
      bankAngle: 0,
      pitchAngle: 0,
      stringSlack: 4,
      tail: createInitialKiteTail(KITE_CENTER_X + 26, KITE_CENTER_Y - 22, 52),
    },
    camera: {
      x: WORLD_W / 2,
      y: WORLD_H / 2,
      zoom: 1,
      targetZoom: 1,
    },
    lighting: {
      dayWeight: initialWeather === 'day' ? 1 : 0,
      sunsetWeight: initialWeather === 'sunset' ? 1 : 0,
      nightWeight: initialWeather === 'night' ? 1 : 0,
      fireFlicker: 1,
      starTwinkle: 0,
    },
    props: createInitialProps(),
    particles: createParticlePool(),
    pendingTrails: [],
    heartCooldown: 2.2,
  };

  if (initialScene !== 'skating') {
    snapCoupleToScene(state, initialScene);
  }
  return state;
}

export function getSceneTargets(scene: SceneActivity): [{ x: number; y: number }, { x: number; y: number }] {
  switch (scene) {
    case 'skating':
      return [
        { x: LAKE_CENTER_X - 18, y: LAKE_CENTER_Y - 10 },
        { x: LAKE_CENTER_X - 6, y: LAKE_CENTER_Y + 8 },
      ];
    case 'swing':
      return [
        { x: SWING_ANCHOR_X + 5, y: SWING_ANCHOR_Y - 12 },
        { x: SWING_ANCHOR_X + 5, y: SWING_ANCHOR_Y + 2 },
      ];
    case 'kite':
      return [
        { x: KITE_CENTER_X - 24, y: KITE_CENTER_Y + 6 },
        { x: KITE_CENTER_X + 6, y: KITE_CENTER_Y + 12 },
      ];
    case 'camping':
      return [
        { x: CAMP_BENCH_X - 6, y: CAMP_BENCH_Y + 1 },
        { x: CAMP_BENCH_X + 6, y: CAMP_BENCH_Y + 1 },
      ];
  }
}

function snapCoupleToScene(state: SimulationState, scene: SceneActivity): void {
  const [tA, tB] = getSceneTargets(scene);
  state.chars[0].x = tA.x;
  state.chars[0].y = tA.y;
  state.chars[0].lastTrailX = tA.x;
  state.chars[0].lastTrailY = tA.y;
  state.chars[1].x = tB.x;
  state.chars[1].y = tB.y;
  state.chars[1].lastTrailX = tB.x;
  state.chars[1].lastTrailY = tB.y;
  state.phase = 'performing';
  state.kite.active = scene === 'kite';
}

export function setSceneMode(state: SimulationState, mode: SceneMode): void {
  state.mode = mode;
  if (mode === 'auto') {
    // Resume autonomous cycle from current activeScene
    state.sceneTimer = Math.min(state.sceneTimer, state.sceneDuration * 0.5);
    return;
  }
  if (state.activeScene !== mode) {
    state.activeScene = mode;
    state.phase = 'transition';
    state.sceneTimer = 0;
    state.subPhaseTimer = 0;
    state.skatingSpinning = false;
    state.swing.mode = 'push';
    state.kite.active = false;
  }
}

export function setWeatherPreset(state: SimulationState, weather: WeatherPreset): void {
  state.weather = weather;
}

export function setZoomLevel(state: SimulationState, zoom: ZoomLevel): void {
  state.camera.targetZoom = zoom;
}

function spawnParticle(
  state: SimulationState,
  kind: Particle['kind'],
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  size: number,
  maxLife: number,
  color: string
): void {
  for (let i = SNOW_COUNT; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) {
      p.active = true;
      p.kind = kind;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
      p.size = size;
      p.life = 0;
      p.maxLife = maxLife;
      p.phase = seededNoise(state.time * 31 + i) * Math.PI * 2;
      p.color = color;
      return;
    }
  }
}

/** Gentle interactive snow swirl when viewer clicks the diorama */
export function triggerAmbientGust(state: SimulationState, worldX: number, worldY: number): void {
  const x = clamp(worldX, 16, WORLD_W - 16);
  const y = clamp(worldY, 16, WORLD_H - 16);
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + seededNoise(state.time + i) * 0.5;
    const speed = 12 + seededNoise(i * 4.3 + state.time) * 16;
    spawnParticle(
      state,
      'sparkle',
      x + Math.cos(ang) * 3,
      y + Math.sin(ang) * 2,
      4 + seededNoise(i * 7.1) * 8,
      Math.cos(ang) * speed + state.windStrength * 10,
      Math.sin(ang) * speed * 0.6,
      10 + seededNoise(i * 3.7) * 14,
      i % 3 === 0 ? 2 : 1,
      0.9 + seededNoise(i * 5.9) * 0.7,
      state.weather === 'sunset' ? '#ffe0a8' : '#e8f6ff'
    );
  }
}

function emitTrailIfMoved(state: SimulationState, ch: CharacterState): void {
  if (ch.z > 1.5) {
    ch.lastTrailX = ch.x;
    ch.lastTrailY = ch.y;
    return;
  }
  const dx = ch.x - ch.lastTrailX;
  const dy = ch.y - ch.lastTrailY;
  const dist = Math.hypot(dx, dy);
  const onIce = isOnIce(ch.x, ch.y);
  const minDist = onIce ? 2.2 : 5.4;

  if (dist >= minDist) {
    if (dist < 18) {
      state.pendingTrails.push({
        kind: onIce ? 'skate' : 'footstep',
        x1: ch.lastTrailX,
        y1: ch.lastTrailY,
        x2: ch.x,
        y2: ch.y,
        angle: ch.angle,
        alpha: onIce ? 0.42 : 0.24,
      });
    }
    ch.lastTrailX = ch.x;
    ch.lastTrailY = ch.y;
  }
}

function stepTransitionToScene(state: SimulationState, dt: number): void {
  const [targetA, targetB] = getSceneTargets(state.activeScene);
  const targets = [targetA, targetB];
  let allArrived = true;

  for (let i = 0; i < 2; i++) {
    const ch = state.chars[i];
    const tgt = targets[i];
    const dx = tgt.x - ch.x;
    const dy = tgt.y - ch.y;
    const dist = Math.hypot(dx, dy);

    ch.z = lerp(ch.z, 0, Math.min(1, dt * 10));
    if (dist > 2.4) {
      allArrived = false;
      const speed = state.mode === 'auto' ? 42 : 84;
      const desiredVx = (dx / dist) * speed;
      const desiredVy = (dy / dist) * speed;
      const onIce = isOnIce(ch.x, ch.y);
      const accel = onIce ? 3.5 : 8.5;
      ch.vx = lerp(ch.vx, desiredVx, Math.min(1, dt * accel));
      ch.vy = lerp(ch.vy, desiredVy, Math.min(1, dt * accel));
      ch.x = clamp(ch.x + ch.vx * dt, 18, WORLD_W - 18);
      ch.y = clamp(ch.y + ch.vy * dt, 34, WORLD_H - 22);
      ch.targetAngle = Math.atan2(ch.vy, ch.vx);
      ch.angle = lerpAngle(ch.angle, ch.targetAngle, Math.min(1, dt * 8));
      const spd = Math.hypot(ch.vx, ch.vy);
      ch.stridePhase += spd * dt * 0.28;
      ch.bobOffset = Math.abs(Math.sin(ch.stridePhase)) * (onIce ? 0.4 : 1.1);
      ch.pose = onIce ? 'skate' : 'walk';
      emitTrailIfMoved(state, ch);
    } else {
      ch.x = lerp(ch.x, tgt.x, Math.min(1, dt * 10));
      ch.y = lerp(ch.y, tgt.y, Math.min(1, dt * 10));
      ch.vx *= 0.7;
      ch.vy *= 0.7;
      ch.bobOffset = 0;
    }
  }

  if (allArrived) {
    state.phase = 'performing';
    state.sceneTimer = 0;
    state.subPhaseTimer = 0;
    state.kite.active = state.activeScene === 'kite';
    if (state.activeScene === 'kite') {
      const holder = state.chars[0];
      state.kite.x = holder.x + 28;
      state.kite.y = holder.y - 18;
      state.kite.z = 48;
      state.kite.tail = createInitialKiteTail(state.kite.x, state.kite.y, state.kite.z);
    }
  }
}

function stepSkatingScene(state: SimulationState, dt: number): void {
  const [a, b] = state.chars;
  state.subPhaseTimer += dt;
  state.skatingSpinTimer -= dt;

  // Periodically hold hands and spin in a charming circle!
  if (!state.skatingSpinning && state.skatingSpinTimer <= 0) {
    state.skatingSpinning = true;
    state.skatingSpinTimer = 3.6;
    state.skatingCenterX = clamp((a.x + b.x) * 0.5, LAKE_CENTER_X - 28, LAKE_CENTER_X + 28);
    state.skatingCenterY = clamp((a.y + b.y) * 0.5, LAKE_CENTER_Y - 26, LAKE_CENTER_Y + 26);
    state.skatingOrbitAngle = Math.atan2(a.y - state.skatingCenterY, a.x - state.skatingCenterX);
  } else if (state.skatingSpinning && state.skatingSpinTimer <= 0) {
    state.skatingSpinning = false;
    state.skatingSpinTimer = 5.4;
  }

  if (state.skatingSpinning) {
    // Hand-in-hand joyful ice spin!
    const spinSpeed = 3.2;
    state.skatingOrbitAngle += spinSpeed * dt;
    const radius = 8.5;
    const cx = state.skatingCenterX;
    const cy = state.skatingCenterY;

    const ax = cx + Math.cos(state.skatingOrbitAngle) * radius;
    const ay = cy + Math.sin(state.skatingOrbitAngle) * radius * 0.85;
    const bx = cx - Math.cos(state.skatingOrbitAngle) * radius;
    const by = cy - Math.sin(state.skatingOrbitAngle) * radius * 0.85;

    a.vx = (ax - a.x) / Math.max(0.01, dt);
    a.vy = (ay - a.y) / Math.max(0.01, dt);
    b.vx = (bx - b.x) / Math.max(0.01, dt);
    b.vy = (by - b.y) / Math.max(0.01, dt);

    a.x = lerp(a.x, ax, Math.min(1, dt * 10));
    a.y = lerp(a.y, ay, Math.min(1, dt * 10));
    b.x = lerp(b.x, bx, Math.min(1, dt * 10));
    b.y = lerp(b.y, by, Math.min(1, dt * 10));

    // Face each other while spinning!
    a.angle = lerpAngle(a.angle, Math.atan2(b.y - a.y, b.x - a.x), Math.min(1, dt * 12));
    b.angle = lerpAngle(b.angle, Math.atan2(a.y - b.y, a.x - b.x), Math.min(1, dt * 12));
    a.pose = 'spin';
    b.pose = 'spin';
    a.z = 0;
    b.z = 0;
    a.bobOffset = Math.sin(state.time * 8) * 0.35;
    b.bobOffset = Math.sin(state.time * 8 + Math.PI) * 0.35;
    a.stridePhase += dt * 4;
    b.stridePhase += dt * 4;
    emitTrailIfMoved(state, a);
    emitTrailIfMoved(state, b);

    // Emit occasional sparkle dust from spinning skates
    if (Math.floor(state.time * 12) !== Math.floor((state.time - dt) * 12)) {
      spawnParticle(
        state,
        'sparkle',
        cx + (seededNoise(state.time * 9) - 0.5) * 16,
        cy + (seededNoise(state.time * 13) - 0.5) * 12,
        2,
        (seededNoise(state.time * 17) - 0.5) * 12,
        (seededNoise(state.time * 19) - 0.5) * 8,
        12,
        1,
        0.55,
        '#ffffff'
      );
    }
    return;
  }

  // Sweeping low-friction figure-8 / curved gliding side-by-side across the frozen pond!
  const t = state.subPhaseTimer * 0.42;
  const guideX = LAKE_CENTER_X + Math.sin(t) * 44;
  const guideY = LAKE_CENTER_Y + Math.sin(t * 2) * 38;
  const dGuideX = Math.cos(t) * 44 * 0.42;
  const dGuideY = Math.cos(t * 2) * 38 * 0.84;
  const heading = Math.atan2(dGuideY, dGuideX);
  const perpX = -Math.sin(heading);
  const perpY = Math.cos(heading);
  const separation = 10.5;

  const targets = [
    { x: guideX + perpX * separation, y: guideY + perpY * separation },
    { x: guideX - perpX * separation, y: guideY - perpY * separation },
  ];

  for (let i = 0; i < 2; i++) {
    const ch = state.chars[i];
    const tgt = targets[i];
    // Low-friction ice physics: gentle steering thrust + momentum preservation!
    const steerX = (tgt.x - ch.x) * 2.4;
    const steerY = (tgt.y - ch.y) * 2.4;
    ch.vx += steerX * dt;
    ch.vy += steerY * dt;
    // Gentle ice drag so they drift smoothly through curves
    const drag = Math.pow(0.24, dt);
    ch.vx *= drag;
    ch.vy *= drag;
    // Clamp top gliding speed
    const spd = Math.hypot(ch.vx, ch.vy);
    const maxSpd = 52;
    if (spd > maxSpd) {
      ch.vx = (ch.vx / spd) * maxSpd;
      ch.vy = (ch.vy / spd) * maxSpd;
    }

    ch.x += ch.vx * dt;
    ch.y += ch.vy * dt;

    // Soft containment inside frozen lake ice
    const field = getLakeField(ch.x, ch.y);
    if (field > 0.84) {
      const pullX = LAKE_CENTER_X - ch.x;
      const pullY = LAKE_CENTER_Y - ch.y;
      const pullLen = Math.max(0.01, Math.hypot(pullX, pullY));
      ch.vx += (pullX / pullLen) * 58 * dt;
      ch.vy += (pullY / pullLen) * 58 * dt;
      ch.x = lerp(ch.x, LAKE_CENTER_X, dt * 1.4);
      ch.y = lerp(ch.y, LAKE_CENTER_Y, dt * 1.4);
    }

    if (spd > 3) {
      ch.targetAngle = Math.atan2(ch.vy, ch.vx);
      ch.angle = lerpAngle(ch.angle, ch.targetAngle, Math.min(1, dt * 5.5));
    }
    ch.stridePhase += spd * dt * 0.16;
    ch.bobOffset = Math.sin(ch.stridePhase) * 0.35;
    ch.z = 0;
    ch.pose = 'skate';
    emitTrailIfMoved(state, ch);
  }
}

function stepSwingScene(state: SimulationState, dt: number): void {
  const [a, b] = state.chars;
  const sw = state.swing;
  state.subPhaseTimer += dt;

  // Alternate halfway through between pushing and both swinging together in sync!
  sw.mode = Math.floor(state.subPhaseTimer / 8.5) % 2 === 0 ? 'push' : 'together';
  sw.phase += dt * 2.35;

  const swingOsc = Math.sin(sw.phase);
  const swingVel = Math.cos(sw.phase);
  sw.amplitude = sw.mode === 'push' ? 0.78 : 0.62;
  sw.angleB = swingOsc * sw.amplitude;

  const seatBX = sw.anchorX + 5;
  const seatAX = sw.anchorX - 5;

  // Character B always swings on the right seat
  const offsetBY = Math.sin(sw.angleB) * sw.ropeLength;
  const liftBZ = (1 - Math.cos(sw.angleB)) * sw.ropeLength;
  b.x = lerp(b.x, seatBX, Math.min(1, dt * 10));
  b.y = lerp(b.y, sw.anchorY + offsetBY, Math.min(1, dt * 14));
  b.z = lerp(b.z, 2.2 + liftBZ, Math.min(1, dt * 14));
  b.angle = lerpAngle(b.angle, Math.PI / 2, Math.min(1, dt * 10));
  b.vx = 0;
  b.vy = swingVel * sw.amplitude * sw.ropeLength;
  b.pose = 'swing_sit';
  b.bobOffset = 0;
  b.stridePhase = 0;

  if (sw.mode === 'push') {
    // Character A stands gently behind and leans forward to push at the back-swing apex!
    sw.angleA = lerp(sw.angleA, Math.sin(sw.phase * 0.6) * 0.08, Math.min(1, dt * 5));
    const nearBackApex = clamp((-swingOsc - 0.35) / 0.65, 0, 1);
    sw.pushPulse = lerp(sw.pushPulse, nearBackApex, Math.min(1, dt * 12));

    const pushTargetX = seatBX;
    const pushTargetY = sw.anchorY - 12.5 + sw.pushPulse * 4.5;
    a.x = lerp(a.x, pushTargetX, Math.min(1, dt * 8));
    a.y = lerp(a.y, pushTargetY, Math.min(1, dt * 10));
    a.z = lerp(a.z, 0, Math.min(1, dt * 10));
    a.angle = lerpAngle(a.angle, Math.PI / 2, Math.min(1, dt * 10));
    a.vx = 0;
    a.vy = 0;
    a.pose = 'swing_push';
    a.bobOffset = sw.pushPulse * 0.8;
    a.stridePhase = sw.pushPulse * 1.5;
  } else {
    // Both sit side-by-side swinging together in gentle sync!
    sw.pushPulse = 0;
    sw.angleA = Math.sin(sw.phase - 0.32) * sw.amplitude;
    const offsetAY = Math.sin(sw.angleA) * sw.ropeLength;
    const liftAZ = (1 - Math.cos(sw.angleA)) * sw.ropeLength;
    a.x = lerp(a.x, seatAX, Math.min(1, dt * 8));
    a.y = lerp(a.y, sw.anchorY + offsetAY, Math.min(1, dt * 12));
    a.z = lerp(a.z, 2.2 + liftAZ, Math.min(1, dt * 12));
    a.angle = lerpAngle(a.angle, Math.PI / 2, Math.min(1, dt * 10));
    a.vx = 0;
    a.vy = 0;
    a.pose = 'swing_sit';
    a.bobOffset = 0;
    a.stridePhase = 0;
  }

  // Occasional warm heart while swinging together
  state.heartCooldown -= dt;
  if (state.heartCooldown <= 0) {
    state.heartCooldown = 4.6;
    spawnParticle(
      state,
      'heart',
      (a.x + b.x) * 0.5,
      (a.y + b.y) * 0.5,
      16 + Math.max(a.z, b.z),
      state.windStrength * 3,
      -2,
      11,
      1,
      2.2,
      '#f25f6e'
    );
  }
}

function stepKiteScene(state: SimulationState, dt: number): void {
  const [a, b] = state.chars;
  const kite = state.kite;
  kite.active = true;
  state.subPhaseTimer += dt;

  // Character A runs playfully in wide breezy ovals across the windy clearing holding the kite string
  const t = state.subPhaseTimer * 0.58;
  const runTargetX = KITE_CENTER_X + Math.cos(t) * 44;
  const runTargetY = KITE_CENTER_Y + Math.sin(t * 1.5) * 20;

  const dxA = runTargetX - a.x;
  const dyA = runTargetY - a.y;
  a.vx = lerp(a.vx, dxA * 2.2, Math.min(1, dt * 6));
  a.vy = lerp(a.vy, dyA * 2.2, Math.min(1, dt * 6));
  a.x = clamp(a.x + a.vx * dt, 200, 336);
  a.y = clamp(a.y + a.vy * dt, 146, 212);
  a.z = 0;
  const spdA = Math.hypot(a.vx, a.vy);
  if (spdA > 2) {
    a.angle = lerpAngle(a.angle, Math.atan2(a.vy, a.vx), Math.min(1, dt * 8));
  }
  a.stridePhase += spdA * dt * 0.34;
  a.bobOffset = Math.abs(Math.sin(a.stridePhase)) * 1.4;
  a.pose = 'kite_run';
  emitTrailIfMoved(state, a);

  // Character B jogs cheerfully nearby, tracking and admiring the kite
  const runBTargetX = clamp(a.x + 18 * Math.cos(t + 1.1) + 12, 204, 336);
  const runBTargetY = clamp(a.y + 14 * Math.sin(t + 0.7) + 6, 150, 214);
  b.vx = lerp(b.vx, (runBTargetX - b.x) * 2.0, Math.min(1, dt * 5.5));
  b.vy = lerp(b.vy, (runBTargetY - b.y) * 2.0, Math.min(1, dt * 5.5));
  b.x = clamp(b.x + b.vx * dt, 200, 336);
  b.y = clamp(b.y + b.vy * dt, 146, 214);
  b.z = 0;
  const spdB = Math.hypot(b.vx, b.vy);
  const lookAtKite = Math.atan2(kite.y - b.y, kite.x - b.x);
  b.angle = lerpAngle(b.angle, spdB > 14 ? Math.atan2(b.vy, b.vx) : lookAtKite, Math.min(1, dt * 6));
  b.stridePhase += spdB * dt * 0.32;
  b.bobOffset = Math.abs(Math.sin(b.stridePhase)) * 1.25;
  b.pose = 'kite_run';
  emitTrailIfMoved(state, b);

  // Wind physics for the soaring colorful diamond kite!
  const gust = Math.sin(state.time * 1.9) * 0.5 + Math.sin(state.time * 3.7) * 0.25;
  const desiredKiteX = a.x + 28 + state.windStrength * 22 + Math.sin(state.time * 1.6) * 14;
  const desiredKiteY = a.y - 16 + Math.cos(state.time * 1.3) * 10;
  const desiredKiteZ = 48 + state.windStrength * 12 + gust * 10;

  kite.vx = lerp(kite.vx, (desiredKiteX - kite.x) * 3.2, Math.min(1, dt * 4.5));
  kite.vy = lerp(kite.vy, (desiredKiteY - kite.y) * 3.2, Math.min(1, dt * 4.5));
  kite.vz = lerp(kite.vz, (desiredKiteZ - kite.z) * 3.0, Math.min(1, dt * 4.2));

  kite.x += kite.vx * dt;
  kite.y += kite.vy * dt;
  kite.z = clamp(kite.z + kite.vz * dt, 30, 74);
  kite.bankAngle = clamp(kite.vx * 0.015 + Math.sin(state.time * 2.8) * 0.24, -0.55, 0.55);
  kite.pitchAngle = Math.sin(state.time * 2.2) * 0.16;
  kite.stringSlack = clamp(6 - state.windStrength * 3.5, 1.5, 7);

  // Fluttering 7-node ribbon tail trailing downwind
  for (let i = 0; i < kite.tail.length; i++) {
    const node = kite.tail[i];
    const prev = i === 0 ? { x: kite.x, y: kite.y, z: kite.z - 3 } : kite.tail[i - 1];
    const flutter = Math.sin(state.time * 9.5 - i * 0.85) * (1.2 + i * 0.35);
    const targetNodeX = prev.x + 2.4 + state.windStrength * 1.6;
    const targetNodeY = prev.y + 0.6 + flutter * 0.45;
    const targetNodeZ = prev.z - 2.1 + flutter * 0.5;
    const follow = Math.min(1, dt * 16);
    node.x = lerp(node.x, targetNodeX, follow);
    node.y = lerp(node.y, targetNodeY, follow);
    node.z = lerp(node.z, targetNodeZ, follow);
  }
}

function stepCampingScene(state: SimulationState, dt: number): void {
  const [a, b] = state.chars;
  state.subPhaseTimer += dt;

  // Sit cozily side-by-side on the log bench facing south toward the warm crackling campfire!
  const seatPositions = [
    { x: CAMP_BENCH_X - 5.5, y: CAMP_BENCH_Y + 0.5 },
    { x: CAMP_BENCH_X + 5.5, y: CAMP_BENCH_Y + 0.5 },
  ];

  for (let i = 0; i < 2; i++) {
    const ch = state.chars[i];
    const seat = seatPositions[i];
    ch.x = lerp(ch.x, seat.x, Math.min(1, dt * 8));
    ch.y = lerp(ch.y, seat.y, Math.min(1, dt * 8));
    ch.z = lerp(ch.z, 2.4, Math.min(1, dt * 8));
    ch.vx = 0;
    ch.vy = 0;
    // Slight warm lean toward each other while facing the fire!
    const fireAngle = Math.atan2(CAMP_FIRE_Y - ch.y, CAMP_FIRE_X - ch.x);
    ch.angle = lerpAngle(ch.angle, fireAngle, Math.min(1, dt * 8));
    ch.pose = 'camp_sit';
    ch.stridePhase = 0;
    ch.roastPhase += dt * (2.2 + i * 0.35);
    ch.bobOffset = Math.sin(ch.roastPhase * 0.7) * 0.25;
  }

  // Emit adorable floating pixel hearts above the couple!
  state.heartCooldown -= dt;
  if (state.heartCooldown <= 0) {
    state.heartCooldown = 2.4 + seededNoise(state.time * 7.3) * 1.4;
    const offsetX = (seededNoise(state.time * 13.7) - 0.5) * 12;
    spawnParticle(
      state,
      'heart',
      CAMP_BENCH_X + offsetX,
      CAMP_BENCH_Y - 1,
      16,
      (seededNoise(state.time * 5.1) - 0.5) * 4 + state.windStrength * 2.5,
      -1.5,
      11.5,
      1,
      2.6,
      seededNoise(state.time * 19.3) > 0.35 ? '#f56275' : '#ff8fa3'
    );
  }
}

function stepCampfireParticles(state: SimulationState, dt: number): void {
  // Always keep the campfire cozily crackling in the Camp Zone!
  const emberRate = state.activeScene === 'camping' ? 7.5 : 4.2;
  if (Math.floor(state.time * emberRate) !== Math.floor((state.time - dt) * emberRate)) {
    const n = seededNoise(state.time * 43.1);
    spawnParticle(
      state,
      'ember',
      CAMP_FIRE_X + (n - 0.5) * 6,
      CAMP_FIRE_Y + (seededNoise(state.time * 17.9) - 0.5) * 4,
      6 + n * 3,
      (seededNoise(state.time * 29.3) - 0.4) * 8 + state.windStrength * 6,
      (seededNoise(state.time * 11.7) - 0.5) * 4,
      14 + n * 12,
      1,
      1.1 + n * 0.8,
      n > 0.45 ? '#ffb84d' : '#ff6b2b'
    );
  }

  const smokeRate = 2.8;
  if (Math.floor(state.time * smokeRate) !== Math.floor((state.time - dt) * smokeRate)) {
    const n = seededNoise(state.time * 23.7);
    spawnParticle(
      state,
      'smoke',
      CAMP_FIRE_X + (n - 0.5) * 4,
      CAMP_FIRE_Y - 1,
      10,
      3 + state.windStrength * 7,
      -2 + (n - 0.5) * 2,
      9 + n * 5,
      2 + (n > 0.6 ? 1 : 0),
      2.1 + n * 1.1,
      '#cbd5e1'
    );
  }
}

function stepParticles(state: SimulationState, dt: number): void {
  const windX = (0.5 + state.windStrength) * 14;
  for (let i = 0; i < state.particles.length; i++) {
    const p = state.particles[i];
    if (!p.active) continue;

    if (p.kind === 'snow') {
      const sway = Math.sin(state.time * 1.4 + p.phase) * 7;
      p.x += (windX * 0.65 + sway) * dt;
      p.y += p.vy * dt;
      p.z -= 4 * dt;
      if (p.x > WORLD_W + 6) p.x = -6;
      if (p.x < -6) p.x = WORLD_W + 6;
      if (p.y > WORLD_H + 6) {
        p.y = -6;
        p.x = seededNoise(state.time * 13 + i) * WORLD_W;
      }
      if (p.z <= 0) {
        p.z = 70 + seededNoise(state.time * 7 + i) * 40;
      }
      continue;
    }

    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      continue;
    }

    if (p.kind === 'heart') {
      p.x += (p.vx + Math.sin(state.time * 4.5 + p.phase) * 5) * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    } else if (p.kind === 'ember') {
      p.x += (p.vx + Math.sin(state.time * 8 + p.phase) * 6) * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz *= Math.pow(0.85, dt);
    } else if (p.kind === 'smoke') {
      p.x += (p.vx + Math.sin(state.time * 2 + p.phase) * 4) * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    } else {
      // sparkle / gust
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z = Math.max(0, p.z + p.vz * dt);
      p.vz -= 14 * dt;
    }
  }
}

export function computeClampedCameraTarget(
  coupleMidX: number,
  coupleMidY: number,
  zoom: number
): { x: number; y: number } {
  if (zoom <= 1.01) {
    return { x: WORLD_W / 2, y: WORLD_H / 2 };
  }
  const halfViewW = WORLD_W / (2 * zoom);
  const halfViewH = WORLD_H / (2 * zoom);
  return {
    x: clamp(coupleMidX, halfViewW, WORLD_W - halfViewW),
    y: clamp(coupleMidY, halfViewH, WORLD_H - halfViewH),
  };
}

function stepCamera(state: SimulationState, dt: number): void {
  const cam: CameraState = state.camera;
  cam.zoom = lerp(cam.zoom, cam.targetZoom, Math.min(1, dt * 4.5));

  const midX = (state.chars[0].x + state.chars[1].x) * 0.5;
  let midY = (state.chars[0].y + state.chars[1].y) * 0.5 - 6;
  if (state.activeScene === 'kite' && state.kite.active) {
    midY -= 12; // frame both couple and soaring kite nicely in 2x zoom!
  }

  const target = computeClampedCameraTarget(midX, midY, cam.zoom);
  const smooth = cam.targetZoom > 1 ? 4.2 : 5.0;
  cam.x = lerp(cam.x, target.x, Math.min(1, dt * smooth));
  cam.y = lerp(cam.y, target.y, Math.min(1, dt * smooth));
}

function stepLighting(state: SimulationState, dt: number): void {
  const l = state.lighting;
  const speed = Math.min(1, dt * 2.8);
  l.dayWeight = lerp(l.dayWeight, state.weather === 'day' ? 1 : 0, speed);
  l.sunsetWeight = lerp(l.sunsetWeight, state.weather === 'sunset' ? 1 : 0, speed);
  l.nightWeight = lerp(l.nightWeight, state.weather === 'night' ? 1 : 0, speed);
  l.fireFlicker =
    0.88 +
    Math.sin(state.time * 13.7) * 0.06 +
    Math.sin(state.time * 23.1) * 0.04 +
    Math.cos(state.time * 7.3) * 0.04;
  l.starTwinkle = state.time;
}

export function stepSimulation(state: SimulationState, rawDt: number): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  if (dt <= 0) return;

  state.time += dt;
  state.pendingTrails.length = 0;

  // Dynamic gentle wind gusts
  state.windPhase += dt * 0.75;
  const baseWind = state.activeScene === 'kite' ? 0.95 : 0.55;
  state.windStrength = baseWind + Math.sin(state.windPhase) * 0.25 + Math.sin(state.windPhase * 2.3) * 0.12;

  // Autonomous cycling through the 4 vignettes when in Auto mode
  if (state.mode === 'auto' && state.phase === 'performing') {
    state.sceneTimer += dt;
    if (state.sceneTimer >= state.sceneDuration) {
      const idx = SCENE_ORDER.indexOf(state.activeScene);
      const nextScene = SCENE_ORDER[(idx + 1) % SCENE_ORDER.length];
      state.activeScene = nextScene;
      state.phase = 'transition';
      state.sceneTimer = 0;
      state.subPhaseTimer = 0;
      state.skatingSpinning = false;
      state.kite.active = false;
    }
  }

  // Update character choreography & physics
  if (state.phase === 'transition') {
    stepTransitionToScene(state, dt);
  } else {
    switch (state.activeScene) {
      case 'skating':
        stepSkatingScene(state, dt);
        break;
      case 'swing':
        stepSwingScene(state, dt);
        break;
      case 'kite':
        stepKiteScene(state, dt);
        break;
      case 'camping':
        stepCampingScene(state, dt);
        break;
    }
  }

  // Gentle scarf flutter for both characters
  state.chars[0].scarfWave += dt * (4 + state.windStrength * 3);
  state.chars[1].scarfWave += dt * (4.2 + state.windStrength * 3);

  // Relax empty swing gently when not in swing scene
  if (state.activeScene !== 'swing' || state.phase !== 'performing') {
    state.swing.angleA = lerp(state.swing.angleA, Math.sin(state.time * 1.1) * 0.05, Math.min(1, dt * 3));
    state.swing.angleB = lerp(state.swing.angleB, Math.sin(state.time * 1.1 + 0.5) * 0.05, Math.min(1, dt * 3));
    state.swing.pushPulse = lerp(state.swing.pushPulse, 0, Math.min(1, dt * 6));
  }

  stepCampfireParticles(state, dt);
  stepParticles(state, dt);
  stepCamera(state, dt);
  stepLighting(state, dt);
}
