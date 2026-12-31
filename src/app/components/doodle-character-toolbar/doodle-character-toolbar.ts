import {
  Component,
  HostListener,
  input,
  output,
  signal,
} from '@angular/core';
import {
  DOODLE_EXPRESSION_LABELS,
  DOODLE_LIMB_CONTROLS,
  DOODLE_POSE_PRESETS,
  DoodleAnimation,
  DoodleEmblem,
  DoodleExpression,
  DoodleLimbKey,
  DoodlePoseName,
} from '../doodle-character/doodle-character';

export type ToolbarTab = 'size-place' | 'posture' | 'features';

export interface CharacterToolbarState {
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
  emblem: DoodleEmblem;
  strokeScale: number;
  colorBase: string;
  colorShade: string;
  colorBlush: string;
  colorEmblem: string;
  strokeColor: string;
  playbackSpeed: number;
  isPlaying: boolean;
  speechText: string;
}

@Component({
  selector: 'app-doodle-character-toolbar',
  imports: [],
  templateUrl: './doodle-character-toolbar.html',
  styleUrl: './doodle-character-toolbar.scss',
})
export class DoodleCharacterToolbarComponent {
  protected readonly Math = Math;

  readonly state = input.required<CharacterToolbarState>();
  readonly canSaveKeyframe = input<boolean>(false);
  readonly hasNearestKeyframe = input<boolean>(false);

  readonly xChange = output<number>();
  readonly yChange = output<number>();
  readonly scaleChange = output<number>();
  readonly flipXToggle = output<void>();
  readonly expressionChange = output<DoodleExpression>();
  readonly animationChange = output<DoodleAnimation>();
  readonly posePresetApply = output<DoodlePoseName>();
  readonly limbChange = output<{
    limb: DoodleLimbKey;
    value: number;
  }>();
  readonly emblemChange = output<DoodleEmblem>();
  readonly strokeScaleChange = output<number>();
  readonly colorChange = output<{
    key: 'colorBase' | 'colorShade' | 'colorBlush' | 'colorEmblem' | 'strokeColor';
    value: string;
  }>();
  readonly speedChange = output<number>();
  readonly playToggle = output<void>();
  readonly speechTextChange = output<string>();
  readonly saveKeyframe = output<void>();
  readonly resetAll = output<void>();
  readonly closeToolbar = output<void>();

  protected readonly activeTab = signal<ToolbarTab>('size-place');
  protected readonly dragOffset = signal<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });

  protected readonly sizePresets = [
    { label: 'S', value: 0.65 },
    { label: 'M', value: 1.0 },
    { label: 'L', value: 1.25 },
    { label: 'XL', value: 1.5 },
  ];

  protected readonly placePresets = [
    { label: 'Left', x: 22, y: 58 },
    { label: 'Center', x: 50, y: 55 },
    { label: 'Right', x: 78, y: 58 },
    { label: 'Top', x: 50, y: 30 },
    { label: 'Bottom', x: 50, y: 74 },
  ];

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
    { id: 'idle', label: 'Wave' },
    { id: 'walk', label: 'Walk' },
    { id: 'jump', label: 'Jump' },
  ];

  protected readonly emblems: { id: DoodleEmblem; label: string }[] = [
    { id: 'heart', label: 'Heart' },
    { id: 'star', label: 'Star' },
    { id: 'flower', label: 'Flower' },
    { id: 'bolt', label: 'Bolt' },
    { id: 'none', label: 'None' },
  ];

  protected readonly speedOptions = [0.5, 1, 1.5, 2] as const;

  private isDragging = false;
  private dragStartX = 0;
  private dragStartY = 0;
  private originOffset = { x: 0, y: 0 };

  @HostListener('document:keydown.escape')
  protected onEscape(): void {
    this.closeToolbar.emit();
  }

  protected onHeaderPointerDown(event: PointerEvent): void {
    if ((event.target as HTMLElement).closest('button')) return;
    event.preventDefault();
    this.isDragging = true;
    this.dragStartX = event.clientX;
    this.dragStartY = event.clientY;
    this.originOffset = { ...this.dragOffset() };
    (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  }

  protected onHeaderPointerMove(event: PointerEvent): void {
    if (!this.isDragging) return;
    this.dragOffset.set({
      x: this.originOffset.x + (event.clientX - this.dragStartX),
      y: this.originOffset.y + (event.clientY - this.dragStartY),
    });
  }

  protected onHeaderPointerUp(): void {
    this.isDragging = false;
  }

  protected applyPlacePreset(x: number, y: number): void {
    this.xChange.emit(x);
    this.yChange.emit(y);
  }

  protected resetPose(): void {
    this.posePresetApply.emit('waving');
  }
}
