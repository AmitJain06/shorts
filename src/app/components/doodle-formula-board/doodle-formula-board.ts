import { Component, input } from '@angular/core';

export type FormulaBoardMode =
  | 'hook'
  | 'formula'
  | 'brute'
  | 'proof'
  | 'scoreboard';

export interface ScoreboardData {
  leftIdx: number;
  rightIdx: number;
  leftHeight: number;
  rightHeight: number;
  width: number;
  minHeight: number;
  currentArea: number;
  maxArea: number;
  isNewRecord: boolean;
  decisionHint: string;
}

@Component({
  selector: 'app-doodle-formula-board',
  imports: [],
  template: `
    <div class="board-card" [class.dark]="theme() === 'dark'">
      @switch (mode()) {
        @case ('hook') {
          <div class="hook-layout">
            <div class="lc-row">
              <span class="lc-pill">#11 Container With Most Water</span>
              <span class="diff-pill">Medium</span>
            </div>
            <div class="hook-title">
              Pick <strong>ANY 2 walls</strong> to trap the <strong>MOST water</strong>!
            </div>
            <div class="hook-sub">
              <span>n = 9 vertical walls</span>
              <span>&bull;</span>
              <span class="warn-chip">Cannot slant container</span>
            </div>
          </div>
        }

        @case ('formula') {
          <div class="formula-layout">
            <div class="formula-caption">THE CONTAINER WATER FORMULA</div>
            <div class="eq-row">
              <span class="eq-lhs">Area =</span>
              <span class="eq-chip chip-width">Width (R &minus; L)</span>
              <span class="eq-op">&times;</span>
              <span class="eq-chip chip-height">min( h[L], h[R] )</span>
            </div>
            <div class="formula-note">
              Water spills over the <strong>SHORTER</strong> wall &mdash; it is always the bottleneck!
            </div>
          </div>
        }

        @case ('brute') {
          <div class="brute-layout">
            <div class="brute-head">
              <span class="tle-badge">BRUTE FORCE TRAP &bull; O(n&sup2;)</span>
              <span class="tle-tag">TLE!</span>
            </div>
            <div class="brute-counter">
              Pairs checked: <strong>{{ brutePairsLabel() }}</strong>
            </div>
            <div class="brute-sub">
              For n = 100,000 walls &rarr; <strong>5,000,000,000</strong> pairs! Too slow!
            </div>
          </div>
        }

        @case ('proof') {
          <div class="proof-layout">
            <div class="proof-title">
              Why move the <strong>SHORTER</strong> wall (L=0, height=1)?
            </div>
            <div class="proof-grid">
              <div class="proof-box">
                <span class="p-label">If R moves inward:</span>
                <span class="p-bad">Width: 8 &rarr; 7 &rarr; 6 &darr;</span>
              </div>
              <div class="proof-box">
                <span class="p-label">Height trapped by L:</span>
                <span class="p-bad">min(1, h[R]) &le; 1</span>
              </div>
            </div>
            <div class="proof-verdict">
              &cross; Every pair (0,7)...(0,1) is &le; 7! Safe to discard L=0!
            </div>
          </div>
        }

        @case ('scoreboard') {
          @if (scoreboard(); as sb) {
            <div class="score-layout">
              <div class="score-main">
                <div class="score-calc">
                  <span class="calc-pair">(L={{ sb.leftIdx }}, R={{ sb.rightIdx }})</span>
                  <span class="calc-math">
                    {{ sb.width }} &times; min({{ sb.leftHeight }}, {{ sb.rightHeight }}) =
                    <strong>{{ sb.currentArea }}</strong>
                  </span>
                </div>
                <div class="decision-pill">{{ sb.decisionHint }}</div>
              </div>

              <div class="max-trophy-box" [class.record-pop]="sb.isNewRecord">
                <span class="max-label">MAX WATER</span>
                <span class="max-num">{{ sb.maxArea }}</span>
              </div>
            </div>
          }
        }
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      width: 100%;
    }

    .board-card {
      background: #fffdf7;
      border: 2.3px solid #1e1e1e;
      border-radius: 16px;
      padding: 8px 11px;
      box-sizing: border-box;
      box-shadow: 0 4px 0 rgba(30, 30, 30, 0.1);
      color: #0f172a;
    }

    .board-card.dark {
      background: rgba(15, 23, 42, 0.9);
      border-color: rgba(248, 250, 252, 0.35);
      color: #f8fafc;
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
    }

    .lc-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      margin-bottom: 4px;
    }

    .lc-pill {
      font-size: 0.7rem;
      font-weight: 800;
      color: #0284c7;
    }

    .dark .lc-pill {
      color: #38bdf8;
    }

    .diff-pill {
      font-size: 0.64rem;
      font-weight: 800;
      padding: 1px 7px;
      border-radius: 999px;
      background: #fef3c7;
      color: #b45309;
      border: 1.5px solid #f59e0b;
    }

    .hook-title {
      font-size: 0.86rem;
      font-weight: 700;
      line-height: 1.25;
      margin-bottom: 4px;
    }

    .hook-sub {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.68rem;
      font-weight: 600;
      color: #64748b;
    }

    .warn-chip {
      color: #dc2626;
      font-weight: 800;
    }

    .dark .warn-chip {
      color: #fca5a5;
    }

    .formula-layout {
      text-align: center;
    }

    .formula-caption {
      font-size: 0.62rem;
      font-weight: 900;
      letter-spacing: 0.06em;
      color: #64748b;
      margin-bottom: 4px;
    }

    .eq-row {
      display: flex;
      align-items: center;
      justify-content: center;
      flex-wrap: wrap;
      gap: 5px;
      margin-bottom: 4px;
    }

    .eq-lhs,
    .eq-op {
      font-size: 0.82rem;
      font-weight: 900;
    }

    .eq-chip {
      padding: 2px 7px;
      border-radius: 8px;
      font-size: 0.74rem;
      font-weight: 800;
      border: 1.8px solid #1e1e1e;
      color: #0f172a;
    }

    .chip-width {
      background: #fef08a;
    }

    .chip-height {
      background: #fecdd3;
    }

    .formula-note {
      font-size: 0.68rem;
      color: #475569;
    }

    .dark .formula-note {
      color: #cbd5e1;
    }

    .brute-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 3px;
    }

    .tle-badge {
      font-size: 0.68rem;
      font-weight: 900;
      color: #dc2626;
    }

    .tle-tag {
      background: #dc2626;
      color: #fff;
      font-size: 0.62rem;
      font-weight: 900;
      padding: 1px 7px;
      border-radius: 6px;
    }

    .brute-counter {
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      font-size: 0.82rem;
      margin-bottom: 2px;
    }

    .brute-sub {
      font-size: 0.68rem;
      color: #64748b;
    }

    .dark .brute-sub {
      color: #cbd5e1;
    }

    .proof-title {
      font-size: 0.74rem;
      font-weight: 700;
      margin-bottom: 4px;
    }

    .proof-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 6px;
      margin-bottom: 4px;
    }

    .proof-box {
      background: #fff1f2;
      border: 1.5px solid #fda4af;
      border-radius: 8px;
      padding: 3px 6px;
      display: flex;
      flex-direction: column;
    }

    .dark .proof-box {
      background: rgba(225, 29, 72, 0.16);
      border-color: rgba(251, 113, 133, 0.45);
    }

    .p-label {
      font-size: 0.6rem;
      color: #64748b;
      font-weight: 700;
    }

    .dark .p-label {
      color: #cbd5e1;
    }

    .p-bad {
      font-size: 0.7rem;
      font-weight: 800;
      color: #be123c;
    }

    .dark .p-bad {
      color: #fda4af;
    }

    .proof-verdict {
      font-size: 0.68rem;
      font-weight: 800;
      color: #047857;
      background: #ecfdf5;
      border: 1.5px solid #6ee7b7;
      border-radius: 7px;
      padding: 2px 7px;
      text-align: center;
    }

    .dark .proof-verdict {
      background: rgba(16, 185, 129, 0.18);
      color: #6ee7b7;
      border-color: rgba(110, 231, 183, 0.4);
    }

    .score-layout {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .score-main {
      flex: 1;
      min-width: 0;
    }

    .score-calc {
      display: flex;
      align-items: baseline;
      flex-wrap: wrap;
      gap: 5px;
      margin-bottom: 4px;
    }

    .calc-pair {
      font-size: 0.68rem;
      font-weight: 800;
      color: #64748b;
    }

    .calc-math {
      font-size: 0.8rem;
      font-weight: 700;
    }

    .decision-pill {
      display: inline-block;
      font-size: 0.66rem;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      background: #e0f2fe;
      color: #0369a1;
      border: 1.5px solid #38bdf8;
    }

    .dark .decision-pill {
      background: rgba(2, 132, 199, 0.28);
      color: #7dd3fc;
    }

    .max-trophy-box {
      flex-shrink: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 4px 10px;
      border-radius: 12px;
      background: #fef3c7;
      border: 2px solid #1e1e1e;
      color: #92400e;
      min-width: 68px;
    }

    .max-trophy-box.record-pop {
      background: #fde047;
      box-shadow: 0 0 0 3px rgba(250, 204, 21, 0.45);
      transform: scale(1.05);
    }

    .max-label {
      font-size: 0.54rem;
      font-weight: 900;
      letter-spacing: 0.05em;
    }

    .max-num {
      font-size: 1.15rem;
      font-weight: 900;
      line-height: 1.05;
      color: #1e1e1e;
    }
  `,
})
export class DoodleFormulaBoardComponent {
  readonly mode = input<FormulaBoardMode>('hook');
  readonly brutePairsLabel = input<string>('36 / 36');
  readonly scoreboard = input<ScoreboardData | null>(null);
  readonly theme = input<'paper' | 'dark'>('paper');
}
