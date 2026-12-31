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
  readonly legL = input<number>(0);
  readonly legR = input<number>(-18);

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
    () => `rotate(${this.armL()} 158 218)`,
  );
  protected readonly armRTransform = computed(
    () => `rotate(${this.armR()} 240 218)`,
  );
  protected readonly legLTransform = computed(
    () => `rotate(${this.legL()} 174 312)`,
  );
  protected readonly legRTransform = computed(
    () => `rotate(${this.legR()} 224 312)`,
  );

  protected sw(base: number): number {
    return +(base * this.strokeScale()).toFixed(2);
  }
}
