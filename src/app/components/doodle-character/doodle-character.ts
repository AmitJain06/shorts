import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  OnDestroy,
  computed,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import {
  DoodleVideoScript,
  EvaluatedVideoFrame,
  evaluateVideoAtFrame,
  getTotalFrames,
  validateDoodleVideoScript,
} from '../../models/doodle-script';

export type DoodleExpression =
  | 'happy'
  | 'smiling'
  | 'winking'
  | 'surprised'
  | 'sleepy'
  | 'excited'
  | 'shy'
  | 'sad'
  | 'teary'
  | 'crying';

export type DoodleEmblem = 'heart' | 'star' | 'flower' | 'bolt' | 'none';

export type DoodleHandPose =
  | 'auto'
  | 'relaxed'
  | 'open'
  | 'cup'
  | 'fist'
  | 'point'
  | 'thumbsUp';
export type ResolvedDoodleHandPose = Exclude<DoodleHandPose, 'auto'>;

export type DoodlePropType =
  | 'none'
  | 'pointer-wand'
  | 'water-bucket'
  | 'water-bucket-spill'
  | 'level-gauge'
  | 'ruler-tape'
  | 'sign-L'
  | 'sign-R'
  | 'magnifying-glass'
  | 'stopwatch'
  | 'placard'
  | 'trophy';

export type DoodleHeadEffect =
  | 'none'
  | 'lightbulb'
  | 'sweat'
  | 'question'
  | 'exclamation'
  | 'sparkles';

export const DOODLE_PROP_LABELS: Record<DoodlePropType, string> = {
  none: 'None',
  'pointer-wand': 'Pointer Wand',
  'water-bucket': 'Water Bucket',
  'water-bucket-spill': 'Spilling Bucket',
  'level-gauge': 'Level Gauge',
  'ruler-tape': 'Ruler Tape',
  'sign-L': 'Sign L',
  'sign-R': 'Sign R',
  'magnifying-glass': 'Magnifying Glass',
  stopwatch: 'Stopwatch',
  placard: 'Text Placard',
  trophy: 'Trophy Cup',
};

export const DOODLE_HEAD_EFFECT_LABELS: Record<DoodleHeadEffect, string> = {
  none: 'None',
  lightbulb: 'Idea Bulb',
  sweat: 'Sweat Drop',
  question: 'Question (?)',
  exclamation: 'Alert (!)',
  sparkles: 'Sparkles',
};

export type DoodleAnimation =
  | 'none'
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'wave'
  | 'sob'
  | 'cheer';

export type DoodlePoseName =
  | 'neutral'
  | 'waving'
  | 'hips'
  | 'cheering'
  | 'walking'
  | 'jumping'
  | 'sad'
  | 'grief'
  | 'cryingHandsUp'
  | 'thinking'
  | 'pointingHigh'
  | 'presenting'
  | 'holdingBoth';

export type DoodleLimbKey =
  | 'armL'
  | 'elbowL'
  | 'wristL'
  | 'armR'
  | 'elbowR'
  | 'wristR'
  | 'legL'
  | 'kneeL'
  | 'ankleL'
  | 'legR'
  | 'kneeR'
  | 'ankleR';

export type DoodleJointKey = DoodleLimbKey | 'torsoLean' | 'headTilt';
export type DoodleJointAngles = Record<DoodleJointKey, number>;

export interface DoodleLimbControl {
  key: DoodleLimbKey;
  label: string;
  min: number;
  max: number;
}

export const DOODLE_LIMB_CONTROLS: readonly DoodleLimbControl[] = [
  { key: 'armL', label: 'L Shoulder', min: -150, max: 150 },
  { key: 'elbowL', label: 'L Elbow', min: -145, max: 145 },
  { key: 'wristL', label: 'L Wrist', min: -75, max: 75 },
  { key: 'armR', label: 'R Shoulder', min: -150, max: 150 },
  { key: 'elbowR', label: 'R Elbow', min: -145, max: 145 },
  { key: 'wristR', label: 'R Wrist', min: -75, max: 75 },
  { key: 'legL', label: 'L Hip', min: -60, max: 60 },
  { key: 'kneeL', label: 'L Knee', min: 0, max: 95 },
  { key: 'ankleL', label: 'L Ankle', min: -45, max: 45 },
  { key: 'legR', label: 'R Hip', min: -60, max: 60 },
  { key: 'kneeR', label: 'R Knee', min: 0, max: 95 },
  { key: 'ankleR', label: 'R Ankle', min: -45, max: 45 },
];

export interface DoodlePosePreset {
  torsoLean?: number;
  headTilt?: number;
  armL: number;
  elbowL?: number;
  wristL?: number;
  armR: number;
  elbowR?: number;
  wristR?: number;
  legL: number;
  kneeL?: number;
  ankleL?: number;
  legR: number;
  kneeR?: number;
  ankleR?: number;
  label: string;
}

export const DOODLE_POSE_PRESETS: Record<DoodlePoseName, DoodlePosePreset> = {
  neutral: {
    torsoLean: 0,
    headTilt: 0,
    armL: 0,
    elbowL: -4,
    armR: 0,
    elbowR: -4,
    legL: 0,
    kneeL: 0,
    legR: 0,
    kneeR: 0,
    label: 'Neutral Stand',
  },
  waving: {
    torsoLean: -2,
    headTilt: -4,
    armL: 2,
    elbowL: -6,
    armR: -106,
    elbowR: -20,
    wristR: -8,
    legL: 4,
    legR: -5,
    label: 'Waving',
  },
  hips: {
    torsoLean: -2,
    headTilt: -3,
    armL: 28,
    elbowL: -84,
    wristL: -10,
    armR: -28,
    elbowR: 84,
    wristR: 10,
    legL: 6,
    legR: -6,
    label: 'Hands on Hips',
  },
  cheering: {
    torsoLean: -3,
    headTilt: -6,
    armL: 108,
    elbowL: 14,
    armR: -108,
    elbowR: -14,
    legL: 8,
    legR: -8,
    label: 'Cheering',
  },
  walking: {
    torsoLean: 3,
    headTilt: -2,
    armL: 8,
    elbowL: -10,
    armR: -12,
    elbowR: -20,
    legL: 18,
    kneeL: 18,
    ankleL: 14,
    legR: -22,
    kneeR: 6,
    ankleR: -12,
    label: 'Walking',
  },
  jumping: {
    torsoLean: -2,
    headTilt: -5,
    armL: 102,
    elbowL: 12,
    armR: -102,
    elbowR: -12,
    legL: -16,
    kneeL: 24,
    ankleL: 14,
    legR: 12,
    kneeR: 28,
    ankleR: 14,
    label: 'Jumping',
  },
  sad: {
    torsoLean: 6,
    headTilt: 10,
    armL: -10,
    elbowL: -8,
    armR: 10,
    elbowR: -10,
    legL: 2,
    kneeL: 4,
    legR: 0,
    kneeR: 4,
    label: 'Sad Droop',
  },
  grief: {
    torsoLean: 9,
    headTilt: 13,
    armL: 14,
    elbowL: 42,
    armR: -14,
    elbowR: -42,
    legL: 3,
    kneeL: 6,
    legR: -2,
    kneeR: 6,
    label: 'Grief Slump',
  },
  cryingHandsUp: {
    torsoLean: 7,
    headTilt: 9,
    armL: 50,
    elbowL: 130,
    wristL: 8,
    armR: -50,
    elbowR: -130,
    wristR: -8,
    legL: 3,
    kneeL: 5,
    legR: -2,
    kneeR: 5,
    label: 'Crying Hands Up',
  },
  thinking: {
    torsoLean: 2,
    headTilt: -5,
    armL: 26,
    elbowL: -82,
    armR: -52,
    elbowR: -126,
    wristR: -6,
    legL: 3,
    legR: -4,
    label: 'Thinking',
  },
  pointingHigh: {
    torsoLean: -2,
    headTilt: -6,
    armL: 22,
    elbowL: -68,
    wristL: -6,
    armR: -84,
    elbowR: -22,
    wristR: -8,
    legL: 5,
    legR: -5,
    label: 'Pointing High',
  },
  presenting: {
    torsoLean: -1,
    headTilt: -3,
    armL: 24,
    elbowL: -74,
    armR: -56,
    elbowR: -36,
    wristR: 4,
    legL: 4,
    legR: -5,
    label: 'Presenting Prop',
  },
  holdingBoth: {
    torsoLean: 1,
    headTilt: -2,
    armL: 44,
    elbowL: 36,
    wristL: -4,
    armR: -44,
    elbowR: -36,
    wristR: 4,
    legL: 5,
    legR: -5,
    label: 'Holding Both',
  },
};

export const DOODLE_EXPRESSION_LABELS: Record<DoodleExpression, string> = {
  happy: 'Happy',
  smiling: 'Warm Smile',
  winking: 'Winking',
  surprised: 'Surprised',
  sleepy: 'Sleepy',
  excited: 'Excited',
  shy: 'Shy',
  sad: 'Sad',
  teary: 'Teary',
  crying: 'Crying',
};

interface TearDropRender {
  y: number;
  opacity: number;
  scale: number;
}

function evalTearDrop(phase: number, offset: number): TearDropRender {
  const p = (((phase + offset) % 1) + 1) % 1;
  // Gravity-accelerated fall down the cheek (0..32px)
  const y = +(32 * p * p).toFixed(2);
  let opacity = 1;
  if (p < 0.16) {
    opacity = p / 0.16;
  } else if (p > 0.72) {
    opacity = (1 - p) / 0.28;
  }
  const scale = +(0.75 + 0.35 * Math.min(1, p * 2.5)).toFixed(2);
  return { y, opacity: +Math.max(0, Math.min(1, opacity)).toFixed(2), scale };
}

@Component({
  selector: 'app-doodle-character',
  imports: [NgTemplateOutlet],
  templateUrl: './doodle-character.html',
  styleUrl: './doodle-character.scss',
})
export class DoodleCharacterComponent implements OnDestroy {
  readonly expression = input<DoodleExpression>('happy');
  readonly emblem = input<DoodleEmblem>('heart');
  readonly animation = input<DoodleAnimation>('idle');
  readonly handL = input<DoodleHandPose>('auto');
  readonly handR = input<DoodleHandPose>('auto');
  readonly propL = input<DoodlePropType>('none');
  readonly propR = input<DoodlePropType>('none');
  readonly propText = input<string>('MAX = 49');
  readonly headEffect = input<DoodleHeadEffect>('none');

  readonly torsoLean = input<number>(0);
  readonly headTilt = input<number>(0);
  readonly bodyY = input<number>(0);
  readonly squash = input<number>(0);
  readonly lookX = input<number>(0);
  readonly lookY = input<number>(0);
  readonly blink = input<number>(0);
  readonly tearPhase = input<number>(0);

  readonly armL = input<number>(0);
  readonly armR = input<number>(0);
  readonly elbowL = input<number>(0);
  readonly elbowR = input<number>(0);
  readonly wristL = input<number>(0);
  readonly wristR = input<number>(0);
  readonly legL = input<number>(0);
  readonly legR = input<number>(0);
  readonly kneeL = input<number>(0);
  readonly kneeR = input<number>(0);
  readonly ankleL = input<number>(0);
  readonly ankleR = input<number>(0);

  readonly strokeScale = input<number>(1.0);
  readonly colorBase = input<string>('#fdfbf7');
  readonly colorShade = input<string>('#f3c9a6');
  readonly colorBlush = input<string>('#f5b89a');
  readonly colorEmblem = input<string>('#e06558');
  readonly strokeColor = input<string>('#1e1e1e');

  readonly flipX = input<boolean>(false);
  readonly paused = input<boolean>(false);
  readonly animationSpeed = input<number>(1);

  /** Optional JSON script (object or JSON string) to drive multi-scene animation. */
  readonly script = input<DoodleVideoScript | string | null>(null);
  /** Whether script playback loops after the final frame (default: true). */
  readonly scriptLoop = input<boolean>(true);
  /** Optional explicit global frame override for deterministic scrubbing/recording. */
  readonly scriptFrame = input<number | null>(null);

  /** Emits evaluated frame metadata whenever script playback advances. */
  readonly frameChange = output<EvaluatedVideoFrame>();

  private readonly currentGlobalFrame = signal<number>(0);
  private rafId: number | null = null;
  private elapsedMs = 0;
  private lastTickTs = 0;

  protected readonly parsedScript = computed<DoodleVideoScript | null>(() => {
    const raw = this.script();
    if (!raw) return null;

    let candidate: unknown = raw;
    if (typeof raw === 'string') {
      try {
        candidate = JSON.parse(raw);
      } catch {
        return null;
      }
    }

    const validation = validateDoodleVideoScript(candidate);
    return validation.valid ? (candidate as DoodleVideoScript) : null;
  });

  readonly activeScriptFrame = computed<EvaluatedVideoFrame | null>(() => {
    const parsed = this.parsedScript();
    if (!parsed) return null;
    const frame = this.scriptFrame() ?? this.currentGlobalFrame();
    return evaluateVideoAtFrame(parsed, frame);
  });

  protected readonly effectiveExpression = computed(
    () => this.activeScriptFrame()?.state.expression ?? this.expression(),
  );
  protected readonly effectiveEmblem = computed(
    () => this.activeScriptFrame()?.state.emblem ?? this.emblem(),
  );
  protected readonly effectiveAnimation = computed(
    () => this.activeScriptFrame()?.state.animation ?? this.animation(),
  );
  protected readonly effectiveFlipX = computed(
    () => this.activeScriptFrame()?.state.flipX ?? this.flipX(),
  );
  protected readonly effectivePaused = computed(
    () => this.activeScriptFrame()?.state.paused ?? this.paused(),
  );
  protected readonly effectiveAnimationSpeed = computed(
    () =>
      this.activeScriptFrame()?.state.animationSpeed ?? this.animationSpeed(),
  );
  protected readonly effectiveStrokeScale = computed(
    () => this.activeScriptFrame()?.state.strokeScale ?? this.strokeScale(),
  );
  protected readonly effectiveColorBase = computed(
    () => this.activeScriptFrame()?.state.colors.colorBase ?? this.colorBase(),
  );
  protected readonly effectiveColorShade = computed(
    () =>
      this.activeScriptFrame()?.state.colors.colorShade ?? this.colorShade(),
  );
  protected readonly effectiveColorBlush = computed(
    () =>
      this.activeScriptFrame()?.state.colors.colorBlush ?? this.colorBlush(),
  );
  protected readonly effectiveColorEmblem = computed(
    () =>
      this.activeScriptFrame()?.state.colors.colorEmblem ?? this.colorEmblem(),
  );
  protected readonly effectiveStrokeColor = computed(
    () =>
      this.activeScriptFrame()?.state.colors.strokeColor ?? this.strokeColor(),
  );

  protected readonly effectiveBodyY = computed(
    () => this.activeScriptFrame()?.state.bodyY ?? this.bodyY(),
  );
  protected readonly effectiveSquash = computed(
    () => this.activeScriptFrame()?.state.squash ?? this.squash(),
  );
  protected readonly effectiveLookX = computed(
    () => this.activeScriptFrame()?.state.lookX ?? this.lookX(),
  );
  protected readonly effectiveLookY = computed(
    () => this.activeScriptFrame()?.state.lookY ?? this.lookY(),
  );
  protected readonly effectiveBlink = computed(
    () => this.activeScriptFrame()?.state.blink ?? this.blink(),
  );
  protected readonly effectiveTearPhase = computed(
    () => this.activeScriptFrame()?.state.tearPhase ?? this.tearPhase(),
  );
  protected readonly effectivePropL = computed<DoodlePropType>(
    () => this.activeScriptFrame()?.state.propL ?? this.propL(),
  );
  protected readonly effectivePropR = computed<DoodlePropType>(
    () => this.activeScriptFrame()?.state.propR ?? this.propR(),
  );
  protected readonly effectivePropText = computed<string>(
    () => this.activeScriptFrame()?.state.propText ?? this.propText(),
  );
  protected readonly effectiveHeadEffect = computed<DoodleHeadEffect>(
    () => this.activeScriptFrame()?.state.headEffect ?? this.headEffect(),
  );

  protected readonly bodyKinematicsTransform = computed(() => {
    const sq = this.effectiveSquash();
    const by = this.effectiveBodyY();
    if (Math.abs(sq) < 0.0005 && Math.abs(by) < 0.05) {
      return null;
    }
    const sy = +(1 + sq).toFixed(4);
    const sx = +(1 / Math.sqrt(Math.max(0.5, sy))).toFixed(4);
    return `translate(0 ${by}) translate(200 406) scale(${sx} ${sy}) translate(-200 -406)`;
  });

  protected readonly spineTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.torsoLean ?? this.torsoLean()} 200 294)`,
  );
  protected readonly headTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.headTilt ?? this.headTilt()} 200 199)`,
  );

  protected readonly armLTransform = computed(
    () =>
      `rotate(${this.effectiveArmL()} 198 206)`,
  );
  protected readonly elbowLTransform = computed(
    () =>
      `rotate(${this.effectiveElbowL()} 176 248)`,
  );
  protected readonly wristLTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.wristL ?? this.wristL()} 164 284)`,
  );

  protected readonly armRTransform = computed(
    () =>
      `rotate(${this.effectiveArmR()} 202 206)`,
  );
  protected readonly elbowRTransform = computed(
    () =>
      `rotate(${this.effectiveElbowR()} 224 248)`,
  );
  protected readonly wristRTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.wristR ?? this.wristR()} 236 284)`,
  );

  private readonly effectiveArmL = computed(
    () => this.activeScriptFrame()?.state.joints.armL ?? this.armL(),
  );
  private readonly effectiveElbowL = computed(
    () => this.activeScriptFrame()?.state.joints.elbowL ?? this.elbowL(),
  );
  private readonly effectiveArmR = computed(
    () => this.activeScriptFrame()?.state.joints.armR ?? this.armR(),
  );
  private readonly effectiveElbowR = computed(
    () => this.activeScriptFrame()?.state.joints.elbowR ?? this.elbowR(),
  );

  protected readonly effectiveHandL = computed<ResolvedDoodleHandPose>(() => {
    const fromScript = this.activeScriptFrame()?.state.handL;
    if (fromScript && fromScript !== 'auto') return fromScript;
    const explicit = this.handL();
    if (explicit !== 'auto') return explicit;
    return this.resolveAutoHand('left');
  });

  protected readonly effectiveHandR = computed<ResolvedDoodleHandPose>(() => {
    const fromScript = this.activeScriptFrame()?.state.handR;
    if (fromScript && fromScript !== 'auto') return fromScript;
    const explicit = this.handR();
    if (explicit !== 'auto') return explicit;
    return this.resolveAutoHand('right');
  });

  protected readonly handLSupinated = computed(
    () => this.effectiveArmL() > 75 || this.effectiveElbowL() > 95,
  );

  protected readonly handRSupinated = computed(
    () => this.effectiveElbowR() > 45,
  );

  protected readonly handLInnerTransform = computed(() => {
    // Align flush with left forearm (+18 deg) and supinate when raised high or folded up to cheek
    return this.handLSupinated()
      ? 'translate(164, 284) rotate(18) scale(-1, 1)'
      : 'translate(164, 284) rotate(18)';
  });

  protected readonly handRInnerTransform = computed(() => {
    // Align flush with right forearm (-18 deg) and supinate when folded inward onto waist or cheek
    return this.handRSupinated()
      ? 'translate(236, 284) rotate(-18) scale(-1, 1)'
      : 'translate(236, 284) rotate(-18)';
  });

  /**
   * Symmetric outward local space for props attached at palm center:
   * +X always points away from torso (outward), +Y points along fingertips.
   */
  protected readonly propLGroupTransform = computed(() =>
    this.handLSupinated() ? 'translate(0, 6)' : 'translate(0, 6) scale(-1, 1)',
  );

  protected readonly propRGroupTransform = computed(() =>
    this.handRSupinated() ? 'translate(0, 6) scale(-1, 1)' : 'translate(0, 6)',
  );

  /**
   * Counter-mirrors and counter-rotates text labels inside held signs so text
   * remains upright and left-to-right readable regardless of arm rotation or flipX.
   */
  protected propLabelTransform(side: 'left' | 'right', cx: number, cy: number): string {
    const lean = this.activeScriptFrame()?.state.joints.torsoLean ?? this.torsoLean();
    const wristLVal = this.activeScriptFrame()?.state.joints.wristL ?? this.wristL();
    const wristRVal = this.activeScriptFrame()?.state.joints.wristR ?? this.wristR();

    const rawAngle =
      side === 'left'
        ? lean + this.effectiveArmL() + this.effectiveElbowL() + wristLVal + 18
        : lean + this.effectiveArmR() + this.effectiveElbowR() + wristRVal - 18;

    // Count total horizontal mirrors affecting this prop's local frame:
    // 1) CSS .is-flipped mirrors root
    // 2) handInnerTransform may scale(-1, 1)
    // 3) propGroupTransform may scale(-1, 1)
    // Note: for left hand, handLSupinated XOR !handLSupinated === true (always 1 inner mirror).
    // For right hand, handRSupinated XOR handRSupinated === false (always 0 inner mirrors).
    const innerMirrored = side === 'left';
    const totalMirrored = Boolean(this.effectiveFlipX()) !== innerMirrored;

    // In a horizontally mirrored frame, parent rotation +theta visually rotates -theta,
    // and un-mirroring first then rotating by +rawAngle cancels parent rotation cleanly.
    const counterAngle = +(innerMirrored ? rawAngle : -rawAngle).toFixed(1);
    const mirrorPart = totalMirrored ? ' scale(-1, 1)' : '';
    return `translate(${cx}, ${cy}) rotate(${counterAngle})${mirrorPart}`;
  }

  protected readonly headTextTransform = computed(() =>
    this.effectiveFlipX() ? 'scale(-1, 1)' : null,
  );

  private resolveAutoHand(side: 'left' | 'right'): ResolvedDoodleHandPose {
    const prop = side === 'left' ? this.effectivePropL() : this.effectivePropR();
    if (prop !== 'none') {
      return 'fist';
    }
    const action = this.activeScriptFrame()?.state.action ?? this.effectiveAnimation();
    const arm = side === 'left' ? this.effectiveArmL() : this.effectiveArmR();
    const elbow = side === 'left' ? this.effectiveElbowL() : this.effectiveElbowR();

    if (action === 'wave') {
      return side === 'right' ? 'open' : 'relaxed';
    }
    if (action === 'cheer' || action === 'jump') {
      return 'open';
    }
    if (action === 'run') {
      return 'fist';
    }
    if ((side === 'left' && arm > 85) || (side === 'right' && arm < -85)) {
      return 'open';
    }
    if (Math.abs(elbow) > 105) {
      return 'cup';
    }
    if ((side === 'left' && arm > 18 && elbow < -65) || (side === 'right' && arm < -18 && elbow > 65)) {
      return 'fist';
    }
    return 'relaxed';
  }

  protected readonly legLTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.legL ?? this.legL()} 185 294)`,
  );
  protected readonly kneeLTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.kneeL ?? this.kneeL()} 183 350)`,
  );
  protected readonly ankleLTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.ankleL ?? this.ankleL()} 183 402)`,
  );

  protected readonly legRTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.legR ?? this.legR()} 215 294)`,
  );
  protected readonly kneeRTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.kneeR ?? this.kneeR()} 217 350)`,
  );
  protected readonly ankleRTransform = computed(
    () =>
      `rotate(${this.activeScriptFrame()?.state.joints.ankleR ?? this.ankleR()} 217 402)`,
  );

  protected readonly gazeTransform = computed(() => {
    const gx = +(this.effectiveLookX() * 3.4).toFixed(2);
    const gy = +(this.effectiveLookY() * 2.4).toFixed(2);
    return `translate(${gx} ${gy})`;
  });

  protected readonly eyeBlinkScaleY = computed(() =>
    +(1 - Math.min(0.92, Math.max(0, this.effectiveBlink()))).toFixed(3),
  );

  protected readonly tearL1 = computed(() =>
    evalTearDrop(this.effectiveTearPhase(), 0),
  );
  protected readonly tearL2 = computed(() =>
    evalTearDrop(this.effectiveTearPhase(), 0.5),
  );
  protected readonly tearR1 = computed(() =>
    evalTearDrop(this.effectiveTearPhase(), 0.23),
  );
  protected readonly tearR2 = computed(() =>
    evalTearDrop(this.effectiveTearPhase(), 0.73),
  );

  protected readonly shadowScale = computed(() => {
    const lift = this.activeScriptFrame()?.state.liftY ?? 0;
    return +Math.max(0.45, 1 - lift / 95).toFixed(3);
  });

  constructor() {
    effect(() => {
      const frame = this.activeScriptFrame();
      if (frame) {
        this.frameChange.emit(frame);
      }
    });

    effect(() => {
      const parsed = this.parsedScript();
      const externalFrame = this.scriptFrame();
      const isPaused = this.paused();

      this.stopScriptLoop();

      if (!parsed || externalFrame !== null) {
        return;
      }

      this.elapsedMs = 0;
      this.currentGlobalFrame.set(0);

      if (!isPaused && typeof window !== 'undefined') {
        this.startScriptLoop(parsed);
      }
    });
  }

  ngOnDestroy(): void {
    this.stopScriptLoop();
  }

  private startScriptLoop(parsed: DoodleVideoScript): void {
    const fps = Math.max(1, Math.round(parsed.fps || 30));
    const totalFrames = getTotalFrames(parsed);
    if (totalFrames <= 0) return;

    this.lastTickTs = performance.now();
    const tick = (now: number) => {
      const dtMs = now - this.lastTickTs;
      this.lastTickTs = now;

      if (!this.effectivePaused()) {
        this.elapsedMs += dtMs * this.effectiveAnimationSpeed();
        const rawFrame = Math.floor((this.elapsedMs / 1000) * fps);

        if (rawFrame >= totalFrames) {
          if (this.scriptLoop()) {
            const wrapped = rawFrame % totalFrames;
            this.currentGlobalFrame.set(wrapped);
          } else {
            this.currentGlobalFrame.set(totalFrames - 1);
            this.rafId = null;
            return;
          }
        } else {
          this.currentGlobalFrame.set(Math.max(0, rawFrame));
        }
      }

      this.rafId = requestAnimationFrame(tick);
    };

    this.rafId = requestAnimationFrame(tick);
  }

  private stopScriptLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  protected sw(base: number): number {
    return +(base * this.effectiveStrokeScale()).toFixed(2);
  }
}
