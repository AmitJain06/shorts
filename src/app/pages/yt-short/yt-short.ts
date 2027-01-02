import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  effect,
  signal,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { DoodleArrayStripComponent } from '../../components/doodle-array-strip/doodle-array-strip';
import { DoodleCaptionBannerComponent } from '../../components/doodle-caption-banner/doodle-caption-banner';
import { DoodleCharacterComponent } from '../../components/doodle-character/doodle-character';
import { DoodleCodeCardComponent } from '../../components/doodle-code-card/doodle-code-card';
import { DoodleFormulaBoardComponent } from '../../components/doodle-formula-board/doodle-formula-board';
import { DoodleWaterContainerComponent } from '../../components/doodle-water-container/doodle-water-container';
import {
  CONTAINER_HEIGHTS,
  STORY_ACTS,
  STORY_TOTAL_DURATION_SEC,
  StoryActMeta,
  evaluateContainerShortAtTimeMs,
} from '../../models/container-water-story';
import {
  STORY_V2_ACTS,
  evaluateContainerShortV2AtTimeMs,
} from '../../models/container-water-v2-story';

interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';
export type ShortRatioId = '9:16' | '9:14';
export type ShortTheme = 'paper' | 'dark';
export type VoiceMode = 'off' | 'en' | 'hi' | 'tts';
export type StoryVersionId = 'v2' | 'v1';

function resolveVoiceTrack(
  storyVersion: StoryVersionId,
  mode: 'en' | 'hi',
): { url: string; workspacePath: string } {
  if (mode === 'hi' && storyVersion === 'v2') {
    return {
      url: '/audio/container-water-v2-hi.mp3',
      workspacePath: 'public/audio/container-water-v2-hi.mp3',
    };
  }
  if (mode === 'hi') {
    return {
      url: '/audio/container-water-hi.mp3',
      workspacePath: 'public/audio/container-water-hi.mp3',
    };
  }
  return {
    url: '/audio/container-water-en.mp3',
    workspacePath: 'public/audio/container-water-en.mp3',
  };
}

declare global {
  interface Window {
    __setRecordTime?: (timeMs: number) => void;
  }
}

const RECORDER_API = 'http://localhost:4300/api/record';

@Component({
  selector: 'app-yt-short',
  imports: [
    RouterLink,
    DoodleCharacterComponent,
    DoodleWaterContainerComponent,
    DoodleArrayStripComponent,
    DoodleFormulaBoardComponent,
    DoodleCodeCardComponent,
    DoodleCaptionBannerComponent,
  ],
  templateUrl: './yt-short.html',
  styleUrl: './yt-short.scss',
})
export class YtShort implements OnDestroy {
  @ViewChild('shortFrame') private shortFrameRef?: ElementRef<HTMLElement>;
  @ViewChild('voiceAudioEl') private voiceAudioRef?: ElementRef<HTMLAudioElement>;

  protected readonly heights = CONTAINER_HEIGHTS;
  protected readonly storyVersion = signal<StoryVersionId>('v2');
  protected readonly acts = computed(() =>
    this.storyVersion() === 'v2' ? STORY_V2_ACTS : STORY_ACTS,
  );
  protected readonly totalDurationSec = STORY_TOTAL_DURATION_SEC;

  protected readonly fpsOptions = [30, 45, 60] as const;
  protected readonly speedOptions = [1, 1.25, 1.5] as const;
  protected readonly durationOptions = [16, 30, 60, 115, 180] as const;

  protected readonly ratio = signal<ShortRatioId>('9:16');
  protected readonly theme = signal<ShortTheme>('paper');
  protected readonly isPlaying = signal(true);
  protected readonly loop = signal(true);
  protected readonly playbackSpeed = signal<number>(1);
  protected readonly voiceMode = signal<VoiceMode>('off');
  protected readonly voiceEnabled = computed(() => this.voiceMode() !== 'off');
  protected readonly voiceAudioUrl = computed(() => {
    const mode = this.voiceMode();
    return mode === 'en' || mode === 'hi'
      ? resolveVoiceTrack(this.storyVersion(), mode).url
      : null;
  });
  protected readonly showShortsUi = signal(false);
  protected readonly liked = signal(false);

  /** Master deterministic timeline clock in milliseconds [0 .. 115000). */
  protected readonly currentTimeMs = signal<number>(0);

  /** Synchronized stage state evaluated purely from `currentTimeMs()` and active story version. */
  protected readonly stage = computed(() =>
    this.storyVersion() === 'v2'
      ? evaluateContainerShortV2AtTimeMs(this.currentTimeMs())
      : evaluateContainerShortAtTimeMs(this.currentTimeMs()),
  );

  protected readonly activeActIndex = computed(() => this.stage().act.index);

  // Area Selection & Playwright MP4 Recorder state
  protected readonly isRecordMode = signal(false);
  protected readonly selectionActive = signal(false);
  protected readonly selection = signal<SelectionRect>({
    x: 420,
    y: 72,
    width: 360,
    height: 640,
  });
  protected readonly selectedFps = signal<30 | 45 | 60>(30);
  protected readonly durationSec = signal<number>(STORY_TOTAL_DURATION_SEC);
  protected readonly recordFromCurrentTime = signal<boolean>(false);
  protected readonly audioFilePath = signal<string>('');
  protected readonly isRecording = signal(false);
  protected readonly recordStatus = signal<string | null>(null);
  protected readonly recordError = signal<string | null>(null);

  private rafId: number | null = null;
  private lastTickTs = 0;
  private lastSpokenBeatId: string | null = null;

  private dragState:
    | {
        mode: 'move';
        startX: number;
        startY: number;
        origin: SelectionRect;
      }
    | {
        mode: 'resize';
        corner: ResizeCorner;
        startX: number;
        startY: number;
        origin: SelectionRect;
      }
    | null = null;

  constructor() {
    const params =
      typeof window !== 'undefined'
        ? new URLSearchParams(window.location.search)
        : null;

    if (params?.get('story') === 'v1' || params?.get('story') === 'v2') {
      this.storyVersion.set(params.get('story') as StoryVersionId);
    }
    if (params?.get('theme') === 'dark' || params?.get('theme') === 'paper') {
      this.theme.set(params.get('theme') as ShortTheme);
    }
    if (params?.get('ratio') === '9:14' || params?.get('ratio') === '9:16') {
      this.ratio.set(params.get('ratio') as ShortRatioId);
    }
    if (params?.get('ui') === '1') {
      this.showShortsUi.set(true);
    } else if (params?.get('ui') === '0') {
      this.showShortsUi.set(false);
    }

    const startSecParam = Number(params?.get('startSec') ?? NaN);
    const baseOffsetMs =
      !Number.isNaN(startSecParam) && startSecParam >= 0
        ? startSecParam * 1000
        : 0;

    if (baseOffsetMs > 0) {
      this.currentTimeMs.set(baseOffsetMs % (this.totalDurationSec * 1000));
    }

    if (params?.get('record') === '1') {
      this.isRecordMode.set(true);
      this.isPlaying.set(false);

      if (typeof window !== 'undefined') {
        window.__setRecordTime = (timeMs: number) => {
          const totalMs = this.totalDurationSec * 1000;
          const target = Math.min(totalMs - 1, Math.max(0, baseOffsetMs + timeMs));
          this.currentTimeMs.set(target);
        };
      }
    } else if (typeof window !== 'undefined') {
      this.startLoop();
    }

    // Optional browser Web Speech API live preview narration (only when voiceMode === 'tts')
    effect(() => {
      const beat = this.stage().beat;
      const mode = this.voiceMode();
      const playing = this.isPlaying();
      if (
        typeof window === 'undefined' ||
        !('speechSynthesis' in window) ||
        this.isRecordMode()
      ) {
        return;
      }
      if (mode !== 'tts' || !playing) {
        window.speechSynthesis.cancel();
        this.lastSpokenBeatId = null;
        return;
      }
      if (this.lastSpokenBeatId !== beat.id) {
        this.lastSpokenBeatId = beat.id;
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(beat.narration);
        utter.rate = Math.min(1.45, 1.06 * this.playbackSpeed());
        utter.pitch = 1.02;
        window.speechSynthesis.speak(utter);
      }
    });

    // Keep pre-generated EN / HI <audio> track synced with timeline play/pause/speed
    effect(() => {
      const mode = this.voiceMode();
      const playing = this.isPlaying();
      const speed = this.playbackSpeed();
      const audio = this.voiceAudioRef?.nativeElement;
      if (!audio || this.isRecordMode()) return;

      if (mode !== 'en' && mode !== 'hi') {
        audio.pause();
        return;
      }

      audio.playbackRate = speed;
      const targetSec = this.currentTimeMs() / 1000;
      if (Math.abs(audio.currentTime - targetSec) > 0.35) {
        audio.currentTime = targetSec;
      }
      if (playing) {
        audio.play().catch(() => {
          // Ignore autoplay restriction until user interacts
        });
      } else {
        audio.pause();
      }
    });
  }

  ngOnDestroy(): void {
    this.stopLoop();
    this.detachPointerListeners();
    if (typeof window !== 'undefined') {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (window.__setRecordTime) {
        delete window.__setRecordTime;
      }
    }
  }

  protected aspectNumeric(): number {
    return this.ratio() === '9:16' ? 9 / 16 : 9 / 14;
  }

  protected toggleRatio(): void {
    this.ratio.update((r) => (r === '9:16' ? '9:14' : '9:16'));
    if (this.selectionActive()) {
      setTimeout(() => this.snapToStage(), 0);
    }
  }

  protected toggleTheme(): void {
    this.theme.update((t) => (t === 'paper' ? 'dark' : 'paper'));
  }

  protected toggleStoryVersion(): void {
    const next: StoryVersionId = this.storyVersion() === 'v2' ? 'v1' : 'v2';
    this.storyVersion.set(next);
    this.lastSpokenBeatId = null;
    this.currentTimeMs.set(0);
    const mode = this.voiceMode();
    if (mode === 'en' || mode === 'hi') {
      this.audioFilePath.set(resolveVoiceTrack(next, mode).workspacePath);
    }
    this.syncAudioElementTime(0);
  }

  protected setVoiceMode(mode: VoiceMode): void {
    this.voiceMode.set(mode);
    if (mode === 'en' || mode === 'hi') {
      this.audioFilePath.set(
        resolveVoiceTrack(this.storyVersion(), mode).workspacePath,
      );
    }
    this.syncAudioElementTime(this.currentTimeMs() / 1000);
  }

  protected toggleVoice(): void {
    const order: VoiceMode[] = ['off', 'en', 'hi', 'tts'];
    const idx = order.indexOf(this.voiceMode());
    this.setVoiceMode(order[(idx + 1) % order.length]);
  }

  protected voiceButtonLabel(): string {
    switch (this.voiceMode()) {
      case 'en':
        return 'Voice: EN';
      case 'hi':
        return 'Voice: HI';
      case 'tts':
        return 'Voice: TTS';
      default:
        return 'Voice: Off';
    }
  }

  private syncAudioElementTime(sec: number): void {
    const audio = this.voiceAudioRef?.nativeElement;
    if (!audio) return;
    if (Math.abs(audio.currentTime - sec) > 0.15) {
      audio.currentTime = Math.max(0, Math.min(this.totalDurationSec, sec));
    }
  }

  protected togglePlay(): void {
    const next = !this.isPlaying();
    if (next && this.currentTimeMs() >= this.totalDurationSec * 1000 - 40) {
      this.currentTimeMs.set(0);
    }
    this.isPlaying.set(next);
    if (next) {
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  protected restart(): void {
    this.lastSpokenBeatId = null;
    this.currentTimeMs.set(0);
    this.syncAudioElementTime(0);
    if (!this.isPlaying()) {
      this.isPlaying.set(true);
      this.startLoop();
    }
  }

  protected selectAct(act: StoryActMeta): void {
    this.lastSpokenBeatId = null;
    this.currentTimeMs.set(act.startSec * 1000);
    this.syncAudioElementTime(act.startSec);
  }

  protected scrubToSec(rawSec: string | number): void {
    const sec = Math.max(
      0,
      Math.min(this.totalDurationSec - 0.01, Number(rawSec) || 0),
    );
    this.lastSpokenBeatId = null;
    this.currentTimeMs.set(Math.round(sec * 1000));
    this.syncAudioElementTime(sec);
  }

  protected setSpeed(spd: number): void {
    this.playbackSpeed.set(spd);
  }

  protected actProgressPct(act: StoryActMeta): number {
    const t = this.stage().timeSec;
    if (t >= act.endSec) return 100;
    if (t <= act.startSec) return 0;
    return +(((t - act.startSec) / (act.endSec - act.startSec)) * 100).toFixed(1);
  }

  protected formatClock(sec: number): string {
    const whole = Math.max(0, Math.floor(sec));
    const m = Math.floor(whole / 60);
    const s = whole % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  }

  protected toggleShortsUi(): void {
    this.showShortsUi.update((v) => !v);
  }

  protected toggleLike(): void {
    this.liked.update((v) => !v);
  }

  protected toggleSelectionMode(): void {
    const next = !this.selectionActive();
    this.selectionActive.set(next);
    this.recordError.set(null);
    this.recordStatus.set(null);
    if (next) {
      setTimeout(() => this.snapToStage(), 0);
    }
  }

  protected snapToStage(): void {
    const el = this.shortFrameRef?.nativeElement;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ar = this.aspectNumeric();
    const width = Math.max(180, Math.round(rect.width));
    const height = Math.round(width / ar);
    this.selection.set({
      x: Math.max(0, Math.round(rect.left)),
      y: Math.max(0, Math.round(rect.top)),
      width,
      height,
    });
  }

  protected setFps(fps: 30 | 45 | 60): void {
    this.selectedFps.set(fps);
  }

  protected setDuration(sec: number): void {
    this.durationSec.set(sec);
  }

  protected selectCurrentActDuration(): void {
    const act = this.stage().act;
    this.currentTimeMs.set(act.startSec * 1000);
    this.recordFromCurrentTime.set(true);
    this.durationSec.set(act.endSec - act.startSec);
  }

  protected onScaleSlider(event: Event): void {
    const nextWidth = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(nextWidth)) return;
    const ar = this.aspectNumeric();
    const cur = this.selection();
    const clamped = this.clampRect({
      ...cur,
      width: nextWidth,
      height: Math.round(nextWidth / ar),
    });
    this.selection.set(clamped);
  }

  protected startMove(event: PointerEvent): void {
    event.preventDefault();
    this.dragState = {
      mode: 'move',
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...this.selection() },
    };
    this.attachPointerListeners();
  }

  protected startResize(corner: ResizeCorner, event: PointerEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.dragState = {
      mode: 'resize',
      corner,
      startX: event.clientX,
      startY: event.clientY,
      origin: { ...this.selection() },
    };
    this.attachPointerListeners();
  }

  protected async recordSelectedArea(): Promise<void> {
    if (this.isRecording()) return;
    this.isRecording.set(true);
    this.recordError.set(null);
    this.recordStatus.set(
      `Recording ${this.selectedFps()} FPS (${this.durationSec()}s, ${this.ratio()}) via Playwright...`,
    );

    try {
      const base = new URL(window.location.href);
      base.searchParams.set('record', '1');
      base.searchParams.set('story', this.storyVersion());
      base.searchParams.set('theme', this.theme());
      base.searchParams.set('ratio', this.ratio());
      base.searchParams.set('ui', this.showShortsUi() ? '1' : '0');
      const startSec = this.recordFromCurrentTime()
        ? +(this.currentTimeMs() / 1000).toFixed(2)
        : 0;
      base.searchParams.set('startSec', String(startSec));

      const response = await fetch(RECORDER_API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: base.toString(),
          viewport: {
            width: window.innerWidth,
            height: window.innerHeight,
          },
          clip: this.selection(),
          fps: this.selectedFps(),
          durationSec: this.durationSec(),
          ratio: this.ratio(),
          audioPath: this.audioFilePath().trim() || undefined,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(
          errBody.error || `Recorder returned HTTP ${response.status}`,
        );
      }

      const blob = await response.blob();
      const filename =
        response.headers.get('X-Recording-File') ||
        `leetcode-11-container-water-${this.selectedFps()}fps.mp4`;

      const downloadUrl = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = downloadUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(downloadUrl);

      this.recordStatus.set(`Saved & downloaded ${filename}`);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to reach recorder server';
      this.recordError.set(
        `${message}. Make sure "npm run recorder" is running on port 4300.`,
      );
      this.recordStatus.set(null);
    } finally {
      this.isRecording.set(false);
    }
  }

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (!this.dragState) return;
    const ar = this.aspectNumeric();
    const dx = event.clientX - this.dragState.startX;
    const dy = event.clientY - this.dragState.startY;
    const { origin } = this.dragState;

    if (this.dragState.mode === 'move') {
      this.selection.set(
        this.clampRect({
          ...origin,
          x: origin.x + dx,
          y: origin.y + dy,
        }),
      );
      return;
    }

    const corner = this.dragState.corner;
    const deltaW = corner === 'ne' || corner === 'se' ? dx : -dx;
    const deltaH = corner === 'sw' || corner === 'se' ? dy : -dy;

    const scaleDelta =
      Math.abs(deltaW) >= Math.abs(deltaH * ar)
        ? deltaW
        : Math.round(deltaH * ar);

    const maxW = Math.min(
      window.innerWidth - 16,
      Math.round((window.innerHeight - 16) * ar),
    );
    const nextW = Math.max(144, Math.min(maxW, origin.width + scaleDelta));
    const nextH = Math.round(nextW / ar);

    let nextX = origin.x;
    let nextY = origin.y;
    if (corner === 'nw' || corner === 'sw') {
      nextX = origin.x + (origin.width - nextW);
    }
    if (corner === 'nw' || corner === 'ne') {
      nextY = origin.y + (origin.height - nextH);
    }

    this.selection.set(
      this.clampRect({
        x: nextX,
        y: nextY,
        width: nextW,
        height: nextH,
      }),
    );
  };

  private readonly onPointerUp = (): void => {
    this.dragState = null;
    this.detachPointerListeners();
  };

  private clampRect(rect: SelectionRect): SelectionRect {
    const ar = this.aspectNumeric();
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const maxW = Math.min(vw, Math.round(vh * ar));
    const width = Math.max(144, Math.min(maxW, Math.round(rect.width)));
    const height = Math.round(width / ar);
    const x = Math.max(0, Math.min(vw - width, Math.round(rect.x)));
    const y = Math.max(0, Math.min(vh - height, Math.round(rect.y)));
    return { x, y, width, height };
  }

  private attachPointerListeners(): void {
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
  }

  private detachPointerListeners(): void {
    if (typeof window === 'undefined') return;
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
  }

  private startLoop(): void {
    this.stopLoop();
    this.lastTickTs = performance.now();
    const totalMs = this.totalDurationSec * 1000;

    const tick = (now: number) => {
      const dt = now - this.lastTickTs;
      this.lastTickTs = now;

      if (this.isPlaying()) {
        const nextMs = this.currentTimeMs() + dt * this.playbackSpeed();
        if (nextMs >= totalMs) {
          if (this.loop()) {
            this.lastSpokenBeatId = null;
            this.currentTimeMs.set(nextMs % totalMs);
          } else {
            this.currentTimeMs.set(totalMs - 1);
            this.isPlaying.set(false);
            this.rafId = null;
            return;
          }
        } else {
          this.currentTimeMs.set(nextMs);
        }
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
}
