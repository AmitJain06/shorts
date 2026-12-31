import { Component, computed, input } from '@angular/core';

export type DoodleExpression =
  | 'happy'
  | 'winking'
  | 'surprised'
  | 'sleepy'
  | 'excited'
  | 'shy';

export type DoodleEmblem = 'heart' | 'star' | 'flower' | 'bolt' | 'none';

export type DoodleAnimation = 'none' | 'idle' | 'walk' | 'jump';

export type DoodlePoseName =
  | 'waving'
  | 'hips'
  | 'cheering'
  | 'walking'
  | 'jumping';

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

export interface DoodleLimbControl {
  key: DoodleLimbKey;
  label: string;
  min: number;
  max: number;
}

export const DOODLE_LIMB_CONTROLS: readonly DoodleLimbControl[] = [
  { key: 'armL', label: 'L Shoulder', min: -60, max: 60 },
  { key: 'elbowL', label: 'L Elbow', min: -90, max: 90 },
  { key: 'wristL', label: 'L Wrist', min: -60, max: 60 },
  { key: 'armR', label: 'R Shoulder', min: -60, max: 80 },
  { key: 'elbowR', label: 'R Elbow', min: -90, max: 90 },
  { key: 'wristR', label: 'R Wrist', min: -60, max: 60 },
  { key: 'legL', label: 'L Hip', min: -45, max: 45 },
  { key: 'kneeL', label: 'L Knee', min: -75, max: 75 },
  { key: 'ankleL', label: 'L Ankle', min: -45, max: 45 },
  { key: 'legR', label: 'R Hip', min: -45, max: 45 },
  { key: 'kneeR', label: 'R Knee', min: -75, max: 75 },
  { key: 'ankleR', label: 'R Ankle', min: -45, max: 45 },
];

export interface DoodlePosePreset {
  armL: number;
  armR: number;
  legL: number;
  legR: number;
  label: string;
}

export const DOODLE_POSE_PRESETS: Record<DoodlePoseName, DoodlePosePreset> = {
  waving: { armL: 0, armR: 0, legL: 0, legR: -18, label: 'Waving' },
  hips: { armL: 0, armR: 72, legL: 8, legR: -8, label: 'Hands on Hips' },
  cheering: { armL: -48, armR: -18, legL: 12, legR: -12, label: 'Cheering' },
  walking: { armL: -20, armR: 28, legL: 24, legR: -24, label: 'Walking' },
  jumping: { armL: -52, armR: -14, legL: 28, legR: -28, label: 'Jumping' },
};

export const DOODLE_EXPRESSION_LABELS: Record<DoodleExpression, string> = {
  happy: 'Happy',
  winking: 'Winking',
  surprised: 'Surprised',
  sleepy: 'Sleepy',
  excited: 'Excited',
  shy: 'Shy',
};

@Component({
  selector: 'app-doodle-character',
  imports: [],
  templateUrl: './doodle-character.html',
  styleUrl: './doodle-character.scss',
})
export class DoodleCharacterComponent {
  readonly expression = input<DoodleExpression>('happy');
  readonly emblem = input<DoodleEmblem>('heart');
  readonly animation = input<DoodleAnimation>('idle');

  readonly armL = input<number>(0);
  readonly armR = input<number>(0);
  readonly elbowL = input<number>(0);
  readonly elbowR = input<number>(0);
  readonly wristL = input<number>(0);
  readonly wristR = input<number>(0);
  readonly legL = input<number>(0);
  readonly legR = input<number>(-18);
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

  protected readonly armLTransform = computed(
    () => `rotate(${this.armL()} 161 218)`,
  );
  protected readonly armRTransform = computed(
    () => `rotate(${this.armR()} 237 218)`,
  );
  protected readonly elbowLTransform = computed(
    () => `rotate(${this.elbowL()} 134 252)`,
  );
  protected readonly elbowRTransform = computed(
    () => `rotate(${this.elbowR()} 278 194)`,
  );
  protected readonly wristLTransform = computed(
    () => `rotate(${this.wristL()} 146 288)`,
  );
  protected readonly wristRTransform = computed(
    () => `rotate(${this.wristR()} 300 144)`,
  );
  protected readonly legLTransform = computed(
    () => `rotate(${this.legL()} 174 313)`,
  );
  protected readonly legRTransform = computed(
    () => `rotate(${this.legR()} 224 313)`,
  );
  protected readonly kneeLTransform = computed(
    () => `rotate(${this.kneeL()} 172 358)`,
  );
  protected readonly kneeRTransform = computed(
    () => `rotate(${this.kneeR()} 236 355)`,
  );
  protected readonly ankleLTransform = computed(
    () => `rotate(${this.ankleL()} 172 402)`,
  );
  protected readonly ankleRTransform = computed(
    () => `rotate(${this.ankleR()} 244 396)`,
  );

  protected sw(base: number): number {
    return +(base * this.strokeScale()).toFixed(2);
  }
}
