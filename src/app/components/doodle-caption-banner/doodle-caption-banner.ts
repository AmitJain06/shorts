import { Component, input } from '@angular/core';

export interface CaptionSegment {
  text: string;
  tone?: 'normal' | 'coral' | 'blue' | 'gold' | 'green';
}

@Component({
  selector: 'app-doodle-caption-banner',
  imports: [],
  template: `
    @if (segments().length > 0) {
      <div class="caption-pill" [class.dark]="theme() === 'dark'">
        @if (stepTag()) {
          <span class="step-chip">{{ stepTag() }}</span>
        }
        <p class="caption-line">
          @for (seg of segments(); track $index) {
            <span [class]="'seg tone-' + (seg.tone || 'normal')">{{ seg.text }}</span>
          }
        </p>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .caption-pill {
      background: #1e1e1e;
      color: #ffffff;
      border: 2.2px solid #ffffff;
      border-radius: 15px;
      padding: 7px 12px;
      text-align: center;
      box-shadow: 0 6px 16px rgba(0, 0, 0, 0.22);
    }

    .caption-pill.dark {
      background: rgba(15, 23, 42, 0.94);
      border-color: rgba(255, 255, 255, 0.24);
    }

    .step-chip {
      display: inline-block;
      font-size: 0.58rem;
      font-weight: 900;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      padding: 1px 7px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.14);
      color: #fde047;
      margin-bottom: 3px;
    }

    .caption-line {
      margin: 0;
      font-family: Inter, system-ui, sans-serif;
      font-size: 0.8rem;
      font-weight: 700;
      line-height: 1.32;
    }

    .tone-coral {
      color: #fda4af;
      font-weight: 900;
    }

    .tone-blue {
      color: #7dd3fc;
      font-weight: 900;
    }

    .tone-gold {
      color: #fde047;
      font-weight: 900;
    }

    .tone-green {
      color: #86efac;
      font-weight: 900;
    }
  `,
})
export class DoodleCaptionBannerComponent {
  readonly stepTag = input<string>('');
  readonly segments = input<readonly CaptionSegment[]>([]);
  readonly theme = input<'paper' | 'dark'>('paper');
}
