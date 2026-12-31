import {
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  computed,
  signal,
} from '@angular/core';

interface ShortScene {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accent: string;
}

interface SelectionRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ResizeCorner = 'nw' | 'ne' | 'sw' | 'se';

declare global {
  interface Window {
    __setRecordTime?: (timeMs: number) => void;
  }
}

const ASPECT_RATIO = 9 / 14;
const RECORDER_API = 'http://localhost:4300/api/record';

@Component({
  selector: 'app-yt-short',
  imports: [],
  templateUrl: './yt-short.html',
  styleUrl: './yt-short.scss',
})
export class YtShort implements OnDestroy {
  @ViewChild('shortFrame') private shortFrameRef?: ElementRef<HTMLElement>;

  protected readonly scenes: ShortScene[] = [
    {
      id: 'doodle-intro',
      title: 'Sketch Ideas in Motion',
      subtitle: 'Hand-drawn strokes brought to life frame by frame.',
      badge: 'SCENE 01',
      accent: '#ff4d6d',
    },
    {
      id: 'kinetic-type',
      title: 'Kinetic Captions',
      subtitle: 'Punchy vertical storytelling built for YouTube Shorts.',
      badge: 'SCENE 02',
      accent: '#38bdf8',
    },
    {
      id: 'outro-cta',
      title: 'Subscribe for More',
      subtitle: 'Clean 9:14 vertical layout ready for export.',
      badge: 'SCENE 03',
      accent: '#a855f7',
    },
  ];

  protected readonly fpsOptions = [30, 45, 60] as const;
  protected readonly durationOptions = [4, 8, 12] as const;

  protected readonly isPlaying = signal(true);
  protected readonly showShortsUi = signal(true);
  protected readonly activeSceneIndex = signal(0);
  protected readonly progress = signal(0);
  protected readonly liked = signal(false);

  // 9:14 Area Selection & Recording state
  protected readonly isRecordMode = signal(false);
  protected readonly selectionActive = signal(false);
  protected readonly selection = signal<SelectionRect>({
    x: 420,
    y: 90,
    width: 360,
    height: 560,
  });
  protected readonly selectedFps = signal<30 | 45 | 60>(30);
  protected readonly durationSec = signal<number>(4);
  protected readonly isRecording = signal(false);
  protected readonly recordStatus = signal<string | null>(null);
  protected readonly recordError = signal<string | null>(null);

  protected readonly activeScene = computed(
    () => this.scenes[this.activeSceneIndex()],
  );

  private timerId: ReturnType<typeof setInterval> | null = null;
  private readonly sceneDurationMs = 4000;
  private readonly tickMs = 50;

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

    if (params?.get('record') === '1') {
      this.isRecordMode.set(true);
      this.isPlaying.set(true);
      const sceneParam = Number(params.get('scene'));
      if (!Number.isNaN(sceneParam) && sceneParam >= 0 && sceneParam < this.scenes.length) {
        this.activeSceneIndex.set(sceneParam);
      }
      if (params.get('ui') === '0') {
        this.showShortsUi.set(false);
      }

      if (typeof window !== 'undefined') {
        window.__setRecordTime = (timeMs: number) => {
          const totalCycle = this.sceneDurationMs * this.scenes.length;
          const wrapped = ((timeMs % totalCycle) + totalCycle) % totalCycle;
          const sceneIdx = Math.floor(wrapped / this.sceneDurationMs);
          const sceneElapsed = wrapped % this.sceneDurationMs;
          this.activeSceneIndex.set(sceneIdx);
          this.progress.set((sceneElapsed / this.sceneDurationMs) * 100);
        };
      }
    } else {
      this.startLoop();
    }
  }

  ngOnDestroy(): void {
    this.stopLoop();
    this.detachPointerListeners();
    if (typeof window !== 'undefined' && window.__setRecordTime) {
      delete window.__setRecordTime;
    }
  }

  protected togglePlay(): void {
    const next = !this.isPlaying();
    this.isPlaying.set(next);
    if (next) {
      this.startLoop();
    } else {
      this.stopLoop();
    }
  }

  protected restart(): void {
    this.activeSceneIndex.set(0);
    this.progress.set(0);
    if (!this.isPlaying()) {
      this.isPlaying.set(true);
      this.startLoop();
    }
  }

  protected selectScene(index: number): void {
    this.activeSceneIndex.set(index);
    this.progress.set(0);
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
      this.snapToStage();
    }
  }

  protected snapToStage(): void {
    const el = this.shortFrameRef?.nativeElement;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(180, Math.round(rect.width));
    const height = Math.round(width / ASPECT_RATIO);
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

  protected onScaleSlider(event: Event): void {
    const nextWidth = Number((event.target as HTMLInputElement).value);
    if (Number.isNaN(nextWidth)) return;
    const cur = this.selection();
    const clamped = this.clampRect({
      ...cur,
      width: nextWidth,
      height: Math.round(nextWidth / ASPECT_RATIO),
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
      `Recording ${this.selectedFps()} FPS (${this.durationSec()}s) via Playwright...`,
    );

    try {
      const base = new URL(window.location.href);
      base.searchParams.set('record', '1');
      base.searchParams.set('scene', String(this.activeSceneIndex()));
      base.searchParams.set('ui', this.showShortsUi() ? '1' : '0');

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
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(errBody.error || `Recorder returned HTTP ${response.status}`);
      }

      const blob = await response.blob();
      const filename =
        response.headers.get('X-Recording-File') ||
        `yt-short-${this.selectedFps()}fps.mp4`;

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

    // Proportional 9:14 resize anchored on the opposite corner
    const corner = this.dragState.corner;
    const deltaW =
      corner === 'ne' || corner === 'se'
        ? dx
        : -dx;
    const deltaH =
      corner === 'sw' || corner === 'se'
        ? dy
        : -dy;

    const scaleDelta =
      Math.abs(deltaW) >= Math.abs(deltaH * ASPECT_RATIO)
        ? deltaW
        : Math.round(deltaH * ASPECT_RATIO);

    const maxW = Math.min(
      window.innerWidth - 16,
      Math.round((window.innerHeight - 16) * ASPECT_RATIO),
    );
    const nextW = Math.max(144, Math.min(maxW, origin.width + scaleDelta));
    const nextH = Math.round(nextW / ASPECT_RATIO);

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
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
    const maxW = Math.min(vw, Math.round(vh * ASPECT_RATIO));
    const width = Math.max(144, Math.min(maxW, Math.round(rect.width)));
    const height = Math.round(width / ASPECT_RATIO);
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
    this.timerId = setInterval(() => {
      const step = (this.tickMs / this.sceneDurationMs) * 100;
      const nextProgress = this.progress() + step;
      if (nextProgress >= 100) {
        this.progress.set(0);
        this.activeSceneIndex.update((i) => (i + 1) % this.scenes.length);
      } else {
        this.progress.set(nextProgress);
      }
    }, this.tickMs);
  }

  private stopLoop(): void {
    if (this.timerId !== null) {
      clearInterval(this.timerId);
      this.timerId = null;
    }
  }
}
