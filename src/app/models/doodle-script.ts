import {
  DOODLE_POSE_PRESETS,
  DoodleAnimation,
  DoodleEmblem,
  DoodleExpression,
  DoodleHandPose,
  DoodleHeadEffect,
  DoodleJointAngles,
  DoodleJointKey,
  DoodleLimbKey,
  DoodlePoseName,
  DoodlePropType,
} from '../components/doodle-character/doodle-character';

export type StageBackground = 'warm' | 'white' | 'grid' | 'dark' | 'stage';
export type StageAspectRatio = '9:16' | '16:9' | '1:1' | '4:3';

export type EasingName =
  | 'linear'
  | 'easeIn'
  | 'easeOut'
  | 'easeInOut'
  | 'easeOutCubic'
  | 'easeOutBack'
  | 'step';

export type DoodleActionType =
  | 'none'
  | 'idle'
  | 'walk'
  | 'run'
  | 'wave'
  | 'sob'
  | 'jump'
  | 'cheer';

export interface DoodleActionConfig {
  type: DoodleActionType;
  /** Stride/cycle frequency multiplier (1.0 = natural default cadence). */
  cadence?: number;
  /** Motion amplitude multiplier (0..2, default 1.0). */
  intensity?: number;
}

export type DoodleActionSpec = DoodleActionType | DoodleActionConfig;

export type DoodleLimbAngles = Record<DoodleLimbKey, number>;

export interface DoodleCharacterColors {
  colorBase: string;
  colorShade: string;
  colorBlush: string;
  colorEmblem: string;
  strokeColor: string;
}

export interface DoodleGaze {
  /** Horizontal eye gaze (-1 = back, 0 = center, +1 = forward). */
  x?: number;
  /** Vertical eye gaze (-1 = up, 0 = center, +1 = down). */
  y?: number;
}

export interface DoodleScenePatch {
  // Ground-anchored stage placement (% of stage width/height)
  x?: number;
  y?: number;
  scale?: number;
  /** Volume-preserving squash (-) / stretch (+), range roughly -0.2 .. +0.2. */
  squash?: number;
  /** Character facing direction ('right' = default, 'left' = mirrored). */
  facing?: 'right' | 'left';
  /** Alias for facing === 'left'. */
  flipX?: boolean;

  // Posture & procedural action
  pose?: DoodlePoseName;
  /** Explicit overrides on any of the 14 skeleton joints (degrees). */
  joints?: Partial<DoodleJointAngles>;
  /** Backward-compatible alias for joints. */
  limbs?: Partial<DoodleJointAngles>;
  /** Procedural biomechanical motion layer ('walk', 'sob', 'idle', 'wave', etc.). */
  action?: DoodleActionSpec;
  /** Backward-compatible alias for action. */
  animation?: DoodleAnimation;
  animationSpeed?: number;
  paused?: boolean;

  // Facial acting & style
  expression?: DoodleExpression;
  look?: DoodleGaze;
  /** Set both hands ('open', 'relaxed', 'cup', 'fist', 'point', 'thumbsUp', 'auto') or per-side. */
  hands?: DoodleHandPose | { left?: DoodleHandPose; right?: DoodleHandPose };
  handL?: DoodleHandPose;
  handR?: DoodleHandPose;
  /** Hand-held props for storytelling ('pointer-wand', 'water-bucket', 'sign-L', etc.) */
  propL?: DoodlePropType;
  propR?: DoodlePropType;
  propText?: string;
  /** Crown reaction effect ('lightbulb', 'sweat', 'question', 'exclamation', 'sparkles') */
  headEffect?: DoodleHeadEffect;
  emblem?: DoodleEmblem;
  strokeScale?: number;
  colors?: Partial<DoodleCharacterColors>;

  // Stage & dialogue
  background?: StageBackground;
  aspectRatio?: StageAspectRatio;
  speech?: string;
  /** Backward-compatible alias for speech. */
  speechText?: string;
}

export interface DoodleSceneStart extends DoodleScenePatch {
  x: number;
  y: number;
}

export interface DoodleKeyframe extends DoodleScenePatch {
  /** Time in seconds from the start of this scene (e.g. 0.4, 1.5). */
  at?: number;
  /** Exact 0-indexed frame within this scene (alternative to `at`). */
  frame?: number;
  /** Easing curve used to reach this keyframe (default: 'easeInOut' for keyframes, 'step' for legacy frames). */
  easing?: EasingName;
  /** Legacy step/delta mode when using explicit frame patches. */
  mode?: 'set' | 'delta';
}

export type DoodleFrameChange = DoodleKeyframe;

export interface DoodleSceneScript {
  id?: string;
  name?: string;
  /** Scene duration in seconds (recommended, e.g. 2.0). */
  duration?: number;
  /** Alias for duration in seconds. */
  durationSec?: number;
  /** Exact scene duration in frames (overrides duration/durationSec if set). */
  durationFrames?: number;
  background?: StageBackground;
  aspectRatio?: StageAspectRatio;
  /** Initial placement, posture, action, and expression at t = 0 of the scene. */
  start: DoodleSceneStart;
  /** Smoothly interpolated timeline keyframes within this scene. */
  keyframes?: DoodleKeyframe[];
  /** Optional explicit frame-indexed changes (defaults to 'step' unless easing is set). */
  frames?: DoodleKeyframe[];
}

export interface DoodleVideoScript {
  version?: number;
  fps: number;
  stage?: {
    aspectRatio?: StageAspectRatio;
    background?: StageBackground;
  };
  character?: {
    emblem?: DoodleEmblem;
    strokeScale?: number;
    colors?: Partial<DoodleCharacterColors>;
  };
  /** Top-level shorthand aliases */
  aspectRatio?: StageAspectRatio;
  background?: StageBackground;
  style?: {
    emblem?: DoodleEmblem;
    strokeScale?: number;
    colors?: Partial<DoodleCharacterColors>;
  };
  scenes: DoodleSceneScript[];
}

export interface EvaluatedSceneState {
  x: number;
  y: number;
  scale: number;
  squash: number;
  bodyY: number;
  liftY: number;
  flipX: boolean;
  joints: DoodleJointAngles;
  /** Backward-compatible 12-limb view of joints */
  limbs: DoodleLimbAngles;
  action: DoodleActionType;
  /** CSS animation class kept 'none' during script playback because kinematics run procedurally per frame */
  animation: DoodleAnimation;
  animationSpeed: number;
  paused: boolean;
  expression: DoodleExpression;
  lookX: number;
  lookY: number;
  blink: number;
  tearPhase: number;
  handL: DoodleHandPose;
  handR: DoodleHandPose;
  propL: DoodlePropType;
  propR: DoodlePropType;
  propText: string;
  headEffect: DoodleHeadEffect;
  emblem: DoodleEmblem;
  strokeScale: number;
  colors: DoodleCharacterColors;
  background: StageBackground;
  aspectRatio: StageAspectRatio;
  speechText: string;
}

export interface EvaluatedVideoFrame {
  fps: number;
  globalFrame: number;
  totalFrames: number;
  timeSec: number;
  totalDurationSec: number;
  sceneIndex: number;
  sceneId: string;
  sceneFrame: number;
  sceneDurationFrames: number;
  state: EvaluatedSceneState;
}

const DEFAULT_JOINTS: DoodleJointAngles = {
  torsoLean: 0,
  headTilt: 0,
  armL: 0,
  elbowL: 0,
  wristL: 0,
  armR: 0,
  elbowR: 0,
  wristR: 0,
  legL: 0,
  kneeL: 0,
  ankleL: 0,
  legR: 0,
  kneeR: 0,
  ankleR: 0,
};

const DEFAULT_COLORS: DoodleCharacterColors = {
  colorBase: '#fdfbf7',
  colorShade: '#f3c9a6',
  colorBlush: '#f5b89a',
  colorEmblem: '#e06558',
  strokeColor: '#1e1e1e',
};

const JOINT_KEYS: readonly DoodleJointKey[] = [
  'torsoLean',
  'headTilt',
  'armL',
  'elbowL',
  'wristL',
  'armR',
  'elbowR',
  'wristR',
  'legL',
  'kneeL',
  'ankleL',
  'legR',
  'kneeR',
  'ankleR',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function applyEasing(t: number, easing: EasingName = 'easeInOut'): number {
  if (easing === 'step') return t >= 1 ? 1 : 0;
  const x = clamp(t, 0, 1);
  switch (easing) {
    case 'linear':
      return x;
    case 'easeIn':
      return x * x * x;
    case 'easeOut':
      return 1 - Math.pow(1 - x, 2);
    case 'easeOutCubic':
      return 1 - Math.pow(1 - x, 3);
    case 'easeInOut':
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'easeOutBack': {
      const c1 = 1.15; // Gentle organic 3% overshoot, not cartoonishly bouncy
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
    }
  }
}

/** Smooth C1 raised-cosine bump in [0, 1] centered at `center` (radians) with support `±halfWidth`. */
function raisedCosineBump(theta: number, center: number, halfWidth: number): number {
  let diff = (theta - center) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  if (Math.abs(diff) >= halfWidth) return 0;
  return 0.5 * (1 + Math.cos((Math.PI * diff) / halfWidth));
}

function normalizeAction(
  action?: DoodleActionSpec,
  legacyAnim?: DoodleAnimation,
): Required<DoodleActionConfig> {
  if (typeof action === 'object' && action !== null) {
    return {
      type: action.type,
      cadence: action.cadence ?? 1,
      intensity: action.intensity ?? 1,
    };
  }
  const type: DoodleActionType =
    action ??
    (legacyAnim === 'walk' ||
    legacyAnim === 'idle' ||
    legacyAnim === 'jump' ||
    legacyAnim === 'run' ||
    legacyAnim === 'wave' ||
    legacyAnim === 'sob' ||
    legacyAnim === 'cheer'
      ? legacyAnim
      : 'none');
  return { type, cadence: 1, intensity: 1 };
}

interface NormalizedKeyframe {
  frame: number;
  defaultEasing: EasingName;
  patch: DoodleKeyframe;
}

function getNormalizedKeyframes(
  scene: DoodleSceneScript,
  fps: number,
): NormalizedKeyframe[] {
  const list: NormalizedKeyframe[] = [];

  if (Array.isArray(scene.keyframes)) {
    for (const kf of scene.keyframes) {
      const frame =
        typeof kf.frame === 'number'
          ? kf.frame
          : typeof kf.at === 'number'
            ? kf.at * fps
            : 0;
      list.push({
        frame: Math.max(0, frame),
        defaultEasing: kf.easing ?? 'easeInOut',
        patch: kf,
      });
    }
  }

  if (Array.isArray(scene.frames)) {
    for (const kf of scene.frames) {
      const frame =
        typeof kf.frame === 'number'
          ? kf.frame
          : typeof kf.at === 'number'
            ? kf.at * fps
            : 0;
      list.push({
        frame: Math.max(0, frame),
        defaultEasing: kf.easing ?? 'step',
        patch: kf,
      });
    }
  }

  return list.sort((a, b) => a.frame - b.frame);
}

interface NumericKnot {
  frame: number;
  value: number;
  easing: EasingName;
}

function evaluateNumericTrack(knots: NumericKnot[], frame: number): number {
  if (knots.length === 0) return 0;
  if (frame <= knots[0].frame) return knots[0].value;
  const last = knots[knots.length - 1];
  if (frame >= last.frame) return last.value;

  for (let i = 0; i < knots.length - 1; i++) {
    const a = knots[i];
    const b = knots[i + 1];
    if (frame >= a.frame && frame <= b.frame) {
      if (b.easing === 'step') {
        return frame >= b.frame ? b.value : a.value;
      }
      const span = b.frame - a.frame;
      if (span <= 1e-6) return b.value;
      const rawT = (frame - a.frame) / span;
      const easedT = applyEasing(rawT, b.easing);
      return lerp(a.value, b.value, easedT);
    }
  }
  return last.value;
}

function resolveJointPatch(patch: DoodleScenePatch): Partial<DoodleJointAngles> {
  const out: Partial<DoodleJointAngles> = {};
  if (patch.pose && DOODLE_POSE_PRESETS[patch.pose]) {
    const p = DOODLE_POSE_PRESETS[patch.pose];
    out.torsoLean = p.torsoLean ?? 0;
    out.headTilt = p.headTilt ?? 0;
    out.armL = p.armL;
    out.elbowL = p.elbowL ?? 0;
    out.wristL = p.wristL ?? 0;
    out.armR = p.armR;
    out.elbowR = p.elbowR ?? 0;
    out.wristR = p.wristR ?? 0;
    out.legL = p.legL;
    out.kneeL = p.kneeL ?? 0;
    out.ankleL = p.ankleL ?? 0;
    out.legR = p.legR;
    out.kneeR = p.kneeR ?? 0;
    out.ankleR = p.ankleR ?? 0;
  }
  const explicit = { ...(patch.limbs ?? {}), ...(patch.joints ?? {}) };
  for (const key of JOINT_KEYS) {
    if (typeof explicit[key] === 'number') {
      out[key] = explicit[key];
    }
  }
  return out;
}

interface ProceduralRigOffset {
  joints: DoodleJointAngles;
  bodyY: number;
  liftY: number;
  squash: number;
}

function zeroOffset(): ProceduralRigOffset {
  return {
    joints: { ...DEFAULT_JOINTS },
    bodyY: 0,
    liftY: 0,
    squash: 0,
  };
}

/**
 * Biomechanical procedural motion synthesizer evaluated deterministically at `timeSec`.
 */
function synthesizeAction(
  config: Required<DoodleActionConfig>,
  timeSec: number,
  speedPctPerSec: number,
): ProceduralRigOffset {
  const { type, cadence, intensity } = config;
  if (type === 'none' || intensity <= 0.001) {
    return zeroOffset();
  }

  const out = zeroOffset();

  if (type === 'idle') {
    // Organic 3.6s breathing cycle + gentle micro posture drift
    const breath = Math.sin(timeSec * ((Math.PI * 2) / 3.6) * cadence);
    const drift = Math.sin(timeSec * ((Math.PI * 2) / 5.4) * cadence + 0.7);
    out.squash = 0.012 * breath * intensity;
    out.bodyY = -0.8 * breath * intensity;
    out.joints.torsoLean = 0.8 * breath * intensity;
    out.joints.headTilt = (1.4 * drift - 0.6 * breath) * intensity;
    out.joints.armL = 1.6 * breath * intensity;
    out.joints.armR = -1.6 * breath * intensity;
    out.joints.elbowL = -3 - 1.5 * breath * intensity;
    out.joints.elbowR = -3 - 1.5 * breath * intensity;
    return out;
  }

  if (type === 'walk' || type === 'run') {
    const isRun = type === 'run';
    // Natural step frequency: ~1.55 full cycles/sec for walk (3.1 steps/sec), ~2.3 for run
    const baseHz = (isRun ? 2.25 : 1.55) * cadence;
    const phi = timeSec * baseHz * Math.PI * 2;

    // Velocity-coupled stride envelope: if horizontal velocity drops to 0, smoothly
    // settle legs to a natural stand rather than moonwalking in place.
    // If scene doesn't move x at all (walk-in-place demo), speedPctPerSec === -1 signals full intensity.
    const speedFactor =
      speedPctPerSec < 0
        ? 1
        : clamp(speedPctPerSec / (isRun ? 18 : 10), 0, 1.15);
    const amp = intensity * speedFactor;

    if (amp <= 0.005) {
      return synthesizeAction({ type: 'idle', cadence: 1, intensity: 0.7 }, timeSec, 0);
    }

    const thetaL = phi;
    const thetaR = phi + Math.PI;

    const hipAmp = isRun ? 32 : 22;
    const swingKneeAmp = isRun ? 54 : 35;
    const stanceKneeAmp = isRun ? 18 : 12;

    const evalLeg = (theta: number) => {
      const hip = (-hipAmp * Math.sin(theta) - 2 * Math.cos(2 * theta)) * amp;
      const knee =
        (2 +
          swingKneeAmp * raisedCosineBump(theta, -0.18, 1.55) +
          stanceKneeAmp * raisedCosineBump(theta, 2.22, 0.75)) *
        amp;
      const ankle =
        (-12 * raisedCosineBump(theta, 1.5, 0.72) +
          15 * raisedCosineBump(theta, -1.65, 0.8) -
          5 * raisedCosineBump(theta, 0.15, 0.9)) *
        amp;
      return { hip, knee, ankle };
    };

    const legL = evalLeg(thetaL);
    const legR = evalLeg(thetaR);

    out.joints.legL = legL.hip;
    out.joints.kneeL = legL.knee;
    out.joints.ankleL = legL.ankle;

    out.joints.legR = legR.hip;
    out.joints.kneeR = legR.knee;
    out.joints.ankleR = legR.ankle;

    // IK-matched pelvis vertical displacement: drops during Down weight-absorption, rises at Passing
    const bobAmp = isRun ? 6.5 : 3.6;
    out.bodyY = (1.6 - bobAmp * Math.cos(2 * (phi - 0.68))) * amp;
    if (isRun) {
      out.liftY = Math.max(0, -out.bodyY * 0.7);
    }
    out.squash = -0.015 * Math.cos(2 * (phi - 2.22)) * amp;

    // Forward torso lean into direction of motion + double-step core stabilization
    out.joints.torsoLean = ((isRun ? 8.5 : 3.8) + 1.1 * Math.sin(2 * (phi - 0.8))) * amp;
    // Head counter-stabilizes horizon with phase-lagged nod
    out.joints.headTilt = (-(isRun ? 4.0 : 1.6) + 1.5 * Math.sin(2 * (phi - 1.15))) * amp;

    // Counter-phased arm swing centered across the collar-apex A-slope (±14 deg bias)
    const armAmp = isRun ? 28 : 20;
    const armBias = isRun ? 16 : 13;
    out.joints.armL = (-armBias + armAmp * Math.sin(phi)) * amp;
    out.joints.armR = (armBias - armAmp * Math.sin(phi)) * amp;

    const baseElbow = isRun ? -36 : -10;
    const flexElbow = isRun ? -22 : -15;
    out.joints.elbowL = (baseElbow + flexElbow * 0.5 * (1 - Math.sin(phi - 0.35))) * amp;
    out.joints.elbowR = (baseElbow + flexElbow * 0.5 * (1 + Math.sin(phi - 0.35))) * amp;

    out.joints.wristL = 6 * Math.sin(phi - 0.75) * amp;
    out.joints.wristR = -6 * Math.sin(phi - 0.75) * amp;

    return out;
  }

  if (type === 'wave') {
    const w = timeSec * 3.0 * cadence * Math.PI * 2;
    const breath = Math.sin(timeSec * 1.8);
    out.joints.torsoLean = -2 * intensity;
    out.joints.headTilt = (-4 + 2.2 * Math.sin(w * 0.5)) * intensity;
    // Raise right arm cleanly from collar apex and oscillate forearm + phase-lagged wrist
    out.joints.armR = (-106 + 7 * Math.sin(w)) * intensity;
    out.joints.elbowR = (-18 + 16 * Math.sin(w - 0.45)) * intensity;
    out.joints.wristR = (13 * Math.sin(w - 0.95)) * intensity;
    out.joints.armL = 2 * intensity;
    out.joints.elbowL = -6 * intensity;
    out.bodyY = -1.0 * breath * intensity;
    return out;
  }

  if (type === 'sob') {
    // Realistic uneven sobbing rhythm: quick double-inhale spasm + trembling exhale settle
    const cycle = (timeSec * 1.35 * cadence) % 1;
    const spasm1 = Math.exp(-Math.pow((cycle - 0.14) / 0.065, 2));
    const spasm2 = 0.72 * Math.exp(-Math.pow((cycle - 0.3) / 0.075, 2));
    const heave = spasm1 + spasm2; // 0 .. ~1.1
    const tremor = Math.sin(timeSec * 26 * cadence) * (0.35 + 0.65 * heave);

    out.squash = (0.028 * heave - 0.015) * intensity;
    out.bodyY = (-2.6 * heave + 1.2) * intensity;
    out.joints.torsoLean = (6.5 - 3.2 * heave + 0.6 * tremor) * intensity;
    out.joints.headTilt = (8.5 + 2.5 * heave + 0.9 * tremor) * intensity;
    // Subtle shoulder/hand tremble layered onto whatever base grief/hands pose is set
    out.joints.armL = (2.5 * heave + 0.8 * tremor) * intensity;
    out.joints.armR = (-2.5 * heave - 0.8 * tremor) * intensity;
    out.joints.elbowL = (-3.5 * heave) * intensity;
    out.joints.elbowR = (3.5 * heave) * intensity;
    out.joints.kneeL = 3 * intensity;
    out.joints.kneeR = 3 * intensity;
    return out;
  }

  if (type === 'jump') {
    const p = (timeSec * 0.95 * cadence) % 1;
    if (p < 0.2) {
      // Anticipation crouch
      const c = Math.sin((p / 0.2) * Math.PI);
      out.bodyY = 10 * c * intensity;
      out.squash = -0.09 * c * intensity;
      out.joints.torsoLean = 10 * c * intensity;
      out.joints.kneeL = 26 * c * intensity;
      out.joints.kneeR = 26 * c * intensity;
      out.joints.legL = -14 * c * intensity;
      out.joints.legR = -14 * c * intensity;
      out.joints.armL = 24 * c * intensity;
      out.joints.armR = 24 * c * intensity;
    } else if (p < 0.78) {
      // Parabolic flight
      const airT = (p - 0.2) / 0.58; // 0..1
      const parabola = 4 * airT * (1 - airT); // 0 -> 1 -> 0
      out.liftY = 38 * parabola * intensity;
      out.bodyY = -out.liftY;
      out.squash = 0.07 * (1 - Math.abs(2 * airT - 1)) * intensity;
      out.joints.armL = 120 * parabola * intensity;
      out.joints.armR = -120 * parabola * intensity;
      out.joints.kneeL = 18 * parabola * intensity;
      out.joints.kneeR = 24 * parabola * intensity;
      out.joints.ankleL = 16 * parabola * intensity;
      out.joints.ankleR = 16 * parabola * intensity;
    } else {
      // Landing cushion settle
      const l = Math.sin(((p - 0.78) / 0.22) * Math.PI);
      out.bodyY = 7 * l * intensity;
      out.squash = -0.07 * l * intensity;
      out.joints.kneeL = 20 * l * intensity;
      out.joints.kneeR = 20 * l * intensity;
    }
    return out;
  }

  if (type === 'cheer') {
    const c = Math.abs(Math.sin(timeSec * 2.2 * cadence * Math.PI));
    out.bodyY = -8 * c * intensity;
    out.liftY = 6 * c * intensity;
    out.squash = (0.04 * c - 0.015) * intensity;
    out.joints.torsoLean = -3 * c * intensity;
    out.joints.headTilt = -5 * c * intensity;
    out.joints.armL = (106 + 12 * c) * intensity;
    out.joints.armR = (-106 - 12 * c) * intensity;
    out.joints.elbowL = 12 * intensity;
    out.joints.elbowR = -12 * intensity;
    return out;
  }

  return out;
}

function blendOffsets(
  a: ProceduralRigOffset,
  b: ProceduralRigOffset,
  w: number,
): ProceduralRigOffset {
  const joints = { ...DEFAULT_JOINTS };
  for (const key of JOINT_KEYS) {
    joints[key] = lerp(a.joints[key], b.joints[key], w);
  }
  return {
    joints,
    bodyY: lerp(a.bodyY, b.bodyY, w),
    liftY: lerp(a.liftY, b.liftY, w),
    squash: lerp(a.squash, b.squash, w),
  };
}

/** Deterministic natural eye blink pulse [0..1] every ~3.2s (130ms duration). */
function computeNaturalBlink(globalTimeSec: number, expression: DoodleExpression): number {
  if (
    expression === 'sleepy' ||
    expression === 'winking' ||
    expression === 'excited' ||
    expression === 'crying'
  ) {
    return 0;
  }
  const period = 3.2;
  const local = (globalTimeSec + 1.1) % period;
  const blinkDur = 0.14;
  if (local > blinkDur) return 0;
  return Math.sin((local / blinkDur) * Math.PI);
}

export function resolveSceneDurationFrames(
  scene: DoodleSceneScript,
  fps: number,
): number {
  if (typeof scene.durationFrames === 'number' && scene.durationFrames > 0) {
    return Math.round(scene.durationFrames);
  }
  const sec = scene.duration ?? scene.durationSec;
  if (typeof sec === 'number' && sec > 0) {
    return Math.max(1, Math.round(sec * fps));
  }
  const kfs = getNormalizedKeyframes(scene, fps);
  const maxFrame = kfs.reduce((max, item) => (item.frame > max ? item.frame : max), 0);
  return Math.max(1, Math.round(maxFrame) + 1);
}

export function getTotalFrames(script: DoodleVideoScript): number {
  const fps = Math.max(1, Math.round(script.fps || 30));
  return script.scenes.reduce(
    (sum, scene) => sum + resolveSceneDurationFrames(scene, fps),
    0,
  );
}

export function evaluateSceneFrame(
  scene: DoodleSceneScript,
  localFrame: number,
  defaults?: {
    fps?: number;
    globalTimeSec?: number;
    aspectRatio?: StageAspectRatio;
    background?: StageBackground;
    emblem?: DoodleEmblem;
    strokeScale?: number;
    colors?: Partial<DoodleCharacterColors>;
  },
): EvaluatedSceneState {
  const fps = Math.max(1, Math.round(defaults?.fps ?? 30));
  const targetFrame = Math.max(0, localFrame);
  const localTimeSec = targetFrame / fps;
  const globalTimeSec = defaults?.globalTimeSec ?? localTimeSec;

  const kfs = getNormalizedKeyframes(scene, fps);

  // Build per-channel numeric tracks starting from scene.start at frame 0
  const xKnots: NumericKnot[] = [{ frame: 0, value: scene.start.x, easing: 'linear' }];
  const yKnots: NumericKnot[] = [{ frame: 0, value: scene.start.y, easing: 'linear' }];
  const scaleKnots: NumericKnot[] = [
    { frame: 0, value: scene.start.scale ?? 1, easing: 'linear' },
  ];
  const squashKnots: NumericKnot[] = [
    { frame: 0, value: scene.start.squash ?? 0, easing: 'linear' },
  ];
  const strokeKnots: NumericKnot[] = [
    {
      frame: 0,
      value: scene.start.strokeScale ?? defaults?.strokeScale ?? 1,
      easing: 'linear',
    },
  ];
  const speedKnots: NumericKnot[] = [
    { frame: 0, value: scene.start.animationSpeed ?? 1, easing: 'linear' },
  ];
  const lookXKnots: NumericKnot[] = [
    { frame: 0, value: scene.start.look?.x ?? 0.25, easing: 'linear' },
  ];
  const lookYKnots: NumericKnot[] = [
    { frame: 0, value: scene.start.look?.y ?? 0, easing: 'linear' },
  ];

  const startJointsPatch = resolveJointPatch(scene.start);
  const jointKnots: Record<DoodleJointKey, NumericKnot[]> = {} as Record<
    DoodleJointKey,
    NumericKnot[]
  >;
  for (const key of JOINT_KEYS) {
    jointKnots[key] = [
      {
        frame: 0,
        value: startJointsPatch[key] ?? DEFAULT_JOINTS[key],
        easing: 'linear',
      },
    ];
  }

  // Discrete state timeline
  let flipX =
    scene.start.facing !== undefined
      ? scene.start.facing === 'left'
      : (scene.start.flipX ?? false);
  let paused = scene.start.paused ?? false;
  let expression: DoodleExpression = scene.start.expression ?? 'happy';
  let handL: DoodleHandPose =
    scene.start.handL ??
    (typeof scene.start.hands === 'string'
      ? scene.start.hands
      : scene.start.hands?.left) ??
    'auto';
  let handR: DoodleHandPose =
    scene.start.handR ??
    (typeof scene.start.hands === 'string'
      ? scene.start.hands
      : scene.start.hands?.right) ??
    'auto';
  let propL: DoodlePropType = scene.start.propL ?? 'none';
  let propR: DoodlePropType = scene.start.propR ?? 'none';
  let propText: string = scene.start.propText ?? 'MAX = 49';
  let headEffect: DoodleHeadEffect = scene.start.headEffect ?? 'none';
  let emblem: DoodleEmblem = scene.start.emblem ?? defaults?.emblem ?? 'heart';
  let colors: DoodleCharacterColors = {
    ...DEFAULT_COLORS,
    ...(defaults?.colors ?? {}),
    ...(scene.start.colors ?? {}),
  };
  let background: StageBackground =
    scene.start.background ?? scene.background ?? defaults?.background ?? 'stage';
  let aspectRatio: StageAspectRatio =
    scene.start.aspectRatio ?? scene.aspectRatio ?? defaults?.aspectRatio ?? '16:9';
  let speechText = scene.start.speech ?? scene.start.speechText ?? '';

  interface ActionSegment {
    frame: number;
    config: Required<DoodleActionConfig>;
  }
  const actionTimeline: ActionSegment[] = [
    {
      frame: 0,
      config: normalizeAction(scene.start.action, scene.start.animation),
    },
  ];

  for (const item of kfs) {
    const { frame, defaultEasing, patch } = item;
    const isDelta = patch.mode === 'delta';

    const pushKnot = (knots: NumericKnot[], val: number | undefined) => {
      if (typeof val !== 'number') return;
      const prevVal = knots[knots.length - 1].value;
      knots.push({
        frame,
        value: isDelta ? prevVal + val : val,
        easing: defaultEasing,
      });
    };

    pushKnot(xKnots, patch.x);
    pushKnot(yKnots, patch.y);
    pushKnot(scaleKnots, patch.scale);
    pushKnot(squashKnots, patch.squash);
    pushKnot(strokeKnots, patch.strokeScale);
    pushKnot(speedKnots, patch.animationSpeed);
    pushKnot(lookXKnots, patch.look?.x);
    pushKnot(lookYKnots, patch.look?.y);

    const jp = resolveJointPatch(patch);
    for (const key of JOINT_KEYS) {
      if (typeof jp[key] === 'number') {
        const prevVal = jointKnots[key][jointKnots[key].length - 1].value;
        // If pose was applied, pose values are absolute even in delta mode unless explicit limb delta
        const isPoseOnly =
          !!patch.pose &&
          patch.joints?.[key] === undefined &&
          patch.limbs?.[key] === undefined;
        jointKnots[key].push({
          frame,
          value: isDelta && !isPoseOnly ? prevVal + (jp[key] as number) : (jp[key] as number),
          easing: defaultEasing,
        });
      }
    }

    if (patch.action !== undefined || patch.animation !== undefined) {
      actionTimeline.push({
        frame,
        config: normalizeAction(patch.action, patch.animation),
      });
    }

    if (frame <= targetFrame) {
      if (patch.facing !== undefined) flipX = patch.facing === 'left';
      if (patch.flipX !== undefined) flipX = patch.flipX;
      if (patch.paused !== undefined) paused = patch.paused;
      if (patch.expression !== undefined) expression = patch.expression;
      if (typeof patch.hands === 'string') {
        handL = patch.hands;
        handR = patch.hands;
      } else if (patch.hands) {
        if (patch.hands.left !== undefined) handL = patch.hands.left;
        if (patch.hands.right !== undefined) handR = patch.hands.right;
      }
      if (patch.handL !== undefined) handL = patch.handL;
      if (patch.handR !== undefined) handR = patch.handR;
      if (patch.propL !== undefined) propL = patch.propL;
      if (patch.propR !== undefined) propR = patch.propR;
      if (patch.propText !== undefined) propText = patch.propText;
      if (patch.headEffect !== undefined) headEffect = patch.headEffect;
      if (patch.emblem !== undefined) emblem = patch.emblem;
      if (patch.colors) colors = { ...colors, ...patch.colors };
      if (patch.background !== undefined) background = patch.background;
      if (patch.aspectRatio !== undefined) aspectRatio = patch.aspectRatio;
      if (patch.speech !== undefined) speechText = patch.speech;
      if (patch.speechText !== undefined) speechText = patch.speechText;
    }
  }

  const x = evaluateNumericTrack(xKnots, targetFrame);
  const y = evaluateNumericTrack(yKnots, targetFrame);
  const scale = evaluateNumericTrack(scaleKnots, targetFrame);
  const baseSquash = evaluateNumericTrack(squashKnots, targetFrame);
  const strokeScale = evaluateNumericTrack(strokeKnots, targetFrame);
  const animationSpeed = evaluateNumericTrack(speedKnots, targetFrame);
  const lookX = clamp(evaluateNumericTrack(lookXKnots, targetFrame), -1, 1);
  const lookY = clamp(evaluateNumericTrack(lookYKnots, targetFrame), -1, 1);

  // Compute instantaneous horizontal velocity (% stage / sec) for stride-to-ground coupling
  let speedPctPerSec = -1; // -1 = stationary walk-in-place allowed when x has only 1 knot
  if (xKnots.length > 1) {
    const dtFrames = 0.5;
    const xPrev = evaluateNumericTrack(xKnots, Math.max(0, targetFrame - dtFrames));
    const xNext = evaluateNumericTrack(xKnots, targetFrame + dtFrames);
    speedPctPerSec = Math.abs(xNext - xPrev) * fps;
  }

  // Evaluate procedural action with smooth 8-frame cross-fade across action transitions
  const blendWindowFrames = Math.max(1, Math.round(fps * 0.24));
  let activeSegIdx = 0;
  for (let i = 0; i < actionTimeline.length; i++) {
    if (actionTimeline[i].frame <= targetFrame) {
      activeSegIdx = i;
    }
  }
  const currentSeg = actionTimeline[activeSegIdx];
  let procOffset = synthesizeAction(currentSeg.config, globalTimeSec, speedPctPerSec);

  if (activeSegIdx > 0) {
    const elapsedSinceSwitch = targetFrame - currentSeg.frame;
    if (elapsedSinceSwitch < blendWindowFrames) {
      const prevSeg = actionTimeline[activeSegIdx - 1];
      const prevOffset = synthesizeAction(prevSeg.config, globalTimeSec, speedPctPerSec);
      const blendT = applyEasing(elapsedSinceSwitch / blendWindowFrames, 'easeInOut');
      procOffset = blendOffsets(prevOffset, procOffset, blendT);
    }
  }

  const joints: DoodleJointAngles = { ...DEFAULT_JOINTS };
  for (const key of JOINT_KEYS) {
    const baseAngle = evaluateNumericTrack(jointKnots[key], targetFrame);
    joints[key] = +(baseAngle + procOffset.joints[key]).toFixed(2);
  }

  const limbs: DoodleLimbAngles = {
    armL: joints.armL,
    elbowL: joints.elbowL,
    wristL: joints.wristL,
    armR: joints.armR,
    elbowR: joints.elbowR,
    wristR: joints.wristR,
    legL: joints.legL,
    kneeL: joints.kneeL,
    ankleL: joints.ankleL,
    legR: joints.legR,
    kneeR: joints.kneeR,
    ankleR: joints.ankleR,
  };

  const blink = +computeNaturalBlink(globalTimeSec, expression).toFixed(3);
  const tearPhase = +(globalTimeSec * 1.4).toFixed(3);

  return {
    x: +x.toFixed(3),
    y: +y.toFixed(3),
    scale: +scale.toFixed(4),
    squash: +(baseSquash + procOffset.squash).toFixed(4),
    bodyY: +procOffset.bodyY.toFixed(2),
    liftY: +procOffset.liftY.toFixed(2),
    flipX,
    joints,
    limbs,
    action: currentSeg.config.type,
    animation: 'none',
    animationSpeed,
    paused,
    expression,
    lookX,
    lookY,
    blink,
    tearPhase,
    handL,
    handR,
    propL,
    propR,
    propText,
    headEffect,
    emblem,
    strokeScale,
    colors,
    background,
    aspectRatio,
    speechText,
  };
}

export function evaluateVideoAtFrame(
  script: DoodleVideoScript,
  globalFrame: number,
): EvaluatedVideoFrame {
  const fps = Math.max(1, Math.round(script.fps || 30));
  const totalFrames = getTotalFrames(script);

  if (script.scenes.length === 0 || totalFrames === 0) {
    throw new Error('DoodleVideoScript must contain at least one scene.');
  }

  const clampedFrame = clamp(Math.floor(globalFrame), 0, totalFrames - 1);
  const timeSec = +(clampedFrame / fps).toFixed(4);
  const totalDurationSec = +(totalFrames / fps).toFixed(4);

  const defaultAspect = script.stage?.aspectRatio ?? script.aspectRatio ?? '16:9';
  const defaultBg = script.stage?.background ?? script.background ?? 'stage';
  const charStyle = script.character ?? script.style;

  let cursor = 0;

  for (let i = 0; i < script.scenes.length; i++) {
    const scene = script.scenes[i];
    const sceneDurationFrames = resolveSceneDurationFrames(scene, fps);

    if (clampedFrame < cursor + sceneDurationFrames || i === script.scenes.length - 1) {
      const sceneFrame = clampedFrame - cursor;
      const state = evaluateSceneFrame(scene, sceneFrame, {
        fps,
        globalTimeSec: timeSec,
        aspectRatio: defaultAspect,
        background: defaultBg,
        emblem: charStyle?.emblem,
        strokeScale: charStyle?.strokeScale,
        colors: charStyle?.colors,
      });

      return {
        fps,
        globalFrame: clampedFrame,
        totalFrames,
        timeSec,
        totalDurationSec,
        sceneIndex: i,
        sceneId: scene.id ?? `scene-${i + 1}`,
        sceneFrame,
        sceneDurationFrames,
        state,
      };
    }

    cursor += sceneDurationFrames;
  }

  throw new Error('Unreachable scene evaluation state.');
}

export function evaluateVideoAtTimeMs(
  script: DoodleVideoScript,
  timeMs: number,
): EvaluatedVideoFrame {
  const fps = Math.max(1, Math.round(script.fps || 30));
  const globalFrame = Math.floor((Math.max(0, timeMs) / 1000) * fps);
  return evaluateVideoAtFrame(script, globalFrame);
}

export function validateDoodleVideoScript(input: unknown): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['Root JSON must be an object.'] };
  }

  const obj = input as Record<string, unknown>;
  if (typeof obj['fps'] !== 'number' || !Number.isFinite(obj['fps']) || obj['fps'] <= 0) {
    errors.push('`fps` must be a positive number.');
  }

  if (!Array.isArray(obj['scenes']) || obj['scenes'].length === 0) {
    errors.push('`scenes` must be a non-empty array.');
  } else {
    obj['scenes'].forEach((scene, idx) => {
      if (!scene || typeof scene !== 'object') {
        errors.push(`scenes[${idx}] must be an object.`);
        return;
      }
      const s = scene as Record<string, unknown>;
      if (!s['start'] || typeof s['start'] !== 'object') {
        errors.push(`scenes[${idx}].start must be an object.`);
      } else {
        const start = s['start'] as Record<string, unknown>;
        if (typeof start['x'] !== 'number' || typeof start['y'] !== 'number') {
          errors.push(`scenes[${idx}].start.x and start.y must be numbers.`);
        }
      }

      const kfs = s['keyframes'] ?? s['frames'];
      if (kfs !== undefined && !Array.isArray(kfs)) {
        errors.push(`scenes[${idx}].keyframes (or frames) must be an array.`);
      } else if (Array.isArray(kfs)) {
        kfs.forEach((f, fIdx) => {
          if (!f || typeof f !== 'object') {
            errors.push(`scenes[${idx}].keyframes[${fIdx}] must be an object.`);
            return;
          }
          const kf = f as Record<string, unknown>;
          const hasAt = typeof kf['at'] === 'number' && Number.isFinite(kf['at']) && kf['at'] >= 0;
          const hasFrame =
            typeof kf['frame'] === 'number' && Number.isFinite(kf['frame']) && kf['frame'] >= 0;
          if (!hasAt && !hasFrame) {
            errors.push(
              `scenes[${idx}].keyframes[${fIdx}] must define a non-negative \`at\` (seconds) or \`frame\` number.`,
            );
          }
        });
      }
    });
  }

  return { valid: errors.length === 0, errors };
}
