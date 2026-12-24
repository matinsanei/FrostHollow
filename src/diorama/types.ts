export type SceneActivity = 'skating' | 'swing' | 'kite' | 'camping';

export type SceneMode = 'auto' | SceneActivity;

export type WeatherPreset = 'day' | 'sunset' | 'night';

export type ZoomLevel = 1 | 2;

export type CharacterPose =
  | 'walk'
  | 'skate'
  | 'spin'
  | 'swing_sit'
  | 'swing_push'
  | 'kite_run'
  | 'camp_sit';

export interface Vec2 {
  x: number;
  y: number;
}

export interface CharacterState {
  id: 'a' | 'b';
  name: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  angle: number;
  targetAngle: number;
  stridePhase: number;
  pose: CharacterPose;
  scarfWave: number;
  bobOffset: number;
  roastPhase: number;
  lastTrailX: number;
  lastTrailY: number;
}

export interface SwingState {
  anchorX: number;
  anchorY: number;
  beamZ: number;
  ropeLength: number;
  /** 'push' = B swings while A pushes behind; 'together' = both swing side by side */
  mode: 'push' | 'together';
  phase: number;
  amplitude: number;
  angleA: number;
  angleB: number;
  pushPulse: number;
}

export interface KiteNode {
  x: number;
  y: number;
  z: number;
}

export interface KiteState {
  active: boolean;
  /** World ground projection of the kite */
  x: number;
  y: number;
  /** Altitude in logical pixels */
  z: number;
  vx: number;
  vy: number;
  vz: number;
  bankAngle: number;
  pitchAngle: number;
  stringSlack: number;
  tail: KiteNode[];
}

export interface TrailStamp {
  kind: 'skate' | 'footstep';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  angle: number;
  alpha: number;
}

export type ParticleKind = 'snow' | 'ember' | 'smoke' | 'heart' | 'sparkle' | 'gust';

export interface Particle {
  active: boolean;
  kind: ParticleKind;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  life: number;
  maxLife: number;
  phase: number;
  color: string;
}

export interface PropEntity {
  id: string;
  spriteKey:
    | 'pine_tall'
    | 'pine_med'
    | 'tent'
    | 'swing_frame'
    | 'campfire_ring'
    | 'log_bench'
    | 'snowman'
    | 'lantern_post'
    | 'boulder'
    | 'berry_bush'
    | 'firewood'
    | 'dock_post';
  x: number;
  y: number;
  angle: number;
  shadowRx: number;
  shadowRy: number;
  sliceStep?: number;
}

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetZoom: ZoomLevel;
}

export interface LightingState {
  /** Smoothly interpolated weights for day, sunset, night */
  dayWeight: number;
  sunsetWeight: number;
  nightWeight: number;
  fireFlicker: number;
  starTwinkle: number;
}

export interface SimulationState {
  time: number;
  mode: SceneMode;
  activeScene: SceneActivity;
  phase: 'transition' | 'performing';
  sceneTimer: number;
  sceneDuration: number;
  subPhaseTimer: number;
  skatingSpinning: boolean;
  skatingSpinTimer: number;
  skatingCenterX: number;
  skatingCenterY: number;
  skatingOrbitAngle: number;
  weather: WeatherPreset;
  windStrength: number;
  windPhase: number;
  chars: [CharacterState, CharacterState];
  swing: SwingState;
  kite: KiteState;
  camera: CameraState;
  lighting: LightingState;
  props: PropEntity[];
  particles: Particle[];
  pendingTrails: TrailStamp[];
  heartCooldown: number;
}

export interface SpriteStackDef {
  key: string;
  width: number;
  height: number;
  sliceStep: number;
  slices: string[][];
  palette: Record<string, string>;
}
