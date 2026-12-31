import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  DOODLE_EXPRESSION_LABELS,
  DOODLE_HEAD_EFFECT_LABELS,
  DOODLE_LIMB_CONTROLS,
  DOODLE_POSE_PRESETS,
  DOODLE_PROP_LABELS,
  DoodleAnimation,
  DoodleCharacterComponent,
  DoodleEmblem,
  DoodleExpression,
  DoodleHandPose,
  DoodleHeadEffect,
  DoodleLimbKey,
  DoodlePoseName,
  DoodlePropType,
} from '../../components/doodle-character/doodle-character';
import {
  CharacterToolbarState,
  DoodleCharacterToolbarComponent,
} from '../../components/doodle-character-toolbar/doodle-character-toolbar';
import {
  DoodleVideoScript,
  EvaluatedVideoFrame,
  validateDoodleVideoScript,
} from '../../models/doodle-script';

export type StageBackground = 'warm' | 'white' | 'grid' | 'dark' | 'stage';
export type StageAspectRatio = '9:16' | '16:9' | '1:1' | '4:3';
export type ControlTab = 'timeline' | 'character' | 'style' | 'json';

export interface SceneKeyframe {
  id: string;
  time: number;
  x: number;
  y: number;
  scale: number;
  flipX: boolean;
  expression: DoodleExpression;
  animation: DoodleAnimation;
  armL: number;
  elbowL: number;
  wristL: number;
  armR: number;
  elbowR: number;
  wristR: number;
  legL: number;
  kneeL: number;
  ankleL: number;
  legR: number;
  kneeR: number;
  ankleR: number;
  easing: 'linear' | 'easeInOut';
}

interface CharacterStyleState {
  emblem: DoodleEmblem;
  strokeScale: number;
  colorBase: string;
  colorShade: string;
  colorBlush: string;
  colorEmblem: string;
  strokeColor: string;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

@Component({
  selector: 'app-scene',
  imports: [DoodleCharacterComponent, DoodleCharacterToolbarComponent, RouterLink],
  templateUrl: './scene.html',
  styleUrl: './scene.scss',
})
export class ScenePageComponent implements OnDestroy {
  @ViewChild('stageEl') private stageRef?: ElementRef<HTMLElement>;
  @ViewChild('characterHost', { read: ElementRef })
  private characterHostRef?: ElementRef<HTMLElement>;

  protected readonly expressions: { id: DoodleExpression; label: string }[] =
    (Object.keys(DOODLE_EXPRESSION_LABELS) as DoodleExpression[]).map((id) => ({
      id,
      label: DOODLE_EXPRESSION_LABELS[id],
    }));

  protected readonly posePresets: { id: DoodlePoseName; label: string }[] = (
    Object.keys(DOODLE_POSE_PRESETS) as DoodlePoseName[]
  ).map((id) => ({
    id,
    label: DOODLE_POSE_PRESETS[id].label,
  }));

  protected readonly limbControls = DOODLE_LIMB_CONTROLS;

  protected readonly animations: { id: DoodleAnimation; label: string }[] = [
    { id: 'none', label: 'Still' },
    { id: 'idle', label: 'Breathe' },
    { id: 'walk', label: 'Walk' },
    { id: 'jump', label: 'Jump' },
  ];

  protected readonly handPoses: { id: DoodleHandPose; label: string }[] = [
    { id: 'auto', label: 'Auto' },
    { id: 'relaxed', label: 'Relaxed' },
    { id: 'open', label: 'Open Palm' },
    { id: 'cup', label: 'Cupped' },
    { id: 'fist', label: 'Fist' },
    { id: 'point', label: 'Point' },
    { id: 'thumbsUp', label: 'Thumbs Up' },
  ];

  protected readonly propOptions: { id: DoodlePropType; label: string }[] = (
    Object.keys(DOODLE_PROP_LABELS) as DoodlePropType[]
  ).map((id) => ({
    id,
    label: DOODLE_PROP_LABELS[id],
  }));

  protected readonly headEffects: { id: DoodleHeadEffect; label: string }[] = (
    Object.keys(DOODLE_HEAD_EFFECT_LABELS) as DoodleHeadEffect[]
  ).map((id) => ({
    id,
    label: DOODLE_HEAD_EFFECT_LABELS[id],
  }));

  protected readonly emblems: { id: DoodleEmblem; label: string }[] = [
    { id: 'heart', label: 'Heart' },
    { id: 'star', label: 'Star' },
    { id: 'flower', label: 'Flower' },
    { id: 'bolt', label: 'Bolt' },
    { id: 'none', label: 'None' },
  ];

  protected readonly backgrounds: { id: StageBackground; label: string }[] = [
    { id: 'stage', label: 'Stage' },
    { id: 'warm', label: 'Warm' },
    { id: 'white', label: 'White' },
    { id: 'grid', label: 'Grid' },
    { id: 'dark', label: 'Dark' },
  ];

  protected readonly aspectRatios: {
    id: StageAspectRatio;
    label: string;
  }[] = [
    { id: '9:16', label: 'YT Short' },
    { id: '16:9', label: 'YT Long' },
    { id: '1:1', label: 'Square' },
    { id: '4:3', label: 'Classic' },
  ];

  protected readonly durationOptions = [4, 6, 8] as const;

  // UI state
  protected readonly activeTab = signal<ControlTab>('timeline');
  protected readonly stageBg = signal<StageBackground>('stage');
  protected readonly aspectRatio = signal<StageAspectRatio>('16:9');
  protected readonly speechText = signal<string>('');
  protected readonly handPose = signal<DoodleHandPose>('auto');
  protected readonly propL = signal<DoodlePropType>('none');
  protected readonly propR = signal<DoodlePropType>('none');
  protected readonly propText = signal<string>('MAX = 49');
  protected readonly headEffect = signal<DoodleHeadEffect>('none');
  protected readonly characterToolbarOpen = signal<boolean>(false);

  // JSON Script mode state (sent directly to <app-doodle-character [script]="...">)
  protected readonly activeScript = signal<DoodleVideoScript | null>(null);
  protected readonly liveScriptFrame = signal<EvaluatedVideoFrame | null>(null);
  protected readonly manualScriptFrame = signal<number | null>(null);
  protected readonly scriptError = signal<string | null>(null);
  protected readonly scriptJsonText = signal<string>(
    JSON.stringify(ScenePageComponent.buildWalkCryGrowScript(), null, 2),
  );

  // Playback state
  protected readonly durationSec = signal<number>(6);
  protected readonly currentTimeSec = signal<number>(0);
  protected readonly isPlaying = signal<boolean>(true);
  protected readonly loop = signal<boolean>(true);
  protected readonly playbackSpeed = signal<number>(1);

  // Character style (global across scene)
  protected readonly style = signal<CharacterStyleState>({
    emblem: 'none',
    strokeScale: 1.0,
    colorBase: '#fdfbf7',
    colorShade: '#f3c9a6',
    colorBlush: '#f5b89a',
    colorEmblem: '#e06558',
    strokeColor: '#262626',
  });

  // Keyframes
  protected readonly keyframes = signal<SceneKeyframe[]>(
    this.buildWalkAndWavePreset(6),
  );

  // Live manual override when paused and user tweaks without saving keyframe yet
  protected readonly draftPose = signal<Omit<SceneKeyframe, 'id' | 'time'> | null>(
    null,
  );

  // Evaluated character state at currentTimeSec (interpolated between keyframes)
  protected readonly evaluated = computed(() => {
    const draft = this.draftPose();
    if (draft && !this.isPlaying()) {
      return draft;
    }

    const frames = [...this.keyframes()].sort((a, b) => a.time - b.time);
    if (frames.length === 0) {
      return this.defaultFrame();
    }

    const t = this.currentTimeSec();
    if (t <= frames[0].time) {
      return frames[0];
    }
    if (t >= frames[frames.length - 1].time) {
      return frames[frames.length - 1];
    }

    let prev = frames[0];
    let next = frames[frames.length - 1];
    for (let i = 0; i < frames.length - 1; i++) {
      if (t >= frames[i].time && t <= frames[i + 1].time) {
        prev = frames[i];
        next = frames[i + 1];
        break;
      }
    }

    const span = next.time - prev.time;
    const rawRatio = span > 0 ? (t - prev.time) / span : 0;
    const ratio =
      prev.easing === 'easeInOut' ? easeInOutQuad(rawRatio) : rawRatio;

    return {
      x: lerp(prev.x, next.x, ratio),
      y: lerp(prev.y, next.y, ratio),
      scale: lerp(prev.scale, next.scale, ratio),
      flipX: prev.flipX,
      expression: prev.expression,
      animation: prev.animation,
      armL: Math.round(lerp(prev.armL, next.armL, ratio)),
      elbowL: Math.round(lerp(prev.elbowL, next.elbowL, ratio)),
      wristL: Math.round(lerp(prev.wristL, next.wristL, ratio)),
      armR: Math.round(lerp(prev.armR, next.armR, ratio)),
      elbowR: Math.round(lerp(prev.elbowR, next.elbowR, ratio)),
      wristR: Math.round(lerp(prev.wristR, next.wristR, ratio)),
      legL: Math.round(lerp(prev.legL, next.legL, ratio)),
      kneeL: Math.round(lerp(prev.kneeL, next.kneeL, ratio)),
      ankleL: Math.round(lerp(prev.ankleL, next.ankleL, ratio)),
      legR: Math.round(lerp(prev.legR, next.legR, ratio)),
      kneeR: Math.round(lerp(prev.kneeR, next.kneeR, ratio)),
      ankleR: Math.round(lerp(prev.ankleR, next.ankleR, ratio)),
      easing: prev.easing,
    };
  });

  protected readonly nearestKeyframeId = computed(() => {
    const t = this.currentTimeSec();
    const match = this.keyframes().find((k) => Math.abs(k.time - t) < 0.08);
    return match ? match.id : null;
  });

  protected readonly toolbarState = computed<CharacterToolbarState>(() => {
    const ev = this.evaluated();
    const st = this.style();
    return {
      x: ev.x,
      y: ev.y,
      scale: ev.scale,
      flipX: ev.flipX,
      expression: ev.expression,
      animation: ev.animation,
      armL: ev.armL,
      elbowL: ev.elbowL,
      wristL: ev.wristL,
      armR: ev.armR,
      elbowR: ev.elbowR,
      wristR: ev.wristR,
      legL: ev.legL,
      kneeL: ev.kneeL,
      ankleL: ev.ankleL,
      legR: ev.legR,
      kneeR: ev.kneeR,
      ankleR: ev.ankleR,
      emblem: st.emblem,
      strokeScale: st.strokeScale,
      colorBase: st.colorBase,
      colorShade: st.colorShade,
      colorBlush: st.colorBlush,
      colorEmblem: st.colorEmblem,
      strokeColor: st.strokeColor,
      playbackSpeed: this.playbackSpeed(),
      isPlaying: this.isPlaying(),
      speechText: this.speechText(),
    };
  });

  private rafId: number | null = null;
  private lastFrameTs = 0;
  private isDraggingCharacter = false;

  constructor() {
    if (typeof window !== 'undefined') {
      this.startLoop();
    }
  }

  ngOnDestroy(): void {
    this.stopLoop();
  }

  // --- Playback Loop ---

  private startLoop(): void {
    this.stopLoop();
    this.lastFrameTs = performance.now();
    const tick = (now: number) => {
      const dtSec = (now - this.lastFrameTs) / 1000;
      this.lastFrameTs = now;

      if (this.isPlaying()) {
        const dur = this.durationSec();
        let nextTime = this.currentTimeSec() + dtSec * this.playbackSpeed();
        if (nextTime >= dur) {
          if (this.loop()) {
            nextTime = nextTime % dur;
          } else {
            nextTime = dur;
            this.isPlaying.set(false);
          }
        }
        this.currentTimeSec.set(+nextTime.toFixed(3));
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  protected togglePlay(): void {
    const next = !this.isPlaying();
    if (next) {
      this.draftPose.set(null);
      this.manualScriptFrame.set(null);
      if (this.currentTimeSec() >= this.durationSec()) {
        this.currentTimeSec.set(0);
      }
      this.lastFrameTs = performance.now();
    }
    this.isPlaying.set(next);
  }

  protected stopPlayback(): void {
    this.isPlaying.set(false);
    this.draftPose.set(null);
    this.currentTimeSec.set(0);
    if (this.activeScript()) {
      this.manualScriptFrame.set(0);
    }
  }

  protected scrubScriptFrame(value: string | number): void {
    const frame = Math.max(0, Math.round(Number(value) || 0));
    this.isPlaying.set(false);
    this.manualScriptFrame.set(frame);
  }

  protected scrubTo(value: string | number): void {
    const t = Math.max(0, Math.min(this.durationSec(), Number(value)));
    this.draftPose.set(null);
    this.currentTimeSec.set(t);
  }

  protected setDuration(dur: number): void {
    const oldDur = this.durationSec();
    this.durationSec.set(dur);
    if (oldDur > 0) {
      const ratio = dur / oldDur;
      this.keyframes.update((frames) =>
        frames.map((f) => ({
          ...f,
          time: +(f.time * ratio).toFixed(2),
        })),
      );
      this.currentTimeSec.set(
        +Math.min(dur, this.currentTimeSec() * ratio).toFixed(2),
      );
    }
  }

  // --- Keyframe Editing ---

  protected addOrUpdateKeyframe(): void {
    const t = +this.currentTimeSec().toFixed(2);
    const current = this.evaluated();
    const existing = this.keyframes().find((k) => Math.abs(k.time - t) < 0.08);

    if (existing) {
      this.keyframes.update((frames) =>
        frames.map((f) =>
          f.id === existing.id ? { ...current, id: existing.id, time: f.time } : f,
        ),
      );
    } else {
      const newFrame: SceneKeyframe = {
        ...current,
        id: `kf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        time: t,
      };
      this.keyframes.update((frames) =>
        [...frames, newFrame].sort((a, b) => a.time - b.time),
      );
    }
    this.draftPose.set(null);
  }

  protected jumpToKeyframe(kf: SceneKeyframe): void {
    this.isPlaying.set(false);
    this.draftPose.set(null);
    this.currentTimeSec.set(kf.time);
  }

  protected deleteKeyframe(id: string): void {
    if (this.keyframes().length <= 1) return;
    this.keyframes.update((frames) => frames.filter((f) => f.id !== id));
    this.draftPose.set(null);
  }

  // --- Updating Current Pose/Transform ---

  private updateCurrentProp<K extends keyof Omit<SceneKeyframe, 'id' | 'time'>>(
    key: K,
    value: Omit<SceneKeyframe, 'id' | 'time'>[K],
  ): void {
    const t = this.currentTimeSec();
    const match = this.keyframes().find((k) => Math.abs(k.time - t) < 0.08);
    if (match) {
      this.keyframes.update((frames) =>
        frames.map((f) => (f.id === match.id ? { ...f, [key]: value } : f)),
      );
      this.draftPose.set(null);
    } else {
      const base = this.evaluated();
      this.draftPose.set({ ...base, [key]: value });
    }
  }

  protected setX(val: number): void {
    this.updateCurrentProp('x', Math.max(8, Math.min(92, val)));
  }

  protected setY(val: number): void {
    this.updateCurrentProp('y', Math.max(15, Math.min(85, val)));
  }

  protected setScale(val: number): void {
    this.updateCurrentProp('scale', Math.max(0.4, Math.min(1.8, val)));
  }

  protected toggleFlipX(): void {
    this.updateCurrentProp('flipX', !this.evaluated().flipX);
  }

  protected setEasing(easing: 'linear' | 'easeInOut'): void {
    this.updateCurrentProp('easing', easing);
  }

  protected setExpression(exp: DoodleExpression): void {
    this.updateCurrentProp('expression', exp);
  }

  protected setAnimation(anim: DoodleAnimation): void {
    this.updateCurrentProp('animation', anim);
  }

  protected applyPosePreset(pose: DoodlePoseName): void {
    const p = DOODLE_POSE_PRESETS[pose];
    const base = this.evaluated();
    const updated: Omit<SceneKeyframe, 'id' | 'time'> = {
      ...base,
      armL: p.armL,
      elbowL: p.elbowL ?? 0,
      wristL: p.wristL ?? 0,
      armR: p.armR,
      elbowR: p.elbowR ?? 0,
      wristR: p.wristR ?? 0,
      legL: p.legL,
      kneeL: p.kneeL ?? 0,
      ankleL: p.ankleL ?? 0,
      legR: p.legR,
      kneeR: p.kneeR ?? 0,
      ankleR: p.ankleR ?? 0,
    };
    const t = this.currentTimeSec();
    const match = this.keyframes().find((k) => Math.abs(k.time - t) < 0.08);
    if (match) {
      this.keyframes.update((frames) =>
        frames.map((f) =>
          f.id === match.id ? { ...updated, id: f.id, time: f.time } : f,
        ),
      );
      this.draftPose.set(null);
    } else {
      this.draftPose.set(updated);
    }
  }

  protected setLimb(limb: DoodleLimbKey, value: number): void {
    this.updateCurrentProp(limb, value);
  }

  // --- Global Style ---

  protected setEmblem(emblem: DoodleEmblem): void {
    this.style.update((s) => ({ ...s, emblem }));
  }

  protected setStyleColor(
    key:
      | 'colorBase'
      | 'colorShade'
      | 'colorBlush'
      | 'colorEmblem'
      | 'strokeColor',
    value: string,
  ): void {
    this.style.update((s) => ({ ...s, [key]: value }));
  }

  protected setStrokeScale(value: number): void {
    this.style.update((s) => ({ ...s, strokeScale: value }));
  }

  protected setPlaybackSpeed(speed: number): void {
    this.playbackSpeed.set(speed);
  }

  protected onCharacterDoubleClick(event: MouseEvent): void {
    event.stopPropagation();
    this.isPlaying.set(false);
    this.characterToolbarOpen.set(true);
  }

  protected resetCharacterToDefault(): void {
    const base = this.defaultFrame();
    const t = this.currentTimeSec();
    const match = this.keyframes().find((k) => Math.abs(k.time - t) < 0.08);
    if (match) {
      this.keyframes.update((frames) =>
        frames.map((f) =>
          f.id === match.id ? { ...base, id: f.id, time: f.time } : f,
        ),
      );
      this.draftPose.set(null);
    } else {
      this.draftPose.set(base);
    }
    this.style.set({
      emblem: 'heart',
      strokeScale: 1.0,
      colorBase: '#fdfbf7',
      colorShade: '#f3c9a6',
      colorBlush: '#f5b89a',
      colorEmblem: '#e06558',
      strokeColor: '#1e1e1e',
    });
    this.playbackSpeed.set(1);
    this.speechText.set('');
    this.propL.set('none');
    this.propR.set('none');
    this.propText.set('MAX = 49');
    this.headEffect.set('none');
  }

  // --- Stage Dragging ---

  protected onCharacterPointerDown(event: PointerEvent): void {
    event.preventDefault();
    this.isPlaying.set(false);
    this.isDraggingCharacter = true;
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected onCharacterPointerMove(event: PointerEvent): void {
    if (!this.isDraggingCharacter || !this.stageRef) return;
    const rect = this.stageRef.nativeElement.getBoundingClientRect();
    const xPct = ((event.clientX - rect.left) / rect.width) * 100;
    const yPct = ((event.clientY - rect.top) / rect.height) * 100;
    this.setX(Math.round(xPct));
    this.setY(Math.round(yPct));
  }

  protected onCharacterPointerUp(): void {
    this.isDraggingCharacter = false;
  }

  // --- Scene Presets ---

  protected loadPreset(
    preset: 'walk-wave' | 'bounce-cheer' | 'peek-greet' | 'still',
  ): void {
    const dur = this.durationSec();
    this.draftPose.set(null);
    this.currentTimeSec.set(0);

    switch (preset) {
      case 'walk-wave':
        this.keyframes.set(this.buildWalkAndWavePreset(dur));
        this.speechText.set('Hey there!');
        break;
      case 'bounce-cheer':
        this.keyframes.set([
          {
            ...this.defaultFrame(),
            id: 'kf-1',
            time: 0,
            x: 50,
            y: 56,
            animation: 'idle',
            expression: 'happy',
          },
          {
            ...this.defaultFrame(),
            id: 'kf-2',
            time: +(dur * 0.35).toFixed(2),
            x: 50,
            y: 52,
            scale: 1.08,
            animation: 'jump',
            expression: 'excited',
            armL: -48,
            armR: -18,
            legL: 12,
            legR: -12,
          },
          {
            ...this.defaultFrame(),
            id: 'kf-3',
            time: +(dur * 0.7).toFixed(2),
            x: 50,
            y: 56,
            scale: 1,
            animation: 'idle',
            expression: 'winking',
          },
          {
            ...this.defaultFrame(),
            id: 'kf-4',
            time: dur,
            x: 50,
            y: 56,
            animation: 'idle',
            expression: 'happy',
          },
        ]);
        this.speechText.set('Woohoo!');
        break;
      case 'peek-greet':
        this.keyframes.set([
          {
            ...this.defaultFrame(),
            id: 'kf-1',
            time: 0,
            x: 16,
            y: 58,
            scale: 0.85,
            animation: 'walk',
            expression: 'shy',
          },
          {
            ...this.defaultFrame(),
            id: 'kf-2',
            time: +(dur * 0.35).toFixed(2),
            x: 50,
            y: 56,
            scale: 1,
            animation: 'none',
            expression: 'surprised',
          },
          {
            ...this.defaultFrame(),
            id: 'kf-3',
            time: +(dur * 0.6).toFixed(2),
            x: 50,
            y: 56,
            scale: 1.05,
            animation: 'idle',
            expression: 'happy',
          },
          {
            ...this.defaultFrame(),
            id: 'kf-4',
            time: dur,
            x: 50,
            y: 56,
            scale: 1.05,
            animation: 'idle',
            expression: 'winking',
          },
        ]);
        this.speechText.set('Oh, hi!');
        break;
      case 'still':
        this.keyframes.set([
          {
            ...this.defaultFrame(),
            id: 'kf-1',
            time: 0,
            x: 50,
            y: 55,
            animation: 'idle',
            expression: 'happy',
          },
        ]);
        this.speechText.set('');
        break;
    }
    this.isPlaying.set(true);
  }

  private buildWalkAndWavePreset(dur: number): SceneKeyframe[] {
    return [
      {
        ...this.defaultFrame(),
        id: 'kf-1',
        time: 0,
        x: 20,
        y: 58,
        scale: 0.95,
        animation: 'walk',
        expression: 'happy',
        easing: 'easeInOut',
      },
      {
        ...this.defaultFrame(),
        id: 'kf-2',
        time: +(dur * 0.42).toFixed(2),
        x: 50,
        y: 56,
        scale: 1.0,
        animation: 'idle',
        expression: 'winking',
        easing: 'easeInOut',
      },
      {
        ...this.defaultFrame(),
        id: 'kf-3',
        time: +(dur * 0.68).toFixed(2),
        x: 50,
        y: 52,
        scale: 1.08,
        animation: 'jump',
        expression: 'excited',
        armL: -48,
        armR: -18,
        easing: 'easeInOut',
      },
      {
        ...this.defaultFrame(),
        id: 'kf-4',
        time: dur,
        x: 80,
        y: 58,
        scale: 0.95,
        animation: 'walk',
        expression: 'happy',
        easing: 'easeInOut',
      },
    ];
  }

  private defaultFrame(): SceneKeyframe {
    return {
      id: 'kf-default',
      time: 0,
      x: 50,
      y: 55,
      scale: 1,
      flipX: false,
      expression: 'happy',
      animation: 'idle',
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
      easing: 'easeInOut',
    };
  }

  // --- JSON Script Mode ---

  private static buildWalkCryGrowScript(): DoodleVideoScript {
    return {
      version: 2,
      fps: 60,
      stage: {
        aspectRatio: '16:9',
        background: 'stage',
      },
      character: {
        emblem: 'none',
        strokeScale: 1,
      },
      scenes: [
        {
          id: 'walk-smiling',
          name: 'Walk & Warm Smile',
          duration: 2.0,
          start: {
            x: 20,
            y: 78,
            scale: 1.0,
            facing: 'right',
            pose: 'neutral',
            action: { type: 'walk', cadence: 1.05, intensity: 1.0 },
            expression: 'smiling',
            look: { x: 0.45, y: 0 },
          },
          keyframes: [
            {
              at: 1.65,
              x: 52,
              easing: 'easeInOut',
            },
            {
              at: 1.72,
              action: 'idle',
              pose: 'sad',
              expression: 'teary',
              look: { x: 0.1, y: 0.35 },
              easing: 'easeInOut',
            },
            {
              at: 2.0,
              pose: 'grief',
              easing: 'easeInOut',
            },
          ],
        },
        {
          id: 'cry-and-grow',
          name: 'Cry & Grow +30%',
          duration: 2.0,
          start: {
            x: 52,
            y: 78,
            scale: 1.0,
            facing: 'right',
            pose: 'grief',
            action: { type: 'sob', cadence: 1.15, intensity: 1.0 },
            expression: 'crying',
            look: { x: 0, y: 0.4 },
          },
          keyframes: [
            {
              at: 0.26,
              scale: 0.96,
              squash: -0.05,
              pose: 'cryingHandsUp',
              hands: 'cup',
              easing: 'easeInOut',
            },
            {
              at: 1.38,
              scale: 1.3,
              squash: 0.02,
              easing: 'easeOutBack',
            },
            {
              at: 2.0,
              scale: 1.3,
              squash: 0,
              easing: 'easeOut',
            },
          ],
        },
      ],
    };
  }

  private static buildWalkWaveCheerScript(): DoodleVideoScript {
    return {
      version: 2,
      fps: 60,
      stage: {
        aspectRatio: '16:9',
        background: 'stage',
      },
      scenes: [
        {
          id: 'stroll-in',
          duration: 2.2,
          start: {
            x: 18,
            y: 78,
            scale: 1.0,
            facing: 'right',
            action: 'walk',
            expression: 'smiling',
            look: { x: 0.4, y: 0 },
          },
          keyframes: [
            { at: 1.9, x: 50, easing: 'easeInOut' },
            { at: 2.0, action: 'wave', expression: 'happy', speech: 'Hey there!' },
          ],
        },
        {
          id: 'greet-and-cheer',
          duration: 2.3,
          start: {
            x: 50,
            y: 78,
            scale: 1.0,
            facing: 'right',
            action: 'wave',
            expression: 'winking',
            speech: 'Hey there!',
          },
          keyframes: [
            { at: 1.0, action: 'cheer', expression: 'excited', speech: 'Let’s create!' },
            { at: 2.3, scale: 1.08, easing: 'easeOut' },
          ],
        },
      ],
    };
  }

  protected loadJsonPreset(preset: 'walk-cry-grow' | 'walk-wave-cheer'): void {
    const script =
      preset === 'walk-cry-grow'
        ? ScenePageComponent.buildWalkCryGrowScript()
        : ScenePageComponent.buildWalkWaveCheerScript();
    this.scriptJsonText.set(JSON.stringify(script, null, 2));
    this.runJsonScript();
  }

  protected runJsonScript(): void {
    this.scriptError.set(null);
    let parsed: unknown;
    try {
      parsed = JSON.parse(this.scriptJsonText());
    } catch {
      this.scriptError.set('Invalid JSON syntax.');
      return;
    }

    const validation = validateDoodleVideoScript(parsed);
    if (!validation.valid) {
      this.scriptError.set(validation.errors.join(' '));
      return;
    }

    this.characterToolbarOpen.set(false);
    this.manualScriptFrame.set(null);
    this.activeScript.set(parsed as DoodleVideoScript);
    this.isPlaying.set(true);
  }

  protected stopJsonScript(): void {
    this.activeScript.set(null);
    this.liveScriptFrame.set(null);
    this.manualScriptFrame.set(null);
    this.scriptError.set(null);
  }

  protected generateScriptFromTimeline(): void {
    const fps = 60;
    const sorted = [...this.keyframes()].sort((a, b) => a.time - b.time);
    const first = sorted[0] ?? this.defaultFrame();
    const st = this.style();

    const script: DoodleVideoScript = {
      version: 2,
      fps,
      stage: {
        aspectRatio: this.aspectRatio(),
        background: this.stageBg(),
      },
      character: {
        emblem: st.emblem,
        strokeScale: st.strokeScale,
        colors: {
          colorBase: st.colorBase,
          colorShade: st.colorShade,
          colorBlush: st.colorBlush,
          colorEmblem: st.colorEmblem,
          strokeColor: st.strokeColor,
        },
      },
      scenes: [
        {
          id: 'timeline-scene',
          duration: this.durationSec(),
          start: {
            x: Math.round(first.x),
            y: 78,
            scale: +first.scale.toFixed(2),
            facing: first.flipX ? 'left' : 'right',
            expression: first.expression,
            action: first.animation,
            speech: this.speechText(),
            propL: this.propL(),
            propR: this.propR(),
            propText: this.propText(),
            headEffect: this.headEffect(),
            joints: {
              armL: first.armL,
              elbowL: first.elbowL,
              wristL: first.wristL,
              armR: first.armR,
              elbowR: first.elbowR,
              wristR: first.wristR,
              legL: first.legL,
              kneeL: first.kneeL,
              ankleL: first.ankleL,
              legR: first.legR,
              kneeR: first.kneeR,
              ankleR: first.ankleR,
            },
          },
          keyframes: sorted.slice(1).map((kf) => ({
            at: +kf.time.toFixed(2),
            x: Math.round(kf.x),
            scale: +kf.scale.toFixed(2),
            facing: kf.flipX ? 'left' : 'right',
            expression: kf.expression,
            action: kf.animation,
            easing: kf.easing,
            joints: {
              armL: kf.armL,
              elbowL: kf.elbowL,
              wristL: kf.wristL,
              armR: kf.armR,
              elbowR: kf.elbowR,
              wristR: kf.wristR,
              legL: kf.legL,
              kneeL: kf.kneeL,
              ankleL: kf.ankleL,
              legR: kf.legR,
              kneeR: kf.kneeR,
              ankleR: kf.ankleR,
            },
          })),
        },
      ],
    };

    this.scriptError.set(null);
    this.scriptJsonText.set(JSON.stringify(script, null, 2));
  }

  // --- Export SVG ---

  protected exportSvg(): void {
    const svgEl = this.characterHostRef?.nativeElement.querySelector('svg');
    if (!svgEl) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgEl);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `doodle-character-${this.evaluated().expression}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }
}
